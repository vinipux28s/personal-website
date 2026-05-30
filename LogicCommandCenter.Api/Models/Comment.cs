using System.Text.Json.Serialization;

namespace LogicCommandCenter.Api.Models;

/// <summary>
/// Represents a comment/issue in the feedback system
/// </summary>
public class Comment
{
    public int Id { get; set; }
    
    /// <summary>
    /// Name of the person leaving the comment
    /// </summary>
    public string AuthorName { get; set; } = string.Empty;
    
    /// <summary>
    /// Optional email for notifications
    /// </summary>
    public string? AuthorEmail { get; set; }

    /// <summary>
    /// The user who created the comment
    /// </summary>
    public Guid? UserId { get; set; }
    
    /// <summary>
    /// Navigation property to the user
    /// </summary>
    public User? User { get; set; }
    
    /// <summary>
    /// The title of the issue/comment
    /// </summary>
    public string Title { get; set; } = string.Empty;

    /// <summary>
    /// The comment content (supports Markdown)
    /// </summary>
    public string Content { get; set; } = string.Empty;
    
    /// <summary>
    /// When the comment was created
    /// </summary>
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    /// <summary>
    /// Issue labels/types (bug, suggestion, feedback, question, feature)
    /// </summary>
    public List<string> Labels { get; set; } = new();

    /// <summary>
    /// Whether the issue is pinned to the top
    /// </summary>
    public bool IsPinned { get; set; } = false;
    
    /// <summary>
    /// Issue status (open, in-progress, resolved, closed)
    /// </summary>
    public string Status { get; set; } = "open";

    /// <summary>
    /// The projects this issue is related to
    /// </summary>
    public List<string> Projects { get; set; } = new();

    /// <summary>
    /// The user assigned to this issue
    /// </summary>
    public Guid? AssigneeId { get; set; }

    /// <summary>
    /// Navigation property to the assignee
    /// </summary>
    public User? Assignee { get; set; }
    
    /// <summary>
    /// Parent comment ID for threaded replies (null for top-level comments)
    /// </summary>
    public int? ParentId { get; set; }
    
    /// <summary>
    /// Parent comment for navigation (excluded from serialization to prevent cycles)
    /// </summary>
    [JsonIgnore]
    public Comment? Parent { get; set; }
    
    /// <summary>
    /// Child comments/replies
    /// </summary>
    public List<Comment> Replies { get; set; } = new();
    
    /// <summary>
    /// IP address of the commenter (for admin purposes)
    /// </summary>
    public string? IpAddress { get; set; }
    
    /// <summary>
    /// Approximate location based on IP (for admin purposes)
    /// </summary>
    public string? Location { get; set; }
    
    /// <summary>
    /// User agent string (for admin purposes)
    /// </summary>
    public string? UserAgent { get; set; }
    
    /// <summary>
    /// Collection of reactions to this comment
    /// </summary>
    public List<Reaction> Reactions { get; set; } = new();

    /// <summary>
    /// Persisted timeline events for the root issue thread
    /// </summary>
    public List<IssueTimelineEvent> TimelineEvents { get; set; } = new();
}

/// <summary>
/// Represents a reaction (emoji) to a comment
/// </summary>
public class Reaction
{
    public int Id { get; set; }
    
    /// <summary>
    /// The comment this reaction belongs to
    /// </summary>
    public int CommentId { get; set; }
    
    /// <summary>
    /// Navigation property to the parent comment (excluded from serialization to prevent cycles)
    /// </summary>
    [JsonIgnore]
    public Comment Comment { get; set; } = null!;
    
    /// <summary>
    /// The emoji used for the reaction (e.g., "👍", "🎉", "❤️")
    /// </summary>
    public string Emoji { get; set; } = string.Empty;
    
    /// <summary>
    /// Name of the person who reacted (optional for anonymous reactions)
    /// </summary>
    public string? ReactorName { get; set; }

    /// <summary>
    /// The user who reacted
    /// </summary>
    public Guid? UserId { get; set; }
    
    /// <summary>
    /// Navigation property to the user
    /// </summary>
    public User? User { get; set; }
    
    /// <summary>
    /// When the reaction was added
    /// </summary>
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>
/// SignalR message for new comments
/// </summary>
public record CommentMessage
{
    public string Action { get; init; } = "add";
    public Comment Comment { get; init; } = null!;
    public DateTime Timestamp { get; init; } = DateTime.UtcNow;
}

/// <summary>
/// SignalR message for reactions
/// </summary>
public record ReactionMessage
{
    public string Action { get; init; } = "add";
    public int CommentId { get; init; }
    public Reaction Reaction { get; init; } = null!;
    public DateTime Timestamp { get; init; } = DateTime.UtcNow;
}
