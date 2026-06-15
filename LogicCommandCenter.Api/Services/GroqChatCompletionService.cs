using System.Net;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using LogicCommandCenter.Api.Models;
using Microsoft.Extensions.Options;

namespace LogicCommandCenter.Api.Services;

public interface IChatCompletionService
{
    IAsyncEnumerable<string> StreamCompletionAsync(
        IReadOnlyList<AssistantChatMessage> messages,
        CancellationToken cancellationToken);
}

public sealed class GroqChatCompletionService : IChatCompletionService
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly HttpClient _httpClient;
    private readonly AssistantOptions _options;
    private readonly ILogger<GroqChatCompletionService> _logger;

    public GroqChatCompletionService(
        HttpClient httpClient,
        IOptions<AssistantOptions> options,
        ILogger<GroqChatCompletionService> logger)
    {
        _httpClient = httpClient;
        _options = options.Value;
        _logger = logger;
    }

    public async IAsyncEnumerable<string> StreamCompletionAsync(
        IReadOnlyList<AssistantChatMessage> messages,
        [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken cancellationToken)
    {
        var groq = _options.Groq;
        if (string.IsNullOrWhiteSpace(groq.ApiKey))
        {
            throw new AssistantException(
                "server_error",
                "Assistant generation is missing Groq configuration.",
                StatusCodes.Status500InternalServerError);
        }

        using var request = new HttpRequestMessage(HttpMethod.Post, $"{groq.BaseUrl.TrimEnd('/')}/chat/completions");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", groq.ApiKey);
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("text/event-stream"));

        request.Content = JsonContent(new
        {
            model = groq.Model,
            messages = messages.Select(message => new
            {
                role = message.Role,
                content = message.Content
            }),
            temperature = groq.Temperature,
            max_tokens = groq.MaxTokens,
            stream = true
        });

        using var response = await _httpClient.SendAsync(
            request,
            HttpCompletionOption.ResponseHeadersRead,
            cancellationToken);

        if (response.StatusCode == HttpStatusCode.TooManyRequests)
        {
            throw new AssistantException(
                "rate_limited",
                "Vini jr. is getting a lot of requests. Please try again in a minute.",
                StatusCodes.Status429TooManyRequests);
        }

        if (!response.IsSuccessStatusCode)
        {
            var errorBody = await response.Content.ReadAsStringAsync(cancellationToken);
            _logger.LogWarning("Groq completion failed with {StatusCode}: {Body}", response.StatusCode, errorBody);
            throw new AssistantException(
                "server_error",
                "Assistant generation is unavailable right now.",
                StatusCodes.Status502BadGateway);
        }

        await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
        using var reader = new StreamReader(stream);

        while (true)
        {
            cancellationToken.ThrowIfCancellationRequested();

            var line = await reader.ReadLineAsync(cancellationToken);
            if (line is null)
            {
                yield break;
            }

            if (string.IsNullOrWhiteSpace(line) || !line.StartsWith("data:", StringComparison.OrdinalIgnoreCase))
            {
                continue;
            }

            var data = line["data:".Length..].Trim();
            if (data == "[DONE]")
            {
                yield break;
            }

            var token = TryReadToken(data);
            if (!string.IsNullOrEmpty(token))
            {
                yield return token;
            }
        }
    }

    private static StringContent JsonContent<T>(T payload)
    {
        return new StringContent(JsonSerializer.Serialize(payload, JsonOptions), Encoding.UTF8, "application/json");
    }

    private static string? TryReadToken(string data)
    {
        try
        {
            using var document = JsonDocument.Parse(data);
            if (!document.RootElement.TryGetProperty("choices", out var choices) ||
                choices.ValueKind != JsonValueKind.Array ||
                choices.GetArrayLength() == 0)
            {
                return null;
            }

            var choice = choices[0];
            if (!choice.TryGetProperty("delta", out var delta) ||
                !delta.TryGetProperty("content", out var content) ||
                content.ValueKind != JsonValueKind.String)
            {
                return null;
            }

            return content.GetString();
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
