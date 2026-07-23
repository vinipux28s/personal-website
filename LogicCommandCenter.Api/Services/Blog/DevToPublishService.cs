using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using LogicCommandCenter.Api.Models.Blog;
using Microsoft.Extensions.Options;

namespace LogicCommandCenter.Api.Services.Blog;

public interface IDevToPublishService
{
    bool IsConfigured { get; }
    Task<DevToPublishResult> PublishAsync(string title, string markdown, IReadOnlyList<string> tags, string? coverImageUrl, CancellationToken ct);
}

public record DevToPublishResult(bool Attempted, bool Success, string? Url, string? Error);

public sealed class DevToPublishService : IDevToPublishService
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly HttpClient _httpClient;
    private readonly BlogOptions _options;
    private readonly ILogger<DevToPublishService> _logger;

    public DevToPublishService(
        HttpClient httpClient,
        IOptions<BlogOptions> options,
        ILogger<DevToPublishService> logger)
    {
        _httpClient = httpClient;
        _options = options.Value;
        _logger = logger;
    }

    public bool IsConfigured => !string.IsNullOrWhiteSpace(_options.DevTo.ApiKey);

    public async Task<DevToPublishResult> PublishAsync(
        string title,
        string markdown,
        IReadOnlyList<string> tags,
        string? coverImageUrl,
        CancellationToken ct)
    {
        if (!IsConfigured)
        {
            _logger.LogWarning("DEV.to publish skipped — API key not configured");
            return new DevToPublishResult(false, false, null, "DEV.to API key not configured");
        }

        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, $"{_options.DevTo.BaseUrl.TrimEnd('/')}/articles");
            request.Headers.Add("api-key", _options.DevTo.ApiKey);
            request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));

            var payload = new
            {
                article = new
                {
                    title,
                    published = true,
                    body_markdown = markdown,
                    tags = tags.Take(4).ToArray(),
                    main_image = coverImageUrl
                }
            };

            request.Content = new StringContent(JsonSerializer.Serialize(payload, JsonOptions), Encoding.UTF8, "application/json");

            using var response = await _httpClient.SendAsync(request, ct);
            var body = await response.Content.ReadAsStringAsync(ct);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("DEV.to publish failed status={StatusCode} body={Body}", response.StatusCode, body);
                return new DevToPublishResult(true, false, null, body);
            }

            using var doc = JsonDocument.Parse(body);
            var url = doc.RootElement.TryGetProperty("url", out var urlProp) ? urlProp.GetString() : null;

            _logger.LogInformation("DEV.to article published url={Url}", url);
            return new DevToPublishResult(true, true, url, null);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _logger.LogError(ex, "DEV.to publish threw");
            return new DevToPublishResult(true, false, null, ex.Message);
        }
    }
}
