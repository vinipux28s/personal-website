using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using LogicCommandCenter.Api.Models.Blog;
using Microsoft.Extensions.Options;

namespace LogicCommandCenter.Api.Services.Blog;

public interface IBufferPublishService
{
    bool IsConfigured { get; }

    /// <summary>
    /// Creates or updates Buffer posts for LinkedIn and/or X, publishing now or queueing as requested.
    /// Never throws for empty config — returns a skipped result so local publish still succeeds.
    /// </summary>
    Task<BufferDispatchResult> DispatchAsync(
        string linkedInText,
        string xText,
        IReadOnlyList<string> mediaUrls,
        string? articleUrl,
        bool publishNow,
        IReadOnlyDictionary<SocialPlatform, string> existingPostIds,
        CancellationToken ct);

    Task<BufferUpdateStats?> GetUpdateStatsAsync(string updateId, CancellationToken ct);
}

public record BufferPlatformResult(SocialPlatform Platform, bool Success, string? UpdateId, string? ShareUrl, string? Error);

public record BufferDispatchResult(bool Attempted, IReadOnlyList<BufferPlatformResult> Results);

public record BufferUpdateStats(int? Likes, int? Comments, int? Shares, string? ServiceUrl, DateTime? MetricsUpdatedAt);

public sealed class BufferPublishService : IBufferPublishService
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly HttpClient _httpClient;
    private readonly BlogOptions _options;
    private readonly ILogger<BufferPublishService> _logger;

    public BufferPublishService(
        HttpClient httpClient,
        IOptions<BlogOptions> options,
        ILogger<BufferPublishService> logger)
    {
        _httpClient = httpClient;
        _options = options.Value;
        _logger = logger;
    }

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(_options.Buffer.AccessToken) &&
        (!string.IsNullOrWhiteSpace(_options.Buffer.LinkedInChannelId) ||
         !string.IsNullOrWhiteSpace(_options.Buffer.XChannelId));

    public async Task<BufferDispatchResult> DispatchAsync(
        string linkedInText,
        string xText,
        IReadOnlyList<string> mediaUrls,
        string? articleUrl,
        bool publishNow,
        IReadOnlyDictionary<SocialPlatform, string> existingPostIds,
        CancellationToken ct)
    {
        if (!IsConfigured)
        {
            _logger.LogWarning("Buffer dispatch skipped — access token or channel ids not configured");
            return new BufferDispatchResult(false, []);
        }

        var tasks = new List<Task<BufferPlatformResult>>(2);

        if (!string.IsNullOrWhiteSpace(_options.Buffer.LinkedInChannelId) && !string.IsNullOrWhiteSpace(linkedInText))
        {
            tasks.Add(CreateUpdateAsync(
                SocialPlatform.LinkedIn,
                _options.Buffer.LinkedInChannelId,
                BlogSocialText.WithArticleUrl(linkedInText, articleUrl),
                mediaUrls,
                publishNow,
                existingPostIds.GetValueOrDefault(SocialPlatform.LinkedIn),
                ct));
        }

        if (!string.IsNullOrWhiteSpace(_options.Buffer.XChannelId) && !string.IsNullOrWhiteSpace(xText))
        {
            tasks.Add(CreateUpdateAsync(
                SocialPlatform.X,
                _options.Buffer.XChannelId,
                BlogSocialText.WithArticleUrl(xText, articleUrl),
                mediaUrls,
                publishNow,
                existingPostIds.GetValueOrDefault(SocialPlatform.X),
                ct));
        }

        var results = await Task.WhenAll(tasks);

        _logger.LogInformation(
            "Buffer dispatch finished success={SuccessCount}/{Total}",
            results.Count(r => r.Success),
            results.Length);

        return new BufferDispatchResult(true, results);
    }

    public async Task<BufferUpdateStats?> GetUpdateStatsAsync(string updateId, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(_options.Buffer.AccessToken) || string.IsNullOrWhiteSpace(updateId))
        {
            return null;
        }

        const string query = """
            query GetPostMetrics($id: PostId!) {
              post(input: { id: $id }) {
                externalLink
                metricsUpdatedAt
                metrics {
                  type
                  name
                  value
                }
              }
            }
            """;

        using var response = await SendGraphQlAsync(query, new { id = updateId }, ct);
        var body = await response.Content.ReadAsStringAsync(ct);

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogWarning(
                "Buffer update stats failed for {UpdateId} status={StatusCode}",
                updateId,
                response.StatusCode);
            return null;
        }

        using var doc = JsonDocument.Parse(body);
        if (HasGraphQlErrors(doc.RootElement))
        {
            _logger.LogWarning("Buffer update stats failed for {UpdateId} body={Body}", updateId, body);
            return null;
        }

        if (!doc.RootElement.TryGetProperty("data", out var data) ||
            !data.TryGetProperty("post", out var post) || post.ValueKind != JsonValueKind.Object)
        {
            return null;
        }

        post.TryGetProperty("metrics", out var metrics);
        static int? ReadMetric(JsonElement metrics, params string[] names)
        {
            if (metrics.ValueKind != JsonValueKind.Array) return null;
            // Prefer Buffer's normalized type; aliases must not double-count the same reactions.
            foreach (var expected in names)
            {
              foreach (var metric in metrics.EnumerateArray())
              {
                var name = metric.TryGetProperty("name", out var nameProp) ? nameProp.GetString() : null;
                var type = metric.TryGetProperty("type", out var typeProp) ? typeProp.GetString() : null;
                if (!string.Equals(expected, type, StringComparison.OrdinalIgnoreCase) &&
                    !string.Equals(expected, name, StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                if (metric.TryGetProperty("value", out var value) && value.ValueKind == JsonValueKind.Number && value.TryGetDouble(out var n) && double.IsFinite(n))
                {
                    return (int)Math.Clamp(Math.Round(n), 0, int.MaxValue);
                }
              }
            }
            return null;
        }

        return new BufferUpdateStats(
            Likes: ReadMetric(metrics, "reactions", "likes", "favorites"),
            Comments: ReadMetric(metrics, "comments", "replies"),
            Shares: ReadMetric(metrics, "reposts", "shares", "retweets"),
            ServiceUrl: post.TryGetProperty("externalLink", out var link) ? link.GetString() : null,
            MetricsUpdatedAt: post.TryGetProperty("metricsUpdatedAt", out var updated) && updated.ValueKind == JsonValueKind.String && updated.TryGetDateTimeOffset(out var timestamp) ? timestamp.UtcDateTime : null);
    }

    private async Task<BufferPlatformResult> CreateUpdateAsync(
        SocialPlatform platform,
        string channelId,
        string text,
        IReadOnlyList<string> mediaUrls,
        bool publishNow,
        string? existingPostId,
        CancellationToken ct)
    {
        try
        {
            var textLimit = platform == SocialPlatform.X ? 280 : 3000;
            if (text.Length > textLimit)
                return new BufferPlatformResult(platform, false, null, null, $"{platform} post is {text.Length}/{textLimit} characters including the article link. Shorten the social copy before sharing.");
            var imageLimit = platform == SocialPlatform.X ? 4 : 20;
            if (mediaUrls.Count > imageLimit)
                return new BufferPlatformResult(platform, false, null, null, $"{platform} supports up to {imageLimit} images per post. Select fewer images before sharing.");
            var editing = !string.IsNullOrWhiteSpace(existingPostId);
            var mutation = $$"""
                mutation PublishPost($input: {{(editing ? "EditPostInput" : "CreatePostInput")}}!) {
                  result: {{(editing ? "editPost" : "createPost")}}(input: $input) {
                    ... on PostActionSuccess {
                      post {
                        id
                        externalLink
                      }
                    }
                    ... on MutationError {
                      message
                    }
                  }
                }
                """;

            var input = new Dictionary<string, object>
            {
                ["text"] = text,
                ["schedulingType"] = "automatic",
                ["mode"] = publishNow ? "shareNow" : "addToQueue",
                ["saveToDraft"] = false
            };

            if (editing) input["id"] = existingPostId!;
            else input["channelId"] = channelId;

            var assets = mediaUrls
                .Where(url => !string.IsNullOrWhiteSpace(url))
                .Select(url => new
                {
                    image = new
                    {
                        url
                    }
                })
                .ToArray();

            input["assets"] = assets;

            using var response = await SendGraphQlAsync(mutation, new { input }, ct);
            var body = await response.Content.ReadAsStringAsync(ct);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning(
                    "Buffer create failed platform={Platform} status={StatusCode} body={Body}",
                    platform, response.StatusCode, body);
                return new BufferPlatformResult(platform, false, null, null, body);
            }

            using var doc = JsonDocument.Parse(body);
            if (HasGraphQlErrors(doc.RootElement))
            {
                _logger.LogWarning("Buffer create failed platform={Platform} body={Body}", platform, body);
                return new BufferPlatformResult(platform, false, null, null, body);
            }

            var createPost = doc.RootElement.GetProperty("data").GetProperty("result");
            if (createPost.TryGetProperty("message", out var message))
            {
                return new BufferPlatformResult(platform, false, null, null, message.GetString());
            }

            var updateId = createPost.GetProperty("post").GetProperty("id").GetString();

            _logger.LogInformation(
                "Buffer update created platform={Platform} updateId={UpdateId}",
                platform, updateId);

            var shareUrl = createPost.GetProperty("post").TryGetProperty("externalLink", out var link) ? link.GetString() : null;
            return new BufferPlatformResult(platform, true, updateId, shareUrl, null);
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            throw;
        }
        catch (OperationCanceledException ex)
        {
            _logger.LogWarning(ex, "Buffer create timed out for platform={Platform}", platform);
            return new BufferPlatformResult(platform, false, null, null, "Buffer request timed out. Check Buffer before retrying to avoid duplicate posts.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Buffer create threw for platform={Platform}", platform);
            return new BufferPlatformResult(platform, false, null, null, ex.Message);
        }
    }

    private async Task<HttpResponseMessage> SendGraphQlAsync(string query, object variables, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, _options.Buffer.BaseUrl.TrimEnd('/'))
        {
            Content = new StringContent(
                JsonSerializer.Serialize(new { query, variables }, JsonOptions),
                Encoding.UTF8,
                "application/json")
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _options.Buffer.AccessToken);

        return await _httpClient.SendAsync(request, ct);
    }

    private static bool HasGraphQlErrors(JsonElement root) =>
        root.TryGetProperty("errors", out var errors) &&
        errors.ValueKind == JsonValueKind.Array &&
        errors.GetArrayLength() > 0;
}
