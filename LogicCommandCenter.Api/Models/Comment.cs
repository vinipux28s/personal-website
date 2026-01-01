namespace LogicCommandCenter.Api.Models;

/// <summary>
/// Represents a comment in the peer review guestbook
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
    /// The comment content (supports Markdown)
    /// </summary>
    public string Content { get; set; } = string.Empty;
    
    /// <summary>
    /// When the comment was created
    /// </summary>
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    /// <summary>
    /// Collection of reactions to this comment
    /// </summary>
    public List<Reaction> Reactions { get; set; } = new();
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
