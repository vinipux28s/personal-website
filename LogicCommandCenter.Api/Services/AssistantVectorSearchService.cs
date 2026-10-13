using System.Net;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using LogicCommandCenter.Api.Models;
using Microsoft.Extensions.Options;

namespace LogicCommandCenter.Api.Services;

public interface IAssistantVectorSearchService
{
    Task<IReadOnlyList<AssistantContextDocument>> SearchAsync(string query, CancellationToken cancellationToken);
}

public sealed class AssistantVectorSearchService : IAssistantVectorSearchService
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly HttpClient _httpClient;
    private readonly AssistantOptions _options;
    private readonly ILogger<AssistantVectorSearchService> _logger;
    private readonly AssistantSourceCatalog _catalog;

    public AssistantVectorSearchService(
        HttpClient httpClient,
        IOptions<AssistantOptions> options,
        ILogger<AssistantVectorSearchService> logger,
        AssistantSourceCatalog catalog)
    {
        _httpClient = httpClient;
        _options = options.Value;
        _logger = logger;
        _catalog = catalog;
    }

    public Task<IReadOnlyList<AssistantContextDocument>> SearchAsync(string query, CancellationToken cancellationToken)
    {
        return _options.VectorProvider.Trim().ToLowerInvariant() switch
        {
            "pinecone" => SearchPineconeAsync(query, cancellationToken),
            "supabase" => SearchSupabaseAsync(query, cancellationToken),
            _ => throw new AssistantException(
                "server_error",
                "Assistant vector search is not configured correctly.",
                StatusCodes.Status500InternalServerError)
        };
    }

    private async Task<IReadOnlyList<AssistantContextDocument>> SearchPineconeAsync(
        string query,
        CancellationToken cancellationToken)
    {
        var pinecone = _options.Pinecone;
        if (string.IsNullOrWhiteSpace(pinecone.ApiKey) || string.IsNullOrWhiteSpace(pinecone.Host))
        {
            throw new AssistantException(
                "server_error",
                "Assistant vector search is missing Pinecone configuration.",
                StatusCodes.Status500InternalServerError);
        }

        var host = pinecone.Host.TrimEnd('/');
        var managed = _options.Knowledge.UseManagedIndex;
        var ns = managed ? _options.Knowledge.ManagedNamespace(pinecone.Namespace) : pinecone.Namespace;
        var path = string.IsNullOrWhiteSpace(ns)
            ? "/records/search"
            : $"/records/namespaces/{Uri.EscapeDataString(ns)}/search";

        using var request = new HttpRequestMessage(HttpMethod.Post, $"{host}{path}");
        request.Headers.Add("Api-Key", pinecone.ApiKey);
        request.Headers.Add("X-Pinecone-API-Version", "2025-04");

        var payload = new
        {
            query = new
            {
                inputs = new { text = query },
                top_k = managed ? Math.Min(50, pinecone.TopK * 3) : pinecone.TopK
            },
            fields = new[]
            {
                pinecone.TextField,
                pinecone.TitleField,
                pinecone.SourceField,
                "source_id",
                "content_hash"
            }
        };

        request.Content = JsonContent(payload);

        using var response = await _httpClient.SendAsync(request, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        if (response.StatusCode == HttpStatusCode.TooManyRequests)
        {
            throw new AssistantException(
                "rate_limited",
                "Vini jr. is getting a lot of requests. Please try again in a minute.",
                StatusCodes.Status429TooManyRequests);
        }

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogWarning("Pinecone search failed with {StatusCode}", response.StatusCode);
            throw new AssistantException(
                "server_error",
                "Assistant retrieval is unavailable right now.",
                StatusCodes.Status502BadGateway);
        }

        using var document = JsonDocument.Parse(body);
        if (!document.RootElement.TryGetProperty("result", out var result) ||
            !result.TryGetProperty("hits", out var hits) ||
            hits.ValueKind != JsonValueKind.Array)
        {
            return [];
        }

        var matches = new List<AssistantContextDocument>();
        foreach (var hit in hits.EnumerateArray())
        {
            var score = TryGetDouble(hit, "_score") ?? TryGetDouble(hit, "score");
            if (score.HasValue && score.Value < pinecone.MinScore)
            {
                continue;
            }

            if (!hit.TryGetProperty("fields", out var fields))
            {
                continue;
            }

            var content = TryGetString(fields, pinecone.TextField);
            if (string.IsNullOrWhiteSpace(content))
            {
                continue;
            }

            matches.Add(new AssistantContextDocument(
                content,
                TryGetString(fields, pinecone.TitleField),
                TryGetString(fields, pinecone.SourceField),
                score,
                TryGetString(fields, "source_id"),
                TryGetString(fields, "content_hash")));
        }

        return managed
            ? (await _catalog.ValidateAsync(matches, cancellationToken)).Take(pinecone.TopK).ToList()
            : matches;
    }

    private async Task<IReadOnlyList<AssistantContextDocument>> SearchSupabaseAsync(
        string query,
        CancellationToken cancellationToken)
    {
        var supabase = _options.Supabase;
        if (string.IsNullOrWhiteSpace(supabase.Url) || string.IsNullOrWhiteSpace(supabase.ServiceRoleKey))
        {
            throw new AssistantException(
                "server_error",
                "Assistant vector search is missing Supabase configuration.",
                StatusCodes.Status500InternalServerError);
        }

        var endpoint = $"{supabase.Url.TrimEnd('/')}/rest/v1/rpc/{supabase.RpcName}";
        using var request = new HttpRequestMessage(HttpMethod.Post, endpoint);
        request.Headers.Add("apikey", supabase.ServiceRoleKey);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", supabase.ServiceRoleKey);
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        request.Content = JsonContent(new
        {
            query_text = query,
            match_count = supabase.TopK,
            min_similarity = supabase.MinSimilarity
        });

        using var response = await _httpClient.SendAsync(request, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        if (response.StatusCode == HttpStatusCode.TooManyRequests)
        {
            throw new AssistantException(
                "rate_limited",
                "Vini jr. is getting a lot of requests. Please try again in a minute.",
                StatusCodes.Status429TooManyRequests);
        }

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogWarning("Supabase vector RPC failed with {StatusCode}: {Body}", response.StatusCode, body);
            throw new AssistantException(
                "server_error",
                "Assistant retrieval is unavailable right now.",
                StatusCodes.Status502BadGateway);
        }

        using var document = JsonDocument.Parse(body);
        if (document.RootElement.ValueKind != JsonValueKind.Array)
        {
            return [];
        }

        var matches = new List<AssistantContextDocument>();
        foreach (var item in document.RootElement.EnumerateArray())
        {
            var content = TryGetString(item, "content") ?? TryGetString(item, "text");
            if (string.IsNullOrWhiteSpace(content))
            {
                continue;
            }

            matches.Add(new AssistantContextDocument(
                content,
                TryGetString(item, "title"),
                TryGetString(item, "source"),
                TryGetDouble(item, "similarity") ?? TryGetDouble(item, "score")));
        }

        return matches;
    }

    private static StringContent JsonContent<T>(T payload)
    {
        return new StringContent(JsonSerializer.Serialize(payload, JsonOptions), Encoding.UTF8, "application/json");
    }

    private static string? TryGetString(JsonElement element, string propertyName)
    {
        if (!element.TryGetProperty(propertyName, out var value) || value.ValueKind == JsonValueKind.Null)
        {
            return null;
        }

        return value.ValueKind == JsonValueKind.String ? value.GetString() : value.ToString();
    }

    private static double? TryGetDouble(JsonElement element, string propertyName)
    {
        if (!element.TryGetProperty(propertyName, out var value))
        {
            return null;
        }

        if (value.ValueKind == JsonValueKind.Number && value.TryGetDouble(out var number))
        {
            return number;
        }

        if (value.ValueKind == JsonValueKind.String && double.TryParse(value.GetString(), out number))
        {
            return number;
        }

        return null;
    }
}
