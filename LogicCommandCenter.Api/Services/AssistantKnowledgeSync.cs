using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace LogicCommandCenter.Api.Services;

public sealed class AssistantKnowledgeSync(
    LogicCommandCenterContext db, AssistantSourceCatalog catalog, IAssistantKnowledgeIndex index,
    IOptions<AssistantOptions> options, ILogger<AssistantKnowledgeSync> logger)
{
    public async Task ReconcileAsync(CancellationToken ct)
    {
        var ns = options.Value.Knowledge.ManagedNamespace(options.Value.Pinecone.Namespace);
        // Hold a database advisory lock across reconciliation: multiple API instances must not clean each other's writes.
        await db.Database.OpenConnectionAsync(ct);
        var connection = db.Database.GetDbConnection();
        await using var acquire = connection.CreateCommand();
        acquire.CommandText = "SELECT pg_try_advisory_lock(hashtextextended(@namespace, 0))";
        var parameter = acquire.CreateParameter(); parameter.ParameterName = "namespace"; parameter.Value = "assistant:" + ns;
        acquire.Parameters.Add(parameter);
        var acquired = (bool)(await acquire.ExecuteScalarAsync(ct))!;
        if (!acquired) { await db.Database.CloseConnectionAsync(); return; }
        try
        {
            var sources = await catalog.ReadAsync(ct);
            var states = await db.AssistantKnowledgeStates.Where(s => s.Namespace == ns).ToListAsync(ct);
            foreach (var source in sources.Values)
            {
                if (states.Any(s => s.SourceId == source.SourceId)) continue;
                var state = new AssistantKnowledgeState { Namespace = ns, SourceId = source.SourceId };
                db.AssistantKnowledgeStates.Add(state); states.Add(state);
            }
            foreach (var state in states)
            {
                ct.ThrowIfCancellationRequested();
                sources.TryGetValue(state.SourceId, out var source);
                var desired = source?.ContentHash;
                if (state.DesiredHash != desired)
                {
                    state.DesiredHash = desired; state.FailureCount = 0; state.NextAttemptAt = null; state.LastError = null;
                }
                var desiredIds = source?.Chunks().Select(c => c.Id).ToArray() ?? [];
                if (state.SyncedHash == desired && state.RecordIds.Order().SequenceEqual(desiredIds.Order())) continue;
                if (state.NextAttemptAt > DateTime.UtcNow) continue;
                // Journal every possible remote record BEFORE the first write, including partial batches.
                state.RecordIds = state.RecordIds.Union(desiredIds).ToArray();
                await db.SaveChangesAsync(ct);
                try
                {
                    if (source is not null) await index.UpsertAsync(ns, source, ct);
                    await index.DeleteAsync(ns, state.RecordIds.Except(desiredIds).ToArray(), ct);
                    state.RecordIds = desiredIds; state.SyncedHash = desired;
                    state.LastSyncedAt = DateTime.UtcNow; state.LastError = null; state.FailureCount = 0; state.NextAttemptAt = null;
                }
                catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
                catch (Exception ex)
                {
                    state.FailureCount++;
                    state.LastError = ex is HttpRequestException http && http.StatusCode.HasValue
                        ? $"Provider HTTP {(int)http.StatusCode.Value}" : "Indexing failed; automatic retry pending.";
                    state.NextAttemptAt = DateTime.UtcNow.AddSeconds(Math.Min(900, 15 * Math.Pow(2, Math.Min(state.FailureCount - 1, 6))));
                    logger.LogWarning(ex, "Assistant indexing failed for {SourceId} in {Namespace}; retry {Attempt} at {NextAttemptAt}",
                        state.SourceId, ns, state.FailureCount, state.NextAttemptAt);
                }
                await db.SaveChangesAsync(ct);
            }
            await db.SaveChangesAsync(ct);
        }
        finally
        {
            await using var release = connection.CreateCommand();
            release.CommandText = "SELECT pg_advisory_unlock(hashtextextended(@namespace, 0))";
            var releaseParameter = release.CreateParameter(); releaseParameter.ParameterName = "namespace"; releaseParameter.Value = "assistant:" + ns;
            release.Parameters.Add(releaseParameter);
            try { await release.ExecuteScalarAsync(CancellationToken.None); }
            finally { await db.Database.CloseConnectionAsync(); }
        }
    }
}
