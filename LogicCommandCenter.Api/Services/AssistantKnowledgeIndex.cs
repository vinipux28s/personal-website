using System.Text;
using System.Text.Json;
using LogicCommandCenter.Api.Models;
using Microsoft.Extensions.Options;

namespace LogicCommandCenter.Api.Services;

public interface IAssistantKnowledgeIndex
{
    Task UpsertAsync(string ns, AssistantKnowledgeSource source, CancellationToken ct);
    Task DeleteAsync(string ns, IReadOnlyList<string> ids, CancellationToken ct);
}

public sealed class AssistantKnowledgeIndex(HttpClient client, IOptions<AssistantOptions> options) : IAssistantKnowledgeIndex
{
    public async Task UpsertAsync(string ns, AssistantKnowledgeSource source, CancellationToken ct)
    {
        var config = options.Value.Pinecone;
        foreach (var batch in source.Chunks().Chunk(96))
        {
            var lines = batch.Select(chunk => JsonSerializer.Serialize(new Dictionary<string, object>
            {
                ["_id"] = chunk.Id, [config.TextField] = chunk.Text, [config.TitleField] = source.Title,
                [config.SourceField] = source.SourceId, ["source_id"] = source.SourceId, ["content_hash"] = source.ContentHash
            }));
            await SendAsync($"/records/namespaces/{Uri.EscapeDataString(ns)}/upsert",
                new StringContent(string.Join('\n', lines), Encoding.UTF8, "application/x-ndjson"), ct);
        }
    }

    public async Task DeleteAsync(string ns, IReadOnlyList<string> ids, CancellationToken ct)
    {
        foreach (var batch in ids.Chunk(1000))
            await SendAsync("/vectors/delete", new StringContent(JsonSerializer.Serialize(new { @namespace = ns, ids = batch }),
                Encoding.UTF8, "application/json"), ct);
    }

    private async Task SendAsync(string path, HttpContent content, CancellationToken ct)
    {
        var config = options.Value.Pinecone;
        if (string.IsNullOrWhiteSpace(config.Host) || string.IsNullOrWhiteSpace(config.ApiKey))
            throw new InvalidOperationException("Assistant Pinecone configuration is incomplete.");
        using var request = new HttpRequestMessage(HttpMethod.Post, config.Host.TrimEnd('/') + path) { Content = content };
        request.Headers.Add("Api-Key", config.ApiKey);
        request.Headers.Add("X-Pinecone-API-Version", "2025-04");
        using var response = await client.SendAsync(request, ct);
        // Provider response bodies can contain indexed content; never persist them in status or logs.
        if (!response.IsSuccessStatusCode)
            throw new HttpRequestException($"Pinecone indexing returned HTTP {(int)response.StatusCode}.", null, response.StatusCode);
    }
}
