using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace LogicCommandCenter.Api.Models.Blog;

/// <summary>
/// A single user's reaction on either a post or a comment (exactly one target).
/// </summary>
public class BlogReaction
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public User? User { get; set; }

    public BlogReactionKind Kind { get; set; }

    public Guid? PostId { get; set; }

    [JsonIgnore]
    public BlogPost? Post { get; set; }

    public Guid? CommentId { get; set; }

    [JsonIgnore]
    public BlogComment? Comment { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
