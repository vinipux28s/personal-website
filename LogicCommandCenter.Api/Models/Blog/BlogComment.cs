using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace LogicCommandCenter.Api.Models.Blog;

/// <summary>Native threaded comment on a blog post.</summary>
public class BlogComment
{
    public Guid Id { get; set; }

    public Guid PostId { get; set; }

    [JsonIgnore]
    public BlogPost? Post { get; set; }

    public Guid UserId { get; set; }

    public User? User { get; set; }

    public Guid? ParentId { get; set; }

    [JsonIgnore]
    public BlogComment? Parent { get; set; }

    public List<BlogComment> Replies { get; set; } = [];

    [Required]
    [MaxLength(4000)]
    public string Content { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    public bool IsDeleted { get; set; }

    public List<BlogReaction> Reactions { get; set; } = [];
}
