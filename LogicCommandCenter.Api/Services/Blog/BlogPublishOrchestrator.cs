using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Models.Blog;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace LogicCommandCenter.Api.Services.Blog;

public interface IBlogPublishOrchestrator
{
    Task<PublishBlogPostResultDto> PublishAsync(Guid postId, PublishBlogPostRequest request, string publicSiteBaseUrl, CancellationToken ct);
    Task<SocialRepurposeResultDto> RepurposeAsync(Guid postId, RepurposeSocialCopyRequest request, CancellationToken ct);
    Task SyncMetricsForPublishedPostsAsync(CancellationToken ct);
}

/// <summary>
/// Coordinates local publish + optional Buffer/DEV.to dispatch without coupling UI to vendors.
/// </summary>
public sealed class BlogPublishOrchestrator : IBlogPublishOrchestrator
{
    private readonly LogicCommandCenterContext _db;
    private readonly IBlogPostService _posts;
    private readonly ISocialRepurposeService _repurpose;
    private readonly IBufferPublishService _buffer;
    private readonly IDevToPublishService _devTo;
    private readonly BlogOptions _options;
    private readonly ILogger<BlogPublishOrchestrator> _logger;

    public BlogPublishOrchestrator(
        LogicCommandCenterContext db,
        IBlogPostService posts,
        ISocialRepurposeService repurpose,
        IBufferPublishService buffer,
        IDevToPublishService devTo,
        IOptions<BlogOptions> options,
        ILogger<BlogPublishOrchestrator> logger)
    {
        _db = db;
        _posts = posts;
        _repurpose = repurpose;
        _buffer = buffer;
        _devTo = devTo;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<SocialRepurposeResultDto> RepurposeAsync(
        Guid postId,
        RepurposeSocialCopyRequest request,
        CancellationToken ct)
    {
        var post = await _db.BlogPosts.FirstOrDefaultAsync(p => p.Id == postId, ct)
            ?? throw new KeyNotFoundException($"Post {postId} not found.");

        var source = string.IsNullOrWhiteSpace(request.SourceMarkdown)
            ? post.ContentMarkdown
            : request.SourceMarkdown!;

        var result = await _repurpose.RepurposeAsync(post.Title, source, post.ImageUrls.FirstOrDefault(), ct);

        post.LinkedInCopy = result.LinkedInCopy;
        post.XCopy = result.XCopy;
        if (!string.IsNullOrWhiteSpace(result.SuggestedImageUrl) &&
            !post.ImageUrls.Contains(result.SuggestedImageUrl, StringComparer.OrdinalIgnoreCase))
        {
            post.ImageUrls.Add(result.SuggestedImageUrl);
        }
        post.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        _logger.LogInformation("Stored Groq social drafts on post {PostId}", postId);
        return result;
    }

    public async Task<PublishBlogPostResultDto> PublishAsync(
        Guid postId,
        PublishBlogPostRequest request,
        string publicSiteBaseUrl,
        CancellationToken ct)
    {
        var post = await _db.BlogPosts
            .Include(p => p.SocialMetrics)
            .FirstOrDefaultAsync(p => p.Id == postId, ct)
            ?? throw new KeyNotFoundException($"Post {postId} not found.");

        if (!string.IsNullOrWhiteSpace(request.LinkedInCopyOverride))
        {
            post.LinkedInCopy = request.LinkedInCopyOverride;
        }

        if (!string.IsNullOrWhiteSpace(request.XCopyOverride))
        {
            post.XCopy = request.XCopyOverride;
        }

        post.Status = BlogPostStatus.Published;
        post.PublishedAt ??= DateTime.UtcNow;
        post.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        _logger.LogInformation("Published blog post {PostId} slug={Slug}", post.Id, post.Slug);

        var articleUrl = $"{publicSiteBaseUrl.TrimEnd('/')}/blog/{post.Slug}";
        var bufferOk = false;
        var devToOk = false;
        var messages = new List<string>();

        if (request.DispatchToBuffer)
        {
            var li = post.LinkedInCopy ?? $"{post.Title}\n\n{post.Excerpt}";
            var x = post.XCopy ?? post.Title;
            var media = BuildBufferMediaUrls(post);
            if (post.ImageUrls.Count > 0 && media.Count == 0)
            {
                messages.Add("Buffer media skipped (image URLs must be public HTTPS).");
            }

            try
            {
                var dispatch = await _buffer.DispatchAsync(li, x, media, articleUrl, ct);
                bufferOk = dispatch.Attempted && dispatch.Results.Any(r => r.Success);

                foreach (var platformResult in dispatch.Results)
                {
                    await UpsertMetricFromBufferAsync(post, platformResult, ct);
                    if (!platformResult.Success)
                    {
                        messages.Add($"{platformResult.Platform}: {platformResult.Error}");
                    }
                }

                if (!dispatch.Attempted)
                {
                    messages.Add("Buffer skipped (not configured).");
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogError(ex, "Buffer dispatch failed for post {PostId}; local publish kept", postId);
                messages.Add($"Buffer error: {ex.Message}");
            }
        }

        if (request.DispatchToDevTo)
        {
            try
            {
                var result = await _devTo.PublishAsync(post.Title, post.ContentMarkdown, post.Tags, post.ImageUrls.FirstOrDefault(), ct);
                devToOk = result.Success;
                if (result.Success && !string.IsNullOrWhiteSpace(result.Url))
                {
                    post.DevToUrl = result.Url;
                    await EnsureMetricAsync(post, SocialPlatform.DevTo, result.Url, null, ct);
                    await _db.SaveChangesAsync(ct);
                }
                else if (result.Attempted)
                {
                    messages.Add($"DEV.to: {result.Error}");
                }
                else
                {
                    messages.Add("DEV.to skipped (not configured).");
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogError(ex, "DEV.to dispatch failed for post {PostId}; local publish kept", postId);
                messages.Add($"DEV.to error: {ex.Message}");
            }
        }

        var detail = (await _posts.GetByIdAsync(postId, null, ct))!;
        return new PublishBlogPostResultDto(
            detail,
            bufferOk,
            devToOk,
            messages.Count == 0 ? "Published." : string.Join(" | ", messages));
    }

    public async Task SyncMetricsForPublishedPostsAsync(CancellationToken ct)
    {
        var metrics = await _db.BlogSocialMetrics
            .Include(m => m.Post)
            .Where(m => m.Post != null && m.Post.Status == BlogPostStatus.Published)
            .Where(m => m.BufferUpdateId != null)
            .ToListAsync(ct);

        _logger.LogInformation("Social metric poll starting count={Count}", metrics.Count);

        foreach (var metric in metrics)
        {
            ct.ThrowIfCancellationRequested();
            try
            {
                var stats = await _buffer.GetUpdateStatsAsync(metric.BufferUpdateId!, ct);
                if (stats is null)
                {
                    continue;
                }

                metric.ReactionCount = stats.Likes;
                metric.CommentCount = stats.Comments;
                metric.RepostCount = stats.Shares;
                if (!string.IsNullOrWhiteSpace(stats.ServiceUrl))
                {
                    metric.ExternalUrl = stats.ServiceUrl;
                }

                metric.LastSyncedAt = DateTime.UtcNow;

                _logger.LogInformation(
                    "Synced social metrics post={PostId} platform={Platform} likes={Likes} comments={Comments} shares={Shares}",
                    metric.PostId, metric.Platform, stats.Likes, stats.Comments, stats.Shares);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogWarning(
                    ex,
                    "Metric sync failed for post={PostId} platform={Platform}",
                    metric.PostId,
                    metric.Platform);
            }
        }

        await _db.SaveChangesAsync(ct);
        _logger.LogInformation("Social metric poll finished");
    }

    private async Task UpsertMetricFromBufferAsync(BlogPost post, BufferPlatformResult result, CancellationToken ct)
    {
        if (!result.Success)
        {
            return;
        }

        await EnsureMetricAsync(post, result.Platform, result.ShareUrl, result.UpdateId, ct);
        await _db.SaveChangesAsync(ct);
    }

    private async Task EnsureMetricAsync(
        BlogPost post,
        SocialPlatform platform,
        string? externalUrl,
        string? bufferUpdateId,
        CancellationToken ct)
    {
        var metric = post.SocialMetrics.FirstOrDefault(m => m.Platform == platform)
            ?? await _db.BlogSocialMetrics.FirstOrDefaultAsync(m => m.PostId == post.Id && m.Platform == platform, ct);

        if (metric is null)
        {
            metric = new BlogSocialMetric
            {
                Id = Guid.NewGuid(),
                PostId = post.Id,
                Platform = platform
            };
            _db.BlogSocialMetrics.Add(metric);
            post.SocialMetrics.Add(metric);
        }

        if (!string.IsNullOrWhiteSpace(externalUrl))
        {
            metric.ExternalUrl = externalUrl;
        }

        if (!string.IsNullOrWhiteSpace(bufferUpdateId))
        {
            metric.BufferUpdateId = bufferUpdateId;
        }

        metric.LastSyncedAt ??= DateTime.UtcNow;
    }

    private static IReadOnlyList<string> BuildBufferMediaUrls(BlogPost post) =>
        post.ImageUrls
            .Where(IsPublicHttpsUrl)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

    private static bool IsPublicHttpsUrl(string? url) =>
        Uri.TryCreate(url, UriKind.Absolute, out var uri) &&
        uri.Scheme == Uri.UriSchemeHttps;
}
