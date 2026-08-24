using System.Net;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Models.Blog;
using Microsoft.Extensions.Options;

namespace LogicCommandCenter.Api.Services.Blog;

public interface ISocialRepurposeService
{
    /// <summary>
    /// Uses Groq to generate LinkedIn/X hooks and a suggested social card image URL.
    /// Failures are surfaced as InvalidOperationException so local editing remains usable.
    /// </summary>
    Task<SocialRepurposeResultDto> RepurposeAsync(string title, string markdown, string? coverImageUrl, CancellationToken ct);
}

/// <summary>
/// Non-streaming Groq chat completion for social copy generation.
/// Isolated from the assistant streaming path so blog features don't share its failure modes.
/// </summary>
public sealed class GroqSocialRepurposeService : ISocialRepurposeService
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly HttpClient _httpClient;
    private readonly AssistantOptions _assistantOptions;
    private readonly ILogger<GroqSocialRepurposeService> _logger;

    public GroqSocialRepurposeService(
        HttpClient httpClient,
        IOptions<AssistantOptions> assistantOptions,
        ILogger<GroqSocialRepurposeService> logger)
    {
        _httpClient = httpClient;
        _assistantOptions = assistantOptions.Value;
        _logger = logger;
    }

    public async Task<SocialRepurposeResultDto> RepurposeAsync(
        string title,
        string markdown,
        string? coverImageUrl,
        CancellationToken ct)
    {
        var groq = _assistantOptions.Groq;
        if (string.IsNullOrWhiteSpace(groq.ApiKey))
        {
            throw new InvalidOperationException("Groq API key is not configured.");
        }

        var truncated = markdown.Length > 6000 ? markdown[..6000] : markdown;
        var systemPrompt =
            """
            You are a social media editor for a senior .NET/React engineer.
            Return ONLY valid JSON with keys:
            linkedInCopy (string, professional hook + 1-2 takeaways, under 1200 chars),
            xCopy (string, punchy under 260 chars),
            imageKeywords (string, 3-5 lowercase keywords for a tech blog card),
            imageRationale (string, one short sentence).
            No markdown fences.
            """;

        var userPrompt =
            $"""
            Title: {title}

            Article markdown:
            {truncated}
            """;

        _logger.LogInformation("Invoking Groq social repurpose for title length={TitleLen}", title.Length);

        var candidateModels = GroqModelSelection.BuildCandidateModels(groq);
        string body = string.Empty;
        HttpStatusCode? lastStatusCode = null;

        for (var index = 0; index < candidateModels.Length; index++)
        {
            var model = candidateModels[index];
            using var request = CreateRequest(groq, model, systemPrompt, userPrompt);
            using var response = await _httpClient.SendAsync(request, ct);
            body = await response.Content.ReadAsStringAsync(ct);
            lastStatusCode = response.StatusCode;

            if (response.IsSuccessStatusCode)
            {
                if (!string.Equals(model, groq.Model, StringComparison.Ordinal))
                {
                    _logger.LogInformation("Groq social repurpose fell back from model {ConfiguredModel} to {Model}.", groq.Model, model);
                }

                break;
            }

            var shouldRetry = index < candidateModels.Length - 1 &&
                GroqModelSelection.ShouldRetryWithNextModel(response.StatusCode, body);

            if (shouldRetry)
            {
                _logger.LogWarning(
                    "Groq model {Model} rejected social repurpose with {StatusCode}. Trying fallback model.",
                    model,
                    response.StatusCode);
                continue;
            }

            _logger.LogWarning("Groq social repurpose failed {StatusCode}: {Body}", response.StatusCode, body);
            throw new HttpRequestException($"Groq social repurpose failed with {(int)response.StatusCode}.");
        }

        if (string.IsNullOrWhiteSpace(body))
        {
            throw new HttpRequestException(
                $"Groq social repurpose failed before a response body was returned. Last status={(lastStatusCode.HasValue ? (int)lastStatusCode.Value : null)}.");
        }

        using var doc = JsonDocument.Parse(body);
        var content = doc.RootElement
            .GetProperty("choices")[0]
            .GetProperty("message")
            .GetProperty("content")
            .GetString() ?? string.Empty;

        var parsed = ParseJsonPayload(content);
        var keywords = parsed.GetProperty("imageKeywords").GetString() ?? "dotnet react engineering";
        var imageUrl = !string.IsNullOrWhiteSpace(coverImageUrl)
            ? coverImageUrl!
            : BuildFallbackImageUrl(keywords);

        var result = new SocialRepurposeResultDto(
            LinkedInCopy: parsed.GetProperty("linkedInCopy").GetString() ?? string.Empty,
            XCopy: parsed.GetProperty("xCopy").GetString() ?? string.Empty,
            SuggestedSocialImageUrl: imageUrl,
            ImageRationale: parsed.TryGetProperty("imageRationale", out var rationale)
                ? rationale.GetString() ?? "Using cover art for social cards."
                : "Using cover art for social cards.");

        _logger.LogInformation(
            "Groq social repurpose succeeded linkedInChars={Li} xChars={X}",
            result.LinkedInCopy.Length,
            result.XCopy.Length);

        return result;
    }

    private HttpRequestMessage CreateRequest(GroqOptions groq, string model, string systemPrompt, string userPrompt)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, $"{groq.BaseUrl.TrimEnd('/')}/chat/completions");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", groq.ApiKey);
        request.Content = new StringContent(JsonSerializer.Serialize(new
        {
            model,
            temperature = 0.5,
            max_tokens = 900,
            stream = false,
            messages = new[]
            {
                new { role = "system", content = systemPrompt },
                new { role = "user", content = userPrompt }
            }
        }, JsonOptions), Encoding.UTF8, "application/json");

        return request;
    }

    private static JsonElement ParseJsonPayload(string content)
    {
        var trimmed = content.Trim();
        var fence = Regex.Match(trimmed, @"```(?:json)?\s*([\s\S]*?)```", RegexOptions.IgnoreCase);
        if (fence.Success)
        {
            trimmed = fence.Groups[1].Value.Trim();
        }

        using var doc = JsonDocument.Parse(trimmed);
        return doc.RootElement.Clone();
    }

    /// <summary>
    /// ponytail: deterministic Unsplash source URL from keywords — swap for generated assets later.
    /// </summary>
    private static string BuildFallbackImageUrl(string keywords)
    {
        var query = Uri.EscapeDataString(keywords.Replace(',', ' '));
        return $"https://source.unsplash.com/1200x630/?{query}";
    }
}
