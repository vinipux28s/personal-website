using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace LogicCommandCenter.Api.Models.Blog;

/// <summary>
/// Cached engagement counters and deep-link for an external social platform post.
/// Updated by the background metric polling service.
/// </summary>
public class BlogSocialMetric
{
    public Guid Id { get; set; }

    public Guid PostId { get; set; }

    [JsonIgnore]
    public BlogPost? Post { get; set; }

    public SocialPlatform Platform { get; set; }

    /// <summary>Deep-link to the original post on the external platform.</summary>
    [MaxLength(1000)]
    public string? ExternalUrl { get; set; }

    /// <summary>Buffer update id used to poll analytics when available.</summary>
    [MaxLength(100)]
    public string? BufferUpdateId { get; set; }

    public int? ReactionCount { get; set; }

    public int? CommentCount { get; set; }

    public int? RepostCount { get; set; }

    public DateTime? LastSyncedAt { get; set; }
}
