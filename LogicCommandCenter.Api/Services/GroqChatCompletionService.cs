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

        var hasImages = messages.Any(message => message.Images is { Count: > 0 });
        var candidateModels = hasImages
            ? GroqModelSelection.BuildCandidateModels(groq).Take(1).ToArray()
            : GroqModelSelection.BuildCandidateModels(groq);
        HttpStatusCode? lastStatusCode = null;
        string? lastErrorBody = null;

        for (var index = 0; index < candidateModels.Length; index++)
        {
            var model = candidateModels[index];
            using var request = CreateRequest(groq, model, messages);

            var attempt = await _httpClient.SendAsync(
                request,
                HttpCompletionOption.ResponseHeadersRead,
                cancellationToken);

            if (!attempt.IsSuccessStatusCode)
            {
                var errorBody = await attempt.Content.ReadAsStringAsync(cancellationToken);
                lastStatusCode = attempt.StatusCode;
                lastErrorBody = errorBody;
                var shouldRetry = index < candidateModels.Length - 1 &&
                    GroqModelSelection.ShouldRetryWithNextModel(attempt.StatusCode, errorBody);

                if (shouldRetry)
                {
                    _logger.LogWarning(
                        "Groq model {Model} rejected completion with {StatusCode}. Trying fallback model.",
                        model,
                        attempt.StatusCode);
                    attempt.Dispose();
                    continue;
                }

                _logger.LogWarning("Groq completion failed with {StatusCode}: {Body}", attempt.StatusCode, errorBody);
                attempt.Dispose();
                throw CreateAssistantException(attempt.StatusCode);
            }

            if (!string.Equals(model, groq.Model, StringComparison.Ordinal))
            {
                _logger.LogInformation("Groq completion fell back from model {ConfiguredModel} to {Model}.", groq.Model, model);
            }

            await using var stream = await attempt.Content.ReadAsStreamAsync(cancellationToken);
            using var reader = new StreamReader(stream);
            var yieldedTokenFromAttempt = false;

            while (true)
            {
                cancellationToken.ThrowIfCancellationRequested();

                var line = await reader.ReadLineAsync(cancellationToken);
                if (line is null)
                {
                    break;
                }

                if (string.IsNullOrWhiteSpace(line) || !line.StartsWith("data:", StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                var data = line["data:".Length..].Trim();
                if (data == "[DONE]")
                {
                    break;
                }

                var token = TryReadToken(data);
                if (!string.IsNullOrEmpty(token))
                {
                    yieldedTokenFromAttempt = true;
                    yield return token;
                }
            }

            if (yieldedTokenFromAttempt)
            {
                yield break;
            }

            lastStatusCode = HttpStatusCode.OK;
            lastErrorBody = "Groq returned a successful stream without any content tokens.";
            _logger.LogWarning("Groq model {Model} completed without content tokens. Trying fallback model.", model);
            attempt.Dispose();
        }

        _logger.LogWarning("Groq completion exhausted all fallback models. Last status: {StatusCode}; body: {Body}", lastStatusCode, lastErrorBody);
        throw CreateAssistantException(lastStatusCode);
    }

    private HttpRequestMessage CreateRequest(
        GroqOptions groq,
        string model,
        IReadOnlyList<AssistantChatMessage> messages)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, $"{groq.BaseUrl.TrimEnd('/')}/chat/completions");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", groq.ApiKey);
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("text/event-stream"));

        request.Content = JsonContent(new
        {
            model,
            messages = messages.Select(message => new
            {
                role = message.Role,
                content = BuildMessageContent(message)
            }),
            temperature = groq.Temperature,
            max_tokens = groq.MaxTokens,
            stream = true
        });

        return request;
    }

    private static object BuildMessageContent(AssistantChatMessage message)
    {
        if (message.Images is not { Count: > 0 })
        {
            return message.Content;
        }

        var content = new List<object>
        {
            new { type = "text", text = message.Content }
        };
        content.AddRange(message.Images.Select(image => (object)new
        {
            type = "image_url",
            image_url = new { url = $"data:{image.MediaType};base64,{image.Base64Data}" }
        }));
        return content;
    }

    private static AssistantException CreateAssistantException(HttpStatusCode? statusCode)
    {
        if (statusCode == HttpStatusCode.TooManyRequests)
        {
            return new AssistantException(
                "rate_limited",
                "Vini jr. is getting a lot of requests. Please try again in a minute.",
                StatusCodes.Status429TooManyRequests);
        }

        return new AssistantException(
            "server_error",
            "Assistant generation is unavailable right now.",
            StatusCodes.Status502BadGateway);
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
