using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Hubs;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace LogicCommandCenter.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CommentsController : ControllerBase
{
    private readonly LogicCommandCenterContext _context;
    private readonly IHubContext<GuestbookHub> _hubContext;
    private readonly ILogger<CommentsController> _logger;
    private readonly IHttpClientFactory _httpClientFactory;

    public CommentsController(
        LogicCommandCenterContext context,
        IHubContext<GuestbookHub> hubContext,
        ILogger<CommentsController> logger,
        IHttpClientFactory httpClientFactory)
    {
        _context = context;
        _hubContext = hubContext;
        _logger = logger;
        _httpClientFactory = httpClientFactory;
    }

    private IQueryable<Comment> BuildCommentThreadQuery()
    {
        return _context.Comments
            .Include(c => c.User)
            .Include(c => c.Assignee)
            .Include(c => c.Reactions)
                .ThenInclude(r => r.User)
            .Include(c => c.Replies)
                .ThenInclude(r => r.User)
            .Include(c => c.Replies)
                .ThenInclude(r => r.Assignee)
            .Include(c => c.Replies)
                .ThenInclude(r => r.Reactions)
                    .ThenInclude(rr => rr.User)
            .Include(c => c.Replies)
                .ThenInclude(r => r.Replies)
                    .ThenInclude(rr => rr.User)
            .Include(c => c.Replies)
                .ThenInclude(r => r.Replies)
                    .ThenInclude(rr => rr.Assignee)
            .Include(c => c.Replies)
                .ThenInclude(r => r.Replies)
                    .ThenInclude(rr => rr.Reactions)
                        .ThenInclude(rrr => rrr.User);
    }

    /// <summary>
    /// Get all top-level comments with their replies and reactions
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<CommentDto>>> GetComments([FromQuery] int? limit = null, [FromQuery] bool includeAdmin = false)
    {
        var query = BuildCommentThreadQuery()
            .Where(c => c.ParentId == null) // Only top-level comments
            .OrderByDescending(c => c.IsPinned)
            .ThenByDescending(c => c.CreatedAt);

        var comments = limit.HasValue 
            ? await query.Take(limit.Value).ToListAsync()
            : await query.ToListAsync();

        var dtos = comments.Select(c => MapToDto(c, includeAdmin)).ToList();
        return Ok(dtos);
    }

    /// <summary>
    /// Get a specific comment by ID with its thread
    /// </summary>
    [HttpGet("{id}")]
    public async Task<ActionResult<CommentDto>> GetComment(int id, [FromQuery] bool includeAdmin = false)
    {
        var comment = await BuildCommentThreadQuery()
            .FirstOrDefaultAsync(c => c.Id == id);

        if (comment == null)
        {
            return NotFound();
        }

        return Ok(MapToDto(comment, includeAdmin));
    }

    /// <summary>
    /// Create a new comment/issue
    /// </summary>
    [HttpPost]
    [Authorize]
    public async Task<ActionResult<CommentDto>> PostComment([FromBody] CreateCommentRequest request)
    {
        // Basic validation
        if (string.IsNullOrWhiteSpace(request.Content))
        {
            return BadRequest("Content is required.");
        }

        if (request.Content.Length > 2000)
        {
            return BadRequest("Comment content must be 2000 characters or less.");
        }

        // Get User
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
        if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out var userId))
        {
            return Unauthorized();
        }

        var user = await _context.Users.FindAsync(userId);
        if (user == null)
        {
            return Unauthorized("User not found");
        }

        // Validate labels
        var validLabels = new[] { "feedback", "bug", "suggestion", "question", "feature" };
        var labels = request.Labels?.Select(l => l.ToLower()).Where(l => validLabels.Contains(l)).ToList() ?? new List<string>();
        if (!labels.Any())
        {
            labels.Add("feedback");
        }

        // Validate parent if provided
        if (request.ParentId.HasValue)
        {
            var parent = await _context.Comments.FindAsync(request.ParentId.Value);
            if (parent == null)
            {
                return BadRequest("Parent comment not found.");
            }
        }

        // Get IP and location
        var ipAddress = GetClientIpAddress();
        var location = await GetLocationFromIp(ipAddress);
        var userAgent = Request.Headers.UserAgent.FirstOrDefault();

        var comment = new Comment
        {
            UserId = user.Id,
            AuthorName = user.Name,
            AuthorEmail = user.Email,
            Title = request.Title?.Trim() ?? string.Empty,
            Content = request.Content.Trim(),
            Labels = labels,
            Projects = request.Projects ?? new List<string>(),
            AssigneeId = request.AssigneeId,
            Status = "open",
            ParentId = request.ParentId,
            IpAddress = ipAddress,
            Location = location,
            UserAgent = userAgent,
            CreatedAt = DateTime.UtcNow
        };

        _context.Comments.Add(comment);
        await _context.SaveChangesAsync();

        // Reload comment to include User
        await _context.Entry(comment).Reference(c => c.User).LoadAsync();

        _logger.LogInformation("New comment created: {CommentId} by {Author} [{Labels}]", comment.Id, comment.AuthorName, string.Join(",", comment.Labels));

        // Broadcast to all connected clients via SignalR
        await _hubContext.Clients.All.SendAsync("CommentAdded", new CommentMessage
        {
            Action = "add",
            Comment = comment,
            Timestamp = DateTime.UtcNow
        });

        return CreatedAtAction(nameof(GetComment), new { id = comment.Id }, MapToDto(comment, false));
    }

    /// <summary>
    /// Update a comment (content, label)
    /// </summary>
    [HttpPut("{id}")]
    [Authorize]
    public async Task<ActionResult<CommentDto>> UpdateComment(int id, [FromBody] UpdateCommentRequest request)
    {
        var comment = await _context.Comments
            .Include(c => c.User)
            .Include(c => c.Assignee)
            .FirstOrDefaultAsync(c => c.Id == id);
        if (comment == null) return NotFound();

        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
        if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out var userId)) return Unauthorized();

        var isAdmin = User.FindFirst("IsAdmin")?.Value == "True";

        // Check permissions: Author or Admin
        if (comment.UserId != userId && !isAdmin)
        {
            return Forbid();
        }

        if (!string.IsNullOrWhiteSpace(request.Content))
        {
            comment.Content = request.Content;
        }

        if (!string.IsNullOrWhiteSpace(request.Title))
        {
            comment.Title = request.Title;
        }
        
        if (request.Labels != null) 
        {
            comment.Labels = request.Labels;
        }

        if (request.Projects != null)
        {
            comment.Projects = request.Projects;
        }

        if (request.AssigneeId.HasValue)
        {
            // Verify assignee exists
            var assignee = await _context.Users.FindAsync(request.AssigneeId.Value);
            if (assignee != null)
            {
                comment.AssigneeId = request.AssigneeId.Value;
            }
        }
        else if (request.AssigneeId == null && isAdmin) // Allow clearing assignee (maybe only admin?)
        {
             // For now, let's assume null in request means "don't change" unless we have a specific way to clear
             // But if we want to clear, we might need a flag or explicit null handling.
             // Let's assume if it's sent as null in JSON it might be ignored by default model binding if not present?
             // Actually, nullable Guid? will be null if not present OR if explicitly null.
             // To distinguish, we'd need a patch document or similar.
             // For simplicity: If AssigneeId is NOT provided in JSON (null), we do nothing.
             // If we want to clear, we might need a special value or a separate endpoint.
             // Let's stick to "update if provided" for now.
        }
        
        await _context.SaveChangesAsync();

        var updatedComment = await BuildCommentThreadQuery()
            .FirstOrDefaultAsync(c => c.Id == id);

        if (updatedComment == null)
        {
            return NotFound();
        }

        var updatedDto = MapToDto(updatedComment, isAdmin);

        await _hubContext.Clients.All.SendAsync("CommentUpdated", new 
        {
            CommentId = id,
            Title = updatedDto.Title,
            Content = updatedDto.Content,
            Labels = updatedDto.Labels,
            Projects = updatedDto.Projects,
            Assignee = updatedDto.Assignee,
            Comment = updatedDto,
            Timestamp = DateTime.UtcNow
        });

        return Ok(updatedDto);
    }

    /// <summary>
    /// Update comment status (admin only)
    /// </summary>
    [HttpPatch("{id}/status")]
    [Authorize]
    public async Task<ActionResult<CommentDto>> UpdateStatus(int id, [FromBody] UpdateStatusRequest request)
    {
        var isAdminClaim = User.FindFirst("IsAdmin");
        if (isAdminClaim == null || !bool.TryParse(isAdminClaim.Value, out var isAdmin) || !isAdmin)
        {
            return Forbid();
        }

        var comment = await _context.Comments.FindAsync(id);
        if (comment == null)
        {
            return NotFound();
        }

        var validStatuses = new[] { "open", "in-progress", "resolved", "closed" };
        if (!validStatuses.Contains(request.Status.ToLower()))
        {
            return BadRequest("Invalid status. Valid values: open, in-progress, resolved, closed");
        }

        comment.Status = request.Status.ToLower();
        await _context.SaveChangesAsync();

        _logger.LogInformation("Comment {CommentId} status updated to {Status}", id, comment.Status);

        // Broadcast status change
        await _hubContext.Clients.All.SendAsync("CommentStatusChanged", new
        {
            CommentId = id,
            Status = comment.Status,
            Timestamp = DateTime.UtcNow
        });

        var updatedComment = await BuildCommentThreadQuery().FirstOrDefaultAsync(c => c.Id == id);
        return Ok(MapToDto(updatedComment ?? comment, true));
    }

    /// <summary>
    /// Toggle pin status (admin only)
    /// </summary>
    [HttpPost("{id}/pin")]
    [Authorize]
    public async Task<ActionResult<CommentDto>> TogglePin(int id)
    {
        var isAdminClaim = User.FindFirst("IsAdmin");
        if (isAdminClaim == null || !bool.TryParse(isAdminClaim.Value, out var isAdmin) || !isAdmin)
        {
            return Forbid();
        }

        var comment = await _context.Comments.FindAsync(id);
        if (comment == null)
        {
            return NotFound();
        }

        comment.IsPinned = !comment.IsPinned;
        await _context.SaveChangesAsync();

        _logger.LogInformation("Comment {CommentId} pin status updated to {IsPinned}", id, comment.IsPinned);

        await _hubContext.Clients.All.SendAsync("CommentPinned", new 
        {
            CommentId = id,
            IsPinned = comment.IsPinned,
            Timestamp = DateTime.UtcNow
        });

        var updatedComment = await BuildCommentThreadQuery().FirstOrDefaultAsync(c => c.Id == id);
        return Ok(MapToDto(updatedComment ?? comment, true));
    }

    /// <summary>
    /// Toggle a reaction on a comment (Add/Remove/Replace)
    /// </summary>
    [HttpPost("{commentId}/reactions")]
    [Authorize]
    public async Task<ActionResult> ToggleReaction(int commentId, [FromBody] AddReactionRequest request)
    {
        var comment = await _context.Comments
            .Include(c => c.Reactions)
            .FirstOrDefaultAsync(c => c.Id == commentId);

        if (comment == null)
        {
            return NotFound("Comment not found.");
        }

        // Get User
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
        if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out var userId))
        {
            return Unauthorized();
        }

        var user = await _context.Users.FindAsync(userId);
        if (user == null)
        {
            return Unauthorized("User not found");
        }

        // Check if this user already has ANY reaction on this comment
        var existingReaction = comment.Reactions
            .FirstOrDefault(r => r.UserId == userId);

        if (existingReaction != null)
        {
            // If same emoji, remove it (Toggle OFF)
            if (existingReaction.Emoji == request.Emoji)
            {
                _context.Reactions.Remove(existingReaction);
                await _context.SaveChangesAsync();

                await _hubContext.Clients.All.SendAsync("ReactionRemoved", new ReactionMessage
                {
                    Action = "remove",
                    CommentId = commentId,
                    Reaction = existingReaction,
                    Timestamp = DateTime.UtcNow
                });

                return Ok(new { status = "removed" });
            }
            else
            {
                // If different emoji, remove old and add new (Replace)
                _context.Reactions.Remove(existingReaction);
                
                // Notify removal of old
                await _hubContext.Clients.All.SendAsync("ReactionRemoved", new ReactionMessage
                {
                    Action = "remove",
                    CommentId = commentId,
                    Reaction = existingReaction,
                    Timestamp = DateTime.UtcNow
                });
            }
        }

        var reaction = new Reaction
        {
            CommentId = commentId,
            Emoji = request.Emoji,
            ReactorName = user.Name,
            UserId = user.Id,
            CreatedAt = DateTime.UtcNow
        };

        _context.Reactions.Add(reaction);
        await _context.SaveChangesAsync();
        
        // Reload reaction to include User
        await _context.Entry(reaction).Reference(r => r.User).LoadAsync();

        _logger.LogInformation("New reaction added to comment {CommentId}: {Emoji}", commentId, request.Emoji);

        // Broadcast to all connected clients via SignalR
        await _hubContext.Clients.All.SendAsync("ReactionAdded", new ReactionMessage
        {
            Action = "add",
            CommentId = commentId,
            Reaction = reaction,
            Timestamp = DateTime.UtcNow
        });

        return Ok(new { status = "added", reaction });
    }

    /// <summary>
    /// Delete a comment (Admin or Author)
    /// </summary>
    [HttpDelete("{id}")]
    [Authorize]
    public async Task<ActionResult> DeleteComment(int id)
    {
        var comment = await _context.Comments.FindAsync(id);
        if (comment == null)
        {
            return NotFound();
        }

        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
        if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out var userId))
        {
            return Unauthorized();
        }

        var isAdmin = User.FindFirst("IsAdmin")?.Value == "True";

        // Check permissions: Author or Admin
        if (comment.UserId != userId && !isAdmin)
        {
            return Forbid();
        }

        _context.Comments.Remove(comment);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Comment {CommentId} deleted by {UserId}", id, userId);

        // Broadcast deletion
        await _hubContext.Clients.All.SendAsync("CommentDeleted", new
        {
            CommentId = id,
            Timestamp = DateTime.UtcNow
        });

        return NoContent();
    }

    /// <summary>
    /// Get comment count for display
    /// </summary>
    [HttpGet("count")]
    public async Task<ActionResult<object>> GetCommentCount()
    {
        var total = await _context.Comments.CountAsync();
        var open = await _context.Comments.CountAsync(c => c.Status == "open");
        var resolved = await _context.Comments.CountAsync(c => c.Status == "resolved" || c.Status == "closed");
        
        return Ok(new { total, open, resolved });
    }

    private string? GetClientIpAddress()
    {
        // Check for forwarded headers (behind proxy/load balancer)
        var forwardedFor = Request.Headers["X-Forwarded-For"].FirstOrDefault();
        if (!string.IsNullOrEmpty(forwardedFor))
        {
            return forwardedFor.Split(',').First().Trim();
        }

        var realIp = Request.Headers["X-Real-IP"].FirstOrDefault();
        if (!string.IsNullOrEmpty(realIp))
        {
            return realIp;
        }

        return HttpContext.Connection.RemoteIpAddress?.ToString();
    }

    private async Task<string?> GetLocationFromIp(string? ipAddress)
    {
        if (string.IsNullOrEmpty(ipAddress) || ipAddress == "::1" || ipAddress == "127.0.0.1")
        {
            return "Local";
        }

        try
        {
            var client = _httpClientFactory.CreateClient();
            var response = await client.GetStringAsync($"http://ip-api.com/json/{ipAddress}?fields=city,country");
            var json = System.Text.Json.JsonDocument.Parse(response);
            var city = json.RootElement.TryGetProperty("city", out var c) ? c.GetString() : null;
            var country = json.RootElement.TryGetProperty("country", out var co) ? co.GetString() : null;
            
            if (!string.IsNullOrEmpty(city) && !string.IsNullOrEmpty(country))
            {
                return $"{city}, {country}";
            }
            return country ?? "Unknown";
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to get location for IP {IpAddress}", ipAddress);
            return null;
        }
    }

    private static CommentDto MapToDto(Comment comment, bool includeAdmin)
    {
        return new CommentDto
        {
            Id = comment.Id,
            Title = comment.Title,
            AuthorName = comment.User?.Name ?? comment.AuthorName,
            AuthorEmail = comment.User?.Email ?? comment.AuthorEmail,
            User = comment.User != null ? MapUserToDto(comment.User) : null,
            Content = comment.Content,
            CreatedAt = comment.CreatedAt,
            Labels = comment.Labels,
            IsPinned = comment.IsPinned,
            Status = comment.Status,
            Projects = comment.Projects,
            Assignee = comment.Assignee != null ? MapUserToDto(comment.Assignee) : null,
            ParentId = comment.ParentId,
            IpAddress = includeAdmin ? comment.IpAddress : null,
            Location = includeAdmin ? comment.Location : null,
            UserAgent = includeAdmin ? comment.UserAgent : null,
            Reactions = comment.Reactions,
            Replies = comment.Replies?.Select(r => MapToDto(r, includeAdmin)).ToList() ?? new()
        };
    }

    private static UserDto MapUserToDto(User user)
    {
        var avatarUrl = user.AvatarUrl;
        
        // Fallback for GitHub users if AvatarUrl is missing but we have ProviderId
        if (string.IsNullOrEmpty(avatarUrl) && 
            user.Provider?.ToLower() == "github" && 
            !string.IsNullOrEmpty(user.ProviderId))
        {
            avatarUrl = $"https://avatars.githubusercontent.com/u/{user.ProviderId}?v=4";
        }

        return new UserDto 
        { 
            Id = user.Id, 
            Name = user.Name, 
            AvatarUrl = avatarUrl,
            IsAdmin = user.IsAdmin
        };
    }
}

public class UserDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string AvatarUrl { get; set; } = string.Empty;
    public bool IsAdmin { get; set; }
}

/// <summary>
/// DTO for comment responses (excludes admin-only fields by default)
/// </summary>
public class CommentDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string AuthorName { get; set; } = string.Empty;
    public string? AuthorEmail { get; set; }
    public UserDto? User { get; set; }
    public string Content { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public List<string> Labels { get; set; } = new();
    public bool IsPinned { get; set; }
    public string Status { get; set; } = "open";
    public List<string> Projects { get; set; } = new();
    public UserDto? Assignee { get; set; }
    public int? ParentId { get; set; }
    public string? IpAddress { get; set; }
    public string? Location { get; set; }
    public string? UserAgent { get; set; }
    public List<Reaction> Reactions { get; set; } = new();
    public List<CommentDto> Replies { get; set; } = new();
}

/// <summary>
/// Request model for creating a comment
/// </summary>
public record CreateCommentRequest
{
    public string Title { get; init; } = string.Empty;
    public string? AuthorName { get; init; }
    public string? AuthorEmail { get; init; }
    public string Content { get; init; } = string.Empty;
    public List<string>? Labels { get; init; }
    public List<string>? Projects { get; init; }
    public Guid? AssigneeId { get; init; }
    public int? ParentId { get; init; }
}

/// <summary>
/// Request model for updating status
/// </summary>
public record UpdateStatusRequest
{
    public string Status { get; init; } = string.Empty;
}

/// <summary>
/// Request model for updating a comment
/// </summary>
public record UpdateCommentRequest
{
    public string Title { get; init; } = string.Empty;
    public string Content { get; init; } = string.Empty;
    public List<string>? Labels { get; init; }
    public List<string>? Projects { get; init; }
    public Guid? AssigneeId { get; init; }
}

/// <summary>
/// Request model for adding a reaction
/// </summary>
public record AddReactionRequest
{
    public string Emoji { get; init; } = string.Empty;
    public string? ReactorName { get; init; }
}
