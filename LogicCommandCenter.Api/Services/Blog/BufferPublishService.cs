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
    /// Creates Buffer updates for LinkedIn and/or X. Returns per-platform update ids / share urls when present.
    /// Never throws for empty config — returns a skipped result so local publish still succeeds.
    /// </summary>
    Task<BufferDispatchResult> DispatchAsync(
        string linkedInText,
        string xText,
        IReadOnlyList<string> mediaUrls,
        string? articleUrl,
        CancellationToken ct);

    Task<BufferUpdateStats?> GetUpdateStatsAsync(string updateId, CancellationToken ct);
}

public record BufferPlatformResult(SocialPlatform Platform, bool Success, string? UpdateId, string? ShareUrl, string? Error);

public record BufferDispatchResult(bool Attempted, IReadOnlyList<BufferPlatformResult> Results);

public record BufferUpdateStats(int Likes, int Comments, int Shares, string? ServiceUrl);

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
        CancellationToken ct)
    {
        if (!IsConfigured)
        {
            _logger.LogWarning("Buffer dispatch skipped — access token or channel ids not configured");
            return new BufferDispatchResult(false, []);
        }

        var results = new List<BufferPlatformResult>();

        if (!string.IsNullOrWhiteSpace(_options.Buffer.LinkedInChannelId) && !string.IsNullOrWhiteSpace(linkedInText))
        {
            results.Add(await CreateUpdateAsync(
                SocialPlatform.LinkedIn,
                _options.Buffer.LinkedInChannelId,
                AppendUrl(linkedInText, articleUrl),
                mediaUrls,
                ct));
        }

        if (!string.IsNullOrWhiteSpace(_options.Buffer.XChannelId) && !string.IsNullOrWhiteSpace(xText))
        {
            results.Add(await CreateUpdateAsync(
                SocialPlatform.X,
                _options.Buffer.XChannelId,
                AppendUrl(xText, articleUrl),
                mediaUrls,
                ct));
        }

        _logger.LogInformation(
            "Buffer dispatch finished success={SuccessCount}/{Total}",
            results.Count(r => r.Success),
            results.Count);

        return new BufferDispatchResult(true, results);
    }

    public async Task<BufferUpdateStats?> GetUpdateStatsAsync(string updateId, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(_options.Buffer.AccessToken) || string.IsNullOrWhiteSpace(updateId))
        {
            return null;
        }

        const string query = """
            query GetPostMetrics($id: ID!) {
              post(input: { id: $id }) {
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
            !data.TryGetProperty("post", out var post) ||
            !post.TryGetProperty("metrics", out var metrics) ||
            metrics.ValueKind != JsonValueKind.Array)
        {
            return null;
        }

        static int ReadMetric(JsonElement metrics, params string[] names)
        {
            var total = 0;
            foreach (var metric in metrics.EnumerateArray())
            {
                var name = metric.TryGetProperty("name", out var nameProp) ? nameProp.GetString() : null;
                var type = metric.TryGetProperty("type", out var typeProp) ? typeProp.GetString() : null;
                if (!names.Contains(name, StringComparer.OrdinalIgnoreCase) &&
                    !names.Contains(type, StringComparer.OrdinalIgnoreCase))
                {
                    continue;
                }

                if (metric.TryGetProperty("value", out var value) && value.TryGetInt32(out var n))
                {
                    total += n;
                }
            }

            return total;
        }

        return new BufferUpdateStats(
            Likes: ReadMetric(metrics, "likes", "favorites", "reactions"),
            Comments: ReadMetric(metrics, "comments", "replies"),
            Shares: ReadMetric(metrics, "retweets", "shares", "reposts"),
            ServiceUrl: null);
    }

    private async Task<BufferPlatformResult> CreateUpdateAsync(
        SocialPlatform platform,
        string channelId,
        string text,
        IReadOnlyList<string> mediaUrls,
        CancellationToken ct)
    {
        try
        {
            const string mutation = """
                mutation CreatePost($input: CreatePostInput!) {
                  createPost(input: $input) {
                    ... on PostActionSuccess {
                      post {
                        id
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
                ["channelId"] = channelId,
                ["schedulingType"] = "automatic",
                ["mode"] = "addToQueue"
            };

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

            if (assets.Length > 0)
            {
                input["assets"] = assets;
            }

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

            var createPost = doc.RootElement.GetProperty("data").GetProperty("createPost");
            if (createPost.TryGetProperty("message", out var message))
            {
                return new BufferPlatformResult(platform, false, null, null, message.GetString());
            }

            var updateId = createPost.GetProperty("post").GetProperty("id").GetString();

            _logger.LogInformation(
                "Buffer update created platform={Platform} updateId={UpdateId}",
                platform, updateId);

            return new BufferPlatformResult(platform, true, updateId, null, null);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _logger.LogError(ex, "Buffer create threw for platform={Platform}", platform);
            return new BufferPlatformResult(platform, false, null, null, ex.Message);
        }
    }

    private static string AppendUrl(string text, string? articleUrl)
    {
        if (string.IsNullOrWhiteSpace(articleUrl) || text.Contains(articleUrl, StringComparison.OrdinalIgnoreCase))
        {
            return text;
        }

        return $"{text.TrimEnd()}\n\n{articleUrl}";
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
