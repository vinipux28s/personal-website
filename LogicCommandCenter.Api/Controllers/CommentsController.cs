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
    private const string OwnerAssigneeId = "owner";
    private const string OwnerAssigneeUsername = "vinipux28";
    private const string OwnerAssigneeAvatarUrl = "/oleksandr-vinichenko-portrait.jpg";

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
            .Include(c => c.TimelineEvents)
            .Include(c => c.Reactions)
                .ThenInclude(r => r.User)
            .Include(c => c.Replies)
                .ThenInclude(r => r.User)
            .Include(c => c.Replies)
                .ThenInclude(r => r.Reactions)
                    .ThenInclude(rr => rr.User)
            .Include(c => c.Replies)
                .ThenInclude(r => r.Replies)
                    .ThenInclude(rr => rr.User)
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

        if (request.Content.Length > 5000)
        {
            return BadRequest("Comment content must be 5000 characters or less.");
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
            AssignedToOwner = IsOwnerAssignment(request.AssigneeId),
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
        var createdCommentDto = MapToDto(comment, false);

        _logger.LogInformation("New comment created: {CommentId} by {Author} [{Labels}]", comment.Id, comment.AuthorName, string.Join(",", comment.Labels));

        // Broadcast to all connected clients via SignalR
        await _hubContext.Clients.All.SendAsync("CommentAdded", new
        {
            Action = "add",
            Comment = createdCommentDto,
            Timestamp = DateTime.UtcNow
        });

        return CreatedAtAction(nameof(GetComment), new { id = comment.Id }, createdCommentDto);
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
            .FirstOrDefaultAsync(c => c.Id == id);
        if (comment == null) return NotFound();

        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
        if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out var userId)) return Unauthorized();

        var isAdmin = User.FindFirst("IsAdmin")?.Value == "True";

        if (!CanManageComment(comment, userId, isAdmin))
        {
            return Forbid();
        }

        var timelineEvents = new List<IssueTimelineEvent>();
        var actor = await _context.Users.FindAsync(userId);
        var previousLabels = comment.Labels.ToList();
        var previousProjects = comment.Projects.ToList();
        var previousAssignedToOwner = comment.AssignedToOwner;
        var previousAssigneeName = previousAssignedToOwner ? OwnerAssigneeUsername : null;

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

        var requestedOwnerAssignment = request.AssigneeId != null;
        if (requestedOwnerAssignment)
        {
            if (IsOwnerAssignment(request.AssigneeId))
            {
                comment.AssignedToOwner = true;
            }
        }
        else if (request.ClearAssignee && isAdmin)
        {
            comment.AssignedToOwner = false;
        }

        if (comment.ParentId == null)
        {
            var labelDiff = ComputeDiff(previousLabels, comment.Labels);
            if (labelDiff.Added.Count > 0 || labelDiff.Removed.Count > 0)
            {
                timelineEvents.Add(CreateTimelineEvent(comment.Id, actor, "labels-changed", addedLabels: labelDiff.Added, removedLabels: labelDiff.Removed));
            }

            var projectDiff = ComputeDiff(previousProjects, comment.Projects);
            if (projectDiff.Added.Count > 0 || projectDiff.Removed.Count > 0)
            {
                timelineEvents.Add(CreateTimelineEvent(comment.Id, actor, "projects-changed", addedProjects: projectDiff.Added, removedProjects: projectDiff.Removed));
            }

            if (previousAssignedToOwner != comment.AssignedToOwner)
            {
                timelineEvents.Add(CreateTimelineEvent(
                    comment.Id,
                    actor,
                    "assignee-changed",
                    fromAssigneeName: previousAssigneeName,
                    toAssigneeName: comment.AssignedToOwner ? OwnerAssigneeUsername : null));
            }
        }

        if (timelineEvents.Count > 0)
        {
            _context.IssueTimelineEvents.AddRange(timelineEvents);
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

        foreach (var timelineEvent in timelineEvents)
        {
            await _hubContext.Clients.All.SendAsync("IssueTimelineEventAdded", MapTimelineEventToDto(timelineEvent));
        }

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

        var previousStatus = comment.Status;
        comment.Status = request.Status.ToLower();
        var actor = await GetCurrentUserAsync();
        var timelineEvent = CreateTimelineEvent(id, actor, "status-changed", fromStatus: previousStatus, toStatus: comment.Status);
        _context.IssueTimelineEvents.Add(timelineEvent);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Comment {CommentId} status updated to {Status}", id, comment.Status);

        // Broadcast status change
        await _hubContext.Clients.All.SendAsync("CommentStatusChanged", new
        {
            CommentId = id,
            Status = comment.Status,
            Timestamp = DateTime.UtcNow
        });
        await _hubContext.Clients.All.SendAsync("IssueTimelineEventAdded", MapTimelineEventToDto(timelineEvent));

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
        var actor = await GetCurrentUserAsync();
        var timelineEvent = CreateTimelineEvent(id, actor, "pin-toggled", pinned: comment.IsPinned);
        _context.IssueTimelineEvents.Add(timelineEvent);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Comment {CommentId} pin status updated to {IsPinned}", id, comment.IsPinned);

        await _hubContext.Clients.All.SendAsync("CommentPinned", new 
        {
            CommentId = id,
            IsPinned = comment.IsPinned,
            Timestamp = DateTime.UtcNow
        });
        await _hubContext.Clients.All.SendAsync("IssueTimelineEventAdded", MapTimelineEventToDto(timelineEvent));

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

        var issueId = await GetIssueIdAsync(commentId);

        // Check if this user already has ANY reaction on this comment
        var existingReaction = comment.Reactions
            .FirstOrDefault(r => r.UserId == userId);

        if (existingReaction != null)
        {
            // If same emoji, remove it (Toggle OFF)
            if (existingReaction.Emoji == request.Emoji)
            {
                var removalEvent = CreateTimelineEvent(
                    issueId,
                    user,
                    "reaction-removed",
                    commentId: commentId,
                    reactionId: existingReaction.Id,
                    emoji: existingReaction.Emoji);
                _context.IssueTimelineEvents.Add(removalEvent);
                _context.Reactions.Remove(existingReaction);
                await _context.SaveChangesAsync();

                await _hubContext.Clients.All.SendAsync("ReactionRemoved", new ReactionMessage
                {
                    Action = "remove",
                    CommentId = commentId,
                    Reaction = existingReaction,
                    Timestamp = DateTime.UtcNow
                });
                await _hubContext.Clients.All.SendAsync("IssueTimelineEventAdded", MapTimelineEventToDto(removalEvent));

                return Ok(new { status = "removed" });
            }
            else
            {
                // If different emoji, remove old and add new (Replace)
                var removalEvent = CreateTimelineEvent(
                    issueId,
                    user,
                    "reaction-removed",
                    commentId: commentId,
                    reactionId: existingReaction.Id,
                    emoji: existingReaction.Emoji);
                _context.IssueTimelineEvents.Add(removalEvent);
                _context.Reactions.Remove(existingReaction);
                await _context.SaveChangesAsync();
                
                // Notify removal of old
                await _hubContext.Clients.All.SendAsync("ReactionRemoved", new ReactionMessage
                {
                    Action = "remove",
                    CommentId = commentId,
                    Reaction = existingReaction,
                    Timestamp = DateTime.UtcNow
                });
                await _hubContext.Clients.All.SendAsync("IssueTimelineEventAdded", MapTimelineEventToDto(removalEvent));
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
        var addEvent = CreateTimelineEvent(
            issueId,
            user,
            "reaction-added",
            commentId: commentId,
            emoji: reaction.Emoji);
        _context.IssueTimelineEvents.Add(addEvent);
        await _context.SaveChangesAsync();
        addEvent.ReactionId = reaction.Id;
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
        await _hubContext.Clients.All.SendAsync("IssueTimelineEventAdded", MapTimelineEventToDto(addEvent));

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

        if (!CanManageComment(comment, userId, isAdmin))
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
            Assignee = comment.AssignedToOwner ? CreateOwnerAssigneeDto() : null,
            ParentId = comment.ParentId,
            IpAddress = includeAdmin ? comment.IpAddress : null,
            Location = includeAdmin ? comment.Location : null,
            UserAgent = includeAdmin ? comment.UserAgent : null,
            Reactions = comment.Reactions,
            TimelineEvents = comment.TimelineEvents
                .OrderBy(e => e.CreatedAt)
                .Select(MapTimelineEventToDto)
                .ToList(),
            Replies = comment.Replies?.Select(r => MapToDto(r, includeAdmin)).ToList() ?? new()
        };
    }

    private async Task<User?> GetCurrentUserAsync()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
        if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out var userId))
        {
            return null;
        }

        return await _context.Users.FindAsync(userId);
    }

    private async Task<int> GetIssueIdAsync(int commentId)
    {
        var current = await _context.Comments
            .AsNoTracking()
            .Where(c => c.Id == commentId)
            .Select(c => new { c.Id, c.ParentId })
            .FirstOrDefaultAsync();

        if (current == null)
        {
            throw new InvalidOperationException($"Comment {commentId} not found.");
        }

        while (current.ParentId.HasValue)
        {
            current = await _context.Comments
                .AsNoTracking()
                .Where(c => c.Id == current.ParentId.Value)
                .Select(c => new { c.Id, c.ParentId })
                .FirstAsync();
        }

        return current.Id;
    }

    private static (List<string> Added, List<string> Removed) ComputeDiff(List<string> before, List<string> after)
    {
        var beforeSet = before.ToHashSet(StringComparer.OrdinalIgnoreCase);
        var afterSet = after.ToHashSet(StringComparer.OrdinalIgnoreCase);

        return (
            Added: after.Where(item => !beforeSet.Contains(item)).ToList(),
            Removed: before.Where(item => !afterSet.Contains(item)).ToList()
        );
    }

    private static IssueTimelineEvent CreateTimelineEvent(
        int issueId,
        User? actor,
        string type,
        int? commentId = null,
        int? reactionId = null,
        string? fromStatus = null,
        string? toStatus = null,
        bool? pinned = null,
        Guid? fromAssigneeId = null,
        string? fromAssigneeName = null,
        Guid? toAssigneeId = null,
        string? toAssigneeName = null,
        List<string>? addedLabels = null,
        List<string>? removedLabels = null,
        List<string>? addedProjects = null,
        List<string>? removedProjects = null,
        string? emoji = null)
    {
        return new IssueTimelineEvent
        {
            IssueId = issueId,
            CommentId = commentId,
            ReactionId = reactionId,
            ActorUserId = actor?.Id,
            ActorName = actor?.Name,
            ActorAvatarUrl = actor?.AvatarUrl,
            Type = type,
            FromStatus = fromStatus,
            ToStatus = toStatus,
            Pinned = pinned,
            FromAssigneeId = fromAssigneeId,
            FromAssigneeName = fromAssigneeName,
            ToAssigneeId = toAssigneeId,
            ToAssigneeName = toAssigneeName,
            AddedLabels = addedLabels ?? new(),
            RemovedLabels = removedLabels ?? new(),
            AddedProjects = addedProjects ?? new(),
            RemovedProjects = removedProjects ?? new(),
            Emoji = emoji,
            CreatedAt = DateTime.UtcNow
        };
    }

    private static IssueTimelineEventDto MapTimelineEventToDto(IssueTimelineEvent timelineEvent)
    {
        return new IssueTimelineEventDto
        {
            Id = timelineEvent.Id,
            IssueId = timelineEvent.IssueId,
            CommentId = timelineEvent.CommentId,
            ReactionId = timelineEvent.ReactionId,
            ActorUserId = timelineEvent.ActorUserId,
            ActorName = timelineEvent.ActorName,
            ActorAvatarUrl = timelineEvent.ActorAvatarUrl,
            Type = timelineEvent.Type,
            FromStatus = timelineEvent.FromStatus,
            ToStatus = timelineEvent.ToStatus,
            Pinned = timelineEvent.Pinned,
            FromAssigneeId = timelineEvent.FromAssigneeId,
            FromAssigneeName = timelineEvent.FromAssigneeName,
            ToAssigneeId = timelineEvent.ToAssigneeId,
            ToAssigneeName = timelineEvent.ToAssigneeName,
            AddedLabels = timelineEvent.AddedLabels,
            RemovedLabels = timelineEvent.RemovedLabels,
            AddedProjects = timelineEvent.AddedProjects,
            RemovedProjects = timelineEvent.RemovedProjects,
            Emoji = timelineEvent.Emoji,
            CreatedAt = timelineEvent.CreatedAt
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
            Id = user.Id.ToString(), 
            Name = user.Name, 
            AvatarUrl = avatarUrl,
            IsAdmin = user.IsAdmin
        };
    }

    private static bool IsOwnerAssignment(string? assigneeId)
    {
        if (string.IsNullOrWhiteSpace(assigneeId))
        {
            return false;
        }

        return string.Equals(assigneeId, OwnerAssigneeId, StringComparison.OrdinalIgnoreCase)
            || string.Equals(assigneeId, OwnerAssigneeUsername, StringComparison.OrdinalIgnoreCase);
    }

    private static UserDto CreateOwnerAssigneeDto()
    {
        return new UserDto
        {
            Id = OwnerAssigneeId,
            Name = OwnerAssigneeUsername,
            AvatarUrl = OwnerAssigneeAvatarUrl,
            IsAdmin = true
        };
    }

    private static bool CanManageComment(Comment comment, Guid userId, bool isAdmin)
    {
        return isAdmin || comment.UserId == userId;
    }
}

public class UserDto
{
    public string Id { get; set; } = string.Empty;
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
    public List<IssueTimelineEventDto> TimelineEvents { get; set; } = new();
    public List<CommentDto> Replies { get; set; } = new();
}

public class IssueTimelineEventDto
{
    public int Id { get; set; }
    public int IssueId { get; set; }
    public int? CommentId { get; set; }
    public int? ReactionId { get; set; }
    public Guid? ActorUserId { get; set; }
    public string? ActorName { get; set; }
    public string? ActorAvatarUrl { get; set; }
    public string Type { get; set; } = string.Empty;
    public string? FromStatus { get; set; }
    public string? ToStatus { get; set; }
    public bool? Pinned { get; set; }
    public Guid? FromAssigneeId { get; set; }
    public string? FromAssigneeName { get; set; }
    public Guid? ToAssigneeId { get; set; }
    public string? ToAssigneeName { get; set; }
    public List<string> AddedLabels { get; set; } = new();
    public List<string> RemovedLabels { get; set; } = new();
    public List<string> AddedProjects { get; set; } = new();
    public List<string> RemovedProjects { get; set; } = new();
    public string? Emoji { get; set; }
    public DateTime CreatedAt { get; set; }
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
    public string? AssigneeId { get; init; }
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
    public string? AssigneeId { get; init; }
    public bool ClearAssignee { get; init; }
}

/// <summary>
/// Request model for adding a reaction
/// </summary>
public record AddReactionRequest
{
    public string Emoji { get; init; } = string.Empty;
    public string? ReactorName { get; init; }
}
