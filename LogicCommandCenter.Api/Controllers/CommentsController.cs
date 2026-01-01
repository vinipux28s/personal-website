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

    public CommentsController(
        LogicCommandCenterContext context,
        IHubContext<GuestbookHub> hubContext,
        ILogger<CommentsController> logger)
    {
        _context = context;
        _hubContext = hubContext;
        _logger = logger;
    }

    /// <summary>
    /// Get all comments with their reactions
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Comment>>> GetComments()
    {
        var comments = await _context.Comments
            .Include(c => c.Reactions)
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync();

        return Ok(comments);
    }

    /// <summary>
    /// Get a specific comment by ID
    /// </summary>
    [HttpGet("{id}")]
    public async Task<ActionResult<Comment>> GetComment(int id)
    {
        var comment = await _context.Comments
            .Include(c => c.Reactions)
            .FirstOrDefaultAsync(c => c.Id == id);

        if (comment == null)
        {
            return NotFound();
        }

        return Ok(comment);
    }

    /// <summary>
    /// Create a new comment
    /// </summary>
    [HttpPost]
    public async Task<ActionResult<Comment>> PostComment([FromBody] CreateCommentRequest request)
    {
        // Basic validation
        if (string.IsNullOrWhiteSpace(request.AuthorName) || string.IsNullOrWhiteSpace(request.Content))
        {
            return BadRequest("Author name and content are required.");
        }

        if (request.Content.Length > 1000)
        {
            return BadRequest("Comment content must be 1000 characters or less.");
        }

        var comment = new Comment
        {
            AuthorName = request.AuthorName.Trim(),
            AuthorEmail = request.AuthorEmail?.Trim(),
            Content = request.Content.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        _context.Comments.Add(comment);
        await _context.SaveChangesAsync();

        _logger.LogInformation("New comment created: {CommentId} by {Author}", comment.Id, comment.AuthorName);

        // Broadcast to all connected clients via SignalR
        await _hubContext.Clients.All.SendAsync("CommentAdded", new CommentMessage
        {
            Action = "add",
            Comment = comment,
            Timestamp = DateTime.UtcNow
        });

        return CreatedAtAction(nameof(GetComment), new { id = comment.Id }, comment);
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

        // If the comment has an email and someone reacted, we could send a notification here
        if (!string.IsNullOrEmpty(comment.AuthorEmail))
        {
            _logger.LogInformation("Notification should be sent to {Email} for reaction on comment {CommentId}",
                comment.AuthorEmail, commentId);
            // TODO: Implement email notification service
        }

        return Ok(reaction);
    }
}

/// <summary>
/// Request model for creating a comment
/// </summary>
public record CreateCommentRequest
{
    public string AuthorName { get; init; } = string.Empty;
    public string? AuthorEmail { get; init; }
    public string Content { get; init; } = string.Empty;
}

/// <summary>
/// Request model for adding a reaction
/// </summary>
public record AddReactionRequest
{
    public string Emoji { get; init; } = string.Empty;
    public string? ReactorName { get; init; }
}
