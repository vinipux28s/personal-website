using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LogicCommandCenter.Api.Models.Blog;

/// <summary>
/// Core blog article with draft/published lifecycle and platform-specific social drafts.
/// </summary>
public class BlogPost
{
    public Guid Id { get; set; }

    [Required]
    [MaxLength(200)]
    public string Slug { get; set; } = string.Empty;

    [Required]
    [MaxLength(300)]
    public string Title { get; set; } = string.Empty;

    /// <summary>Short summary shown on the blog index and social previews.</summary>
    [MaxLength(500)]
    public string Excerpt { get; set; } = string.Empty;

    /// <summary>Markdown body of the article.</summary>
    [Required]
    public string ContentMarkdown { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? CoverImageUrl { get; set; }

    public BlogPostStatus Status { get; set; } = BlogPostStatus.Draft;

    /// <summary>Tech/topic tags stored as a JSON array in PostgreSQL.</summary>
    public List<string> Tags { get; set; } = [];

    public int ReadingTimeMinutes { get; set; }

    public Guid AuthorId { get; set; }

    public User? Author { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? PublishedAt { get; set; }

    /// <summary>Editable LinkedIn-specific copy used for Buffer dispatch.</summary>
    public string? LinkedInCopy { get; set; }

    /// <summary>Editable X/Twitter-specific copy used for Buffer dispatch.</summary>
    public string? XCopy { get; set; }

    /// <summary>Optional social card / graphic URL chosen or suggested by AI.</summary>
    [MaxLength(1000)]
    public string? SocialImageUrl { get; set; }

    /// <summary>DEV.to article URL after successful cross-post (if any).</summary>
    [MaxLength(1000)]
    public string? DevToUrl { get; set; }

    public List<BlogComment> Comments { get; set; } = [];

    public List<BlogReaction> Reactions { get; set; } = [];

    public List<BlogSocialMetric> SocialMetrics { get; set; } = [];
}
