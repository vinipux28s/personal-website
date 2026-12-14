using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Models.Blog;
using Microsoft.EntityFrameworkCore;

namespace LogicCommandCenter.Api.Services.Blog;

public interface IBlogPostService
{
    Task<IReadOnlyList<BlogPostListItemDto>> ListAsync(string? search, string? tag, bool includeDrafts, Guid? viewerId, CancellationToken ct);
    Task<BlogPostDetailDto?> GetBySlugAsync(string slug, bool includeDrafts, Guid? viewerId, CancellationToken ct);
    Task<BlogPostDetailDto?> GetByIdAsync(Guid id, Guid? viewerId, CancellationToken ct);
    Task<BlogPostDetailDto> CreateAsync(CreateBlogPostRequest request, Guid authorId, CancellationToken ct);
    Task<BlogPostDetailDto> UpdateAsync(Guid id, UpdateBlogPostRequest request, CancellationToken ct);
    Task DeleteAsync(Guid id, CancellationToken ct);
    Task<BlogPostDetailDto> SetStatusAsync(Guid id, BlogPostStatus status, CancellationToken ct);
    Task<BlogPostDetailDto> SetPinnedAsync(Guid id, bool isPinned, CancellationToken ct);
    Task<BlogPostViewCountDto?> RecordViewAsync(Guid id, bool shouldIncrement, CancellationToken cancellationToken = default);
}

public sealed class BlogPostService : IBlogPostService
{
    private static readonly Regex NonSlugChars = new(@"[^a-z0-9\s-]", RegexOptions.Compiled);
    private static readonly Regex Whitespace = new(@"\s+", RegexOptions.Compiled);

    private readonly LogicCommandCenterContext _db;
    private readonly ILogger<BlogPostService> _logger;
    private readonly string _publicSiteBaseUrl;

    public BlogPostService(LogicCommandCenterContext db, ILogger<BlogPostService> logger, IConfiguration configuration)
    {
        _db = db;
        _logger = logger;
        var configuredBaseUrl = configuration["Blog:PublicSiteBaseUrl"];
        _publicSiteBaseUrl = string.IsNullOrWhiteSpace(configuredBaseUrl)
            ? configuration["FrontendUrl"] ?? string.Empty
            : configuredBaseUrl;
    }

    public async Task<IReadOnlyList<BlogPostListItemDto>> ListAsync(
        string? search,
        string? tag,
        bool includeDrafts,
        Guid? viewerId,
        CancellationToken ct)
    {
        var query = _db.BlogPosts
            .AsNoTracking()
            .Include(p => p.SocialMetrics)
            .Include(p => p.Reactions)
            .Include(p => p.Comments)
            .AsQueryable();

        if (!includeDrafts)
        {
            query = query.Where(p => p.Status == BlogPostStatus.Published);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(p =>
                p.Title.ToLower().Contains(term) ||
                p.Excerpt.ToLower().Contains(term) ||
                p.ContentMarkdown.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(tag))
        {
            var normalized = tag.Trim();
            query = query.Where(p => p.Tags.Any(t => t.ToLower() == normalized.ToLower()));
        }

        var posts = await query
            .OrderByDescending(p => p.IsPinned)
            .ThenByDescending(p => p.PublishedAt ?? p.CreatedAt)
            .ToListAsync(ct);

        return posts.Select(MapListItem).ToList();
    }

    public async Task<BlogPostDetailDto?> GetBySlugAsync(
        string slug,
        bool includeDrafts,
        Guid? viewerId,
        CancellationToken ct)
    {
        var post = await LoadDetailQuery()
            .FirstOrDefaultAsync(p => p.Slug == slug, ct);

        if (post is null)
        {
            return null;
        }

        if (!includeDrafts && post.Status != BlogPostStatus.Published)
        {
            return null;
        }

        return MapDetail(post, viewerId);
    }

    public async Task<BlogPostDetailDto?> GetByIdAsync(Guid id, Guid? viewerId, CancellationToken ct)
    {
        var post = await LoadDetailQuery().FirstOrDefaultAsync(p => p.Id == id, ct);
        return post is null ? null : MapDetail(post, viewerId);
    }

    public async Task<BlogPostDetailDto> CreateAsync(CreateBlogPostRequest request, Guid authorId, CancellationToken ct)
    {
        var author = await _db.Users.FindAsync([authorId], ct)
            ?? throw new KeyNotFoundException("Author not found.");

        var slug = await EnsureUniqueSlugAsync(
            string.IsNullOrWhiteSpace(request.Slug) ? Slugify(request.Title) : Slugify(request.Slug),
            excludeId: null,
            ct);

        var now = DateTime.UtcNow;
        var post = new BlogPost
        {
            Id = Guid.NewGuid(),
            Slug = slug,
            Title = request.Title.Trim(),
            Excerpt = string.IsNullOrWhiteSpace(request.Excerpt)
                ? BuildExcerpt(request.ContentMarkdown)
                : request.Excerpt.Trim(),
            ContentMarkdown = request.ContentMarkdown,
            ImageUrls = NormalizeImageUrls(request.ImageUrls),
            Tags = NormalizeTags(request.Tags),
            ReadingTimeMinutes = EstimateReadingTime(request.ContentMarkdown),
            AuthorId = author.Id,
            LinkedInCopy = request.LinkedInCopy,
            XCopy = request.XCopy,
            Status = BlogPostStatus.Draft,
            CreatedAt = now,
            UpdatedAt = now
        };

        _db.BlogPosts.Add(post);
        await _db.SaveChangesAsync(ct);

        _logger.LogInformation("Created blog draft {PostId} slug={Slug} author={AuthorId}", post.Id, post.Slug, authorId);

        return (await GetByIdAsync(post.Id, authorId, ct))!;
    }

    public async Task<BlogPostDetailDto> UpdateAsync(Guid id, UpdateBlogPostRequest request, CancellationToken ct)
    {
        var post = await _db.BlogPosts.FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new KeyNotFoundException($"Post {id} not found.");

        var desiredSlug = string.IsNullOrWhiteSpace(request.Slug) ? Slugify(request.Title) : Slugify(request.Slug);
        post.Slug = await EnsureUniqueSlugAsync(desiredSlug, excludeId: id, ct);
        post.Title = request.Title.Trim();
        post.Excerpt = string.IsNullOrWhiteSpace(request.Excerpt)
            ? BuildExcerpt(request.ContentMarkdown)
            : request.Excerpt.Trim();
        post.ContentMarkdown = request.ContentMarkdown;
        post.ImageUrls = NormalizeImageUrls(request.ImageUrls);
        post.Tags = NormalizeTags(request.Tags);
        post.ReadingTimeMinutes = EstimateReadingTime(request.ContentMarkdown);
        post.LinkedInCopy = request.LinkedInCopy;
        post.XCopy = request.XCopy;
        post.UpdatedAt = DateTime.UtcNow;

        if (request.Status.HasValue && request.Status.Value != post.Status)
        {
            ApplyStatus(post, request.Status.Value);
        }

        await _db.SaveChangesAsync(ct);
        _logger.LogInformation("Updated blog post {PostId} status={Status}", post.Id, post.Status);

        return (await GetByIdAsync(post.Id, null, ct))!;
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        var post = await _db.BlogPosts.FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new KeyNotFoundException($"Post {id} not found.");

        _db.BlogPosts.Remove(post);
        await _db.SaveChangesAsync(ct);
        _logger.LogInformation("Deleted blog post {PostId}", id);
    }

    public async Task<BlogPostDetailDto> SetStatusAsync(Guid id, BlogPostStatus status, CancellationToken ct)
    {
        var post = await _db.BlogPosts.FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new KeyNotFoundException($"Post {id} not found.");

        ApplyStatus(post, status);
        post.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        _logger.LogInformation("Blog post {PostId} status -> {Status}", id, status);
        return (await GetByIdAsync(id, null, ct))!;
    }

    public async Task<BlogPostDetailDto> SetPinnedAsync(Guid id, bool isPinned, CancellationToken ct)
    {
        var post = await _db.BlogPosts.FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new KeyNotFoundException($"Post {id} not found.");
        post.IsPinned = isPinned;
        post.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return (await GetByIdAsync(id, null, ct))!;
    }

    public async Task<BlogPostViewCountDto?> RecordViewAsync(Guid id, bool shouldIncrement, CancellationToken cancellationToken = default)
    {
        if (shouldIncrement)
        {
            var updatedRows = await _db.BlogPosts
                .Where(p => p.Id == id && p.Status == BlogPostStatus.Published)
                .ExecuteUpdateAsync(
                    setters => setters.SetProperty(p => p.ViewCount, p => p.ViewCount + 1),
                    cancellationToken);

            if (updatedRows == 0)
            {
                return null;
            }
        }

        var postView = await _db.BlogPosts
            .AsNoTracking()
            .Where(p => p.Id == id && p.Status == BlogPostStatus.Published)
            .Select(p => new { p.ViewCount })
            .FirstOrDefaultAsync(cancellationToken);

        return postView is null
            ? null
            : new BlogPostViewCountDto(id, postView.ViewCount, shouldIncrement);
    }

    private IQueryable<BlogPost> LoadDetailQuery() =>
        _db.BlogPosts
            .AsNoTracking()
            .Include(p => p.Author)
            .Include(p => p.SocialMetrics)
            .Include(p => p.Reactions).ThenInclude(r => r.User)
            .Include(p => p.Comments).ThenInclude(c => c.User)
            .Include(p => p.Comments).ThenInclude(c => c.Reactions).ThenInclude(r => r.User)
            .Include(p => p.Comments).ThenInclude(c => c.Replies).ThenInclude(r => r.User)
            .Include(p => p.Comments).ThenInclude(c => c.Replies).ThenInclude(r => r.Reactions).ThenInclude(rr => rr.User);

    private static void ApplyStatus(BlogPost post, BlogPostStatus status)
    {
        post.Status = status;
        if (status == BlogPostStatus.Published)
        {
            post.PublishedAt ??= DateTime.UtcNow;
        }
    }

    private async Task<string> EnsureUniqueSlugAsync(string baseSlug, Guid? excludeId, CancellationToken ct)
    {
        var slug = string.IsNullOrWhiteSpace(baseSlug) ? "post" : baseSlug;
        var candidate = slug;
        var i = 2;

        while (await _db.BlogPosts.AnyAsync(p => p.Slug == candidate && (!excludeId.HasValue || p.Id != excludeId), ct))
        {
            candidate = $"{slug}-{i++}";
        }

        return candidate;
    }

    internal static string Slugify(string value)
    {
        var lower = value.Trim().ToLowerInvariant();
        lower = NonSlugChars.Replace(lower, string.Empty);
        lower = Whitespace.Replace(lower, "-").Trim('-');
        return string.IsNullOrEmpty(lower) ? "post" : lower;
    }

    internal static int EstimateReadingTime(string markdown)
    {
        var words = Regex.Matches(markdown, @"\b\w+\b").Count;
        return Math.Max(1, (int)Math.Ceiling(words / 200.0));
    }

    private static string BuildExcerpt(string markdown)
    {
        var plain = Regex.Replace(markdown, @"[#>*`\[\]()_~-]", " ");
        plain = Regex.Replace(plain, @"\s+", " ").Trim();
        return plain.Length <= 220 ? plain : plain[..217] + "...";
    }

    private static List<string> NormalizeTags(IEnumerable<string>? tags) =>
        (tags ?? [])
            .Select(t => t.Trim())
            .Where(t => t.Length > 0)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(12)
            .ToList();

    private static List<string> NormalizeImageUrls(IEnumerable<string>? urls) =>
        (urls ?? [])
            .Select(u => u.Trim())
            .Where(u => u.Length > 0 && u.Length <= 1000)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

    private static BlogPostListItemDto MapListItem(BlogPost post) =>
        new(
            post.Id,
            post.Slug,
            post.Title,
            post.Excerpt,
            post.ImageUrls,
            post.Status,
            post.Tags,
            post.ReadingTimeMinutes,
            post.PublishedAt,
            post.Comments.Count(c => !c.IsDeleted && c.ParentId == null),
            post.Reactions.Count,
            post.SocialMetrics.Select(MapMetric).ToList(),
            post.IsPinned,
            post.ViewCount);

    private BlogPostDetailDto MapDetail(BlogPost post, Guid? viewerId)
    {
        var topComments = post.Comments
            .Where(c => c.ParentId == null)
            .OrderBy(c => c.CreatedAt)
            .Select(c => MapComment(c, viewerId))
            .ToList();

        return new BlogPostDetailDto(
            post.Id,
            post.Slug,
            post.Title,
            post.Excerpt,
            post.ContentMarkdown,
            post.ImageUrls,
            post.Status,
            post.Tags,
            post.ReadingTimeMinutes,
            post.CreatedAt,
            post.UpdatedAt,
            post.PublishedAt,
            new BlogAuthorDto(post.AuthorId, post.Author?.Name ?? "Author", post.Author?.AvatarUrl),
            post.LinkedInCopy,
            post.XCopy,
            post.DevToUrl,
            SummarizeReactions(post.Reactions, viewerId),
            post.SocialMetrics.Select(MapMetric).ToList(),
            topComments,
            post.IsPinned,
            string.IsNullOrWhiteSpace(_publicSiteBaseUrl) ? null : BlogPublishingUrls.ArticleUrl(_publicSiteBaseUrl, post.Slug),
            post.ViewCount);
    }

    internal static BlogCommentDto MapComment(BlogComment comment, Guid? viewerId) =>
        new(
            comment.Id,
            comment.PostId,
            comment.ParentId,
            comment.IsDeleted ? "[deleted]" : comment.Content,
            comment.CreatedAt,
            comment.IsDeleted,
            new BlogAuthorDto(comment.UserId, comment.User?.Name ?? "User", comment.User?.AvatarUrl),
            SummarizeReactions(comment.Reactions, viewerId),
            comment.Replies
                .OrderBy(r => r.CreatedAt)
                .Select(r => MapComment(r, viewerId))
                .ToList());

    internal static IReadOnlyList<BlogReactionSummaryDto> SummarizeReactions(
        IEnumerable<BlogReaction> reactions,
        Guid? viewerId) =>
        Enum.GetValues<BlogReactionKind>()
            .Select(kind =>
            {
                var ofKind = reactions.Where(r => r.Kind == kind).ToList();
                return new BlogReactionSummaryDto(
                    kind,
                    ofKind.Count,
                    viewerId.HasValue && ofKind.Any(r => r.UserId == viewerId));
            })
            .Where(s => s.Count > 0 || s.ViewerReacted)
            .ToList();

    private static BlogSocialMetricDto MapMetric(BlogSocialMetric metric) =>
        new(
            metric.Platform,
            metric.ExternalUrl,
            metric.ReactionCount,
            metric.CommentCount,
            metric.RepostCount,
            metric.LastSyncedAt);
}
