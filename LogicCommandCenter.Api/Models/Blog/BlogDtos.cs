using System.ComponentModel.DataAnnotations;

namespace LogicCommandCenter.Api.Models.Blog;

public record BlogAuthorDto(Guid Id, string Name, string? AvatarUrl);

public record BlogReactionUserDto(Guid Id, string Name, string? AvatarUrl, BlogReactionKind Kind);

public record BlogReactionSummaryDto(
    BlogReactionKind Kind,
    int Count,
    bool ViewerReacted);

public record BlogSocialMetricDto(
    SocialPlatform Platform,
    string? ExternalUrl,
    int? ReactionCount,
    int? CommentCount,
    int? RepostCount,
    DateTime? LastSyncedAt);

public record BlogCommentDto(
    Guid Id,
    Guid PostId,
    Guid? ParentId,
    string Content,
    DateTime CreatedAt,
    bool IsDeleted,
    BlogAuthorDto Author,
    IReadOnlyList<BlogReactionSummaryDto> Reactions,
    IReadOnlyList<BlogCommentDto> Replies);

public record BlogPostListItemDto(
    Guid Id,
    string Slug,
    string Title,
    string Excerpt,
    IReadOnlyList<string> ImageUrls,
    BlogPostStatus Status,
    IReadOnlyList<string> Tags,
    int ReadingTimeMinutes,
    DateTime? PublishedAt,
    int CommentCount,
    int ReactionCount,
    IReadOnlyList<BlogSocialMetricDto> SocialMetrics,
    bool IsPinned = false,
    int ViewCount = 0);

public record BlogPostDetailDto(
    Guid Id,
    string Slug,
    string Title,
    string Excerpt,
    string ContentMarkdown,
    IReadOnlyList<string> ImageUrls,
    BlogPostStatus Status,
    IReadOnlyList<string> Tags,
    int ReadingTimeMinutes,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    DateTime? PublishedAt,
    BlogAuthorDto Author,
    string? LinkedInCopy,
    string? XCopy,
    string? DevToUrl,
    IReadOnlyList<BlogReactionSummaryDto> Reactions,
    IReadOnlyList<BlogSocialMetricDto> SocialMetrics,
    IReadOnlyList<BlogCommentDto> Comments,
    bool IsPinned = false,
    string? ArticleUrl = null,
    int ViewCount = 0);

public record BlogPostViewCountDto(Guid PostId, int ViewCount, bool Counted);

public record SetBlogPostPinRequest(bool IsPinned);

public class CreateBlogPostRequest
{
    [Required, MaxLength(300)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(200)]
    public string? Slug { get; set; }

    [MaxLength(500)]
    public string Excerpt { get; set; } = string.Empty;

    [Required]
    public string ContentMarkdown { get; set; } = string.Empty;

    public List<string> ImageUrls { get; set; } = [];

    public List<string> Tags { get; set; } = [];

    public string? LinkedInCopy { get; set; }

    public string? XCopy { get; set; }

}

public class UpdateBlogPostRequest : CreateBlogPostRequest
{
    public BlogPostStatus? Status { get; set; }
}

public class CreateBlogCommentRequest
{
    [Required, MaxLength(4000)]
    public string Content { get; set; } = string.Empty;

    public Guid? ParentId { get; set; }
}

public class ToggleBlogReactionRequest
{
    [Required]
    public BlogReactionKind Kind { get; set; }

    public Guid? PostId { get; set; }

    public Guid? CommentId { get; set; }
}

public class RepurposeSocialCopyRequest
{
    /// <summary>Optional override; defaults to the post body.</summary>
    public string? SourceMarkdown { get; set; }
}

public record SocialRepurposeResultDto(
    string LinkedInCopy,
    string XCopy,
    string? SuggestedImageUrl,
    string ImageRationale);

public record BlogImageUploadDto(string Url, string FileName, long Size);

public record BlogImageUploadResultDto(IReadOnlyList<BlogImageUploadDto> Images);

public class PublishBlogPostRequest
{
    /// <summary>When true, also dispatch LinkedIn/X via Buffer.</summary>
    public bool DispatchToBuffer { get; set; } = true;

    /// <summary>Publish immediately; false uses the channel's next queue slot.</summary>
    public bool BufferPublishNow { get; set; } = true;
    public bool CreateNewSocialPosts { get; set; }

    /// <summary>Append the article URL to nonempty LinkedIn/X posts.</summary>
    public bool IncludeArticleLink { get; set; } = true;

    /// <summary>When true, also cross-post to DEV.to.</summary>
    public bool DispatchToDevTo { get; set; }

    public string? LinkedInCopyOverride { get; set; }

    public string? XCopyOverride { get; set; }
}

public record PublishBlogPostResultDto(
    BlogPostDetailDto Post,
    bool BufferDispatched,
    bool DevToDispatched,
    string? Message);
