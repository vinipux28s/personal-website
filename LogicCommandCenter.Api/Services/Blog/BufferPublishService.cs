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
        string? mediaUrl,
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
        (!string.IsNullOrWhiteSpace(_options.Buffer.LinkedInProfileId) ||
         !string.IsNullOrWhiteSpace(_options.Buffer.XProfileId));

    public async Task<BufferDispatchResult> DispatchAsync(
        string linkedInText,
        string xText,
        string? mediaUrl,
        string? articleUrl,
        CancellationToken ct)
    {
        if (!IsConfigured)
        {
            _logger.LogWarning("Buffer dispatch skipped — access token or profile ids not configured");
            return new BufferDispatchResult(false, []);
        }

        var results = new List<BufferPlatformResult>();

        if (!string.IsNullOrWhiteSpace(_options.Buffer.LinkedInProfileId) && !string.IsNullOrWhiteSpace(linkedInText))
        {
            results.Add(await CreateUpdateAsync(
                SocialPlatform.LinkedIn,
                _options.Buffer.LinkedInProfileId,
                AppendUrl(linkedInText, articleUrl),
                mediaUrl,
                ct));
        }

        if (!string.IsNullOrWhiteSpace(_options.Buffer.XProfileId) && !string.IsNullOrWhiteSpace(xText))
        {
            results.Add(await CreateUpdateAsync(
                SocialPlatform.X,
                _options.Buffer.XProfileId,
                AppendUrl(xText, articleUrl),
                mediaUrl,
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

        var url = $"{_options.Buffer.BaseUrl.TrimEnd('/')}/updates/{updateId}.json?access_token={Uri.EscapeDataString(_options.Buffer.AccessToken)}";
        using var response = await _httpClient.GetAsync(url, ct);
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
        var root = doc.RootElement;
        var stats = root.TryGetProperty("statistics", out var statistics) ? statistics : default;

        int ReadStat(string name) =>
            stats.ValueKind == JsonValueKind.Object && stats.TryGetProperty(name, out var v) && v.TryGetInt32(out var n)
                ? n
                : 0;

        var serviceUrl = root.TryGetProperty("service_link", out var link) ? link.GetString()
            : root.TryGetProperty("service_url", out var urlProp) ? urlProp.GetString()
            : null;

        return new BufferUpdateStats(
            Likes: ReadStat("likes") + ReadStat("favorites") + ReadStat("reactions"),
            Comments: ReadStat("comments") + ReadStat("replies"),
            Shares: ReadStat("retweets") + ReadStat("shares") + ReadStat("reposts"),
            ServiceUrl: serviceUrl);
    }

    private async Task<BufferPlatformResult> CreateUpdateAsync(
        SocialPlatform platform,
        string profileId,
        string text,
        string? mediaUrl,
        CancellationToken ct)
    {
        try
        {
            var endpoint = $"{_options.Buffer.BaseUrl.TrimEnd('/')}/updates/create.json";
            using var content = new MultipartFormDataContent
            {
                { new StringContent(_options.Buffer.AccessToken), "access_token" },
                { new StringContent(profileId), "profile_ids[]" },
                { new StringContent(text), "text" },
                { new StringContent("true"), "now" }
            };

            if (!string.IsNullOrWhiteSpace(mediaUrl))
            {
                content.Add(new StringContent(mediaUrl), "media[photo]");
                content.Add(new StringContent(mediaUrl), "media[thumbnail]");
            }

            using var response = await _httpClient.PostAsync(endpoint, content, ct);
            var body = await response.Content.ReadAsStringAsync(ct);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning(
                    "Buffer create failed platform={Platform} status={StatusCode} body={Body}",
                    platform, response.StatusCode, body);
                return new BufferPlatformResult(platform, false, null, null, body);
            }

            using var doc = JsonDocument.Parse(body);
            string? updateId = null;
            string? shareUrl = null;

            if (doc.RootElement.TryGetProperty("updates", out var updates) &&
                updates.ValueKind == JsonValueKind.Array &&
                updates.GetArrayLength() > 0)
            {
                var first = updates[0];
                updateId = first.TryGetProperty("id", out var id) ? id.GetString() : null;
                shareUrl = first.TryGetProperty("service_link", out var link) ? link.GetString() : null;
            }

            _logger.LogInformation(
                "Buffer update created platform={Platform} updateId={UpdateId}",
                platform, updateId);

            return new BufferPlatformResult(platform, true, updateId, shareUrl, null);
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
}
