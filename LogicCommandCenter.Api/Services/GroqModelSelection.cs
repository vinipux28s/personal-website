using System.Net;
using System.Text.Json;
using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Services;

internal static class GroqModelSelection
{
    private static readonly string[] DefaultFallbackModels =
    [
        "openai/gpt-oss-120b",
        "groq/compound-mini",
        "openai/gpt-oss-20b"
    ];

    public static string[] BuildCandidateModels(GroqOptions options)
    {
        return
        [
            .. SelectValidModels([options.Model]),
            .. SelectValidModels(options.FallbackModels),
            .. SelectValidModels(DefaultFallbackModels)
        ];
    }

    public static bool ShouldRetryWithNextModel(HttpStatusCode statusCode, string? errorBody)
    {
        var errorCode = TryReadGroqErrorCode(errorBody);
        return statusCode switch
        {
            HttpStatusCode.NotFound when string.Equals(errorCode, "model_not_found", StringComparison.OrdinalIgnoreCase) => true,
            HttpStatusCode.Forbidden when string.Equals(errorCode, "permissions_error", StringComparison.OrdinalIgnoreCase) => true,
            HttpStatusCode.TooManyRequests => true,
            HttpStatusCode.RequestTimeout => true,
            HttpStatusCode.InternalServerError => true,
            HttpStatusCode.BadGateway => true,
            HttpStatusCode.ServiceUnavailable => true,
            HttpStatusCode.GatewayTimeout => true,
            _ => false
        };
    }

    private static IEnumerable<string> SelectValidModels(IEnumerable<string?> models)
    {
        return models
            .Where(model => !string.IsNullOrWhiteSpace(model))
            .Select(model => model!.Trim())
            .Distinct(StringComparer.Ordinal);
    }

    private static string? TryReadGroqErrorCode(string? errorBody)
    {
        if (string.IsNullOrWhiteSpace(errorBody))
        {
            return null;
        }

        try
        {
            using var document = JsonDocument.Parse(errorBody);
            if (!document.RootElement.TryGetProperty("error", out var error) ||
                !error.TryGetProperty("code", out var code) ||
                code.ValueKind != JsonValueKind.String)
            {
                return null;
            }

            return code.GetString();
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
