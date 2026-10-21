using LogicCommandCenter.Api.Authorization;
using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace LogicCommandCenter.Api.Controllers;

[ApiController, Route("api/assistant/knowledge"), Authorize, AdminOnly]
public sealed class AssistantKnowledgeController(
    LogicCommandCenterContext db, AssistantSourceCatalog catalog, IOptions<AssistantOptions> options) : ControllerBase
{
    [HttpGet("status")]
    public async Task<IActionResult> Status(CancellationToken ct)
    {
        var ns = options.Value.Knowledge.ManagedNamespace(options.Value.Pinecone.Namespace);
        var states = await db.AssistantKnowledgeStates.AsNoTracking().Where(s => s.Namespace == ns).ToListAsync(ct);
        IReadOnlyDictionary<string, AssistantKnowledgeSource> sources;
        try { sources = await catalog.ReadAsync(ct); }
        catch (InvalidDataException) { return Problem("Knowledge files are missing or invalid; synchronization is paused."); }
        var pending = sources.Keys.Union(states.Select(s => s.SourceId)).Select(id =>
        {
            sources.TryGetValue(id, out var source);
            var state = states.FirstOrDefault(s => s.SourceId == id);
            var expectedIds = source?.Chunks().Select(c => c.Id).Order().ToArray() ?? [];
            var isPending = state is null || state.SyncedHash != source?.ContentHash ||
                !state.RecordIds.Order().SequenceEqual(expectedIds);
            return new { sourceId = id, title = source?.Title, pending = isPending,
                lastSyncedAt = state?.LastSyncedAt, lastError = state?.LastError, nextAttemptAt = state?.NextAttemptAt };
        }).ToArray();
        return Ok(new { enabled = options.Value.Enabled && options.Value.Knowledge.Enabled &&
                options.Value.VectorProvider.Equals("Pinecone", StringComparison.OrdinalIgnoreCase),
            providerConfigured = !string.IsNullOrWhiteSpace(options.Value.Pinecone.Host) && !string.IsNullOrWhiteSpace(options.Value.Pinecone.ApiKey),
            deploymentId = options.Value.Knowledge.DeploymentId,
            useManagedIndex = options.Value.Knowledge.UseManagedIndex,
            @namespace = ns, pendingCount = pending.Count(s => s.pending),
            publishedPostCount = sources.Values.Count(s => s.BlogPostId.HasValue),
            failureCount = pending.Count(s => s.lastError is not null),
            lastSuccessfulSync = states.Select(s => s.LastSyncedAt).DefaultIfEmpty().Max(), sources = pending });
    }
}
