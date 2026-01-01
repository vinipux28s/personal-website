using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Hubs;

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

    /// <summary>
    /// Get all top-level comments with their replies and reactions
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<CommentDto>>> GetComments([FromQuery] int? limit = null, [FromQuery] bool includeAdmin = false)
    {
        var query = _context.Comments
            .Include(c => c.Reactions)
            .Include(c => c.Replies)
                .ThenInclude(r => r.Reactions)
            .Include(c => c.Replies)
                .ThenInclude(r => r.Replies)
                    .ThenInclude(rr => rr.Reactions)
            .Where(c => c.ParentId == null) // Only top-level comments
            .OrderByDescending(c => c.CreatedAt);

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
        var comment = await _context.Comments
            .Include(c => c.Reactions)
            .Include(c => c.Replies)
                .ThenInclude(r => r.Reactions)
            .Include(c => c.Replies)
                .ThenInclude(r => r.Replies)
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
    public async Task<ActionResult<CommentDto>> PostComment([FromBody] CreateCommentRequest request)
    {
        // Basic validation
        if (string.IsNullOrWhiteSpace(request.AuthorName) || string.IsNullOrWhiteSpace(request.Content))
        {
            return BadRequest("Author name and content are required.");
        }

        if (request.Content.Length > 2000)
        {
            return BadRequest("Comment content must be 2000 characters or less.");
        }

        // Validate label
        var validLabels = new[] { "feedback", "bug", "suggestion", "question", "feature" };
        var label = string.IsNullOrWhiteSpace(request.Label) ? "feedback" : request.Label.ToLower();
        if (!validLabels.Contains(label))
        {
            label = "feedback";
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
            AuthorName = request.AuthorName.Trim(),
            AuthorEmail = request.AuthorEmail?.Trim(),
            Content = request.Content.Trim(),
            Label = label,
            Status = "open",
            ParentId = request.ParentId,
            IpAddress = ipAddress,
            Location = location,
            UserAgent = userAgent,
            CreatedAt = DateTime.UtcNow
        };

        _context.Comments.Add(comment);
        await _context.SaveChangesAsync();

        _logger.LogInformation("New comment created: {CommentId} by {Author} [{Label}]", comment.Id, comment.AuthorName, comment.Label);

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
    /// Update comment status (admin only)
    /// </summary>
    [HttpPatch("{id}/status")]
    public async Task<ActionResult<CommentDto>> UpdateStatus(int id, [FromBody] UpdateStatusRequest request)
    {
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

        return Ok(MapToDto(comment, true));
    }

    /// <summary>
    /// Add a reaction to a comment
    /// </summary>
    [HttpPost("{commentId}/reactions")]
    public async Task<ActionResult<Reaction>> AddReaction(int commentId, [FromBody] AddReactionRequest request)
    {
        var comment = await _context.Comments
            .Include(c => c.Reactions)
            .FirstOrDefaultAsync(c => c.Id == commentId);

        if (comment == null)
        {
            return NotFound("Comment not found.");
        }

        // Check if this user already reacted with this emoji (prevent duplicates)
        if (!string.IsNullOrEmpty(request.ReactorName))
        {
            var existingReaction = comment.Reactions
                .FirstOrDefault(r => r.Emoji == request.Emoji && r.ReactorName == request.ReactorName);

            if (existingReaction != null)
            {
                return BadRequest("You've already reacted with this emoji.");
            }
        }

        var reaction = new Reaction
        {
            CommentId = commentId,
            Emoji = request.Emoji,
            ReactorName = request.ReactorName,
            CreatedAt = DateTime.UtcNow
        };

        _context.Reactions.Add(reaction);
        await _context.SaveChangesAsync();

        _logger.LogInformation("New reaction added to comment {CommentId}: {Emoji}", commentId, request.Emoji);

        // Broadcast to all connected clients via SignalR
        await _hubContext.Clients.All.SendAsync("ReactionAdded", new ReactionMessage
        {
            Action = "add",
            CommentId = commentId,
            Reaction = reaction,
            Timestamp = DateTime.UtcNow
        });

        return Ok(reaction);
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
            AuthorName = comment.AuthorName,
            AuthorEmail = comment.AuthorEmail,
            Content = comment.Content,
            CreatedAt = comment.CreatedAt,
            Label = comment.Label,
            Status = comment.Status,
            ParentId = comment.ParentId,
            IpAddress = includeAdmin ? comment.IpAddress : null,
            Location = includeAdmin ? comment.Location : null,
            UserAgent = includeAdmin ? comment.UserAgent : null,
            Reactions = comment.Reactions,
            Replies = comment.Replies?.Select(r => MapToDto(r, includeAdmin)).ToList() ?? new()
        };
    }
}

/// <summary>
/// DTO for comment responses (excludes admin-only fields by default)
/// </summary>
public class CommentDto
{
    public int Id { get; set; }
    public string AuthorName { get; set; } = string.Empty;
    public string? AuthorEmail { get; set; }
    public string Content { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public string Label { get; set; } = "feedback";
    public string Status { get; set; } = "open";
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
    public string AuthorName { get; init; } = string.Empty;
    public string? AuthorEmail { get; init; }
    public string Content { get; init; } = string.Empty;
    public string? Label { get; init; }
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
/// Request model for adding a reaction
/// </summary>
public record AddReactionRequest
{
    public string Emoji { get; init; } = string.Empty;
    public string? ReactorName { get; init; }
}
