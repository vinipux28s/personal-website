using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Services;
using Microsoft.Extensions.Options;

namespace LogicCommandCenter.Api.BackgroundServices;

public sealed class AssistantKnowledgeBackgroundService(
    IServiceScopeFactory scopes, IOptions<AssistantOptions> options, ILogger<AssistantKnowledgeBackgroundService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!options.Value.Enabled || !options.Value.Knowledge.Enabled ||
            !options.Value.VectorProvider.Equals("Pinecone", StringComparison.OrdinalIgnoreCase))
        {
            logger.LogWarning("Assistant knowledge sync is disabled. Assistant enabled: {AssistantEnabled}; knowledge enabled: {KnowledgeEnabled}; provider: {Provider}.",
                options.Value.Enabled, options.Value.Knowledge.Enabled, options.Value.VectorProvider);
            return;
        }
        logger.LogInformation("Assistant knowledge sync started for deployment {DeploymentId}, namespace {Namespace}; managed retrieval: {UseManagedIndex}.",
            options.Value.Knowledge.DeploymentId, options.Value.Knowledge.ManagedNamespace(options.Value.Pinecone.Namespace),
            options.Value.Knowledge.UseManagedIndex);
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(15));
        do
        {
            try
            {
                using var scope = scopes.CreateScope();
                await scope.ServiceProvider.GetRequiredService<AssistantKnowledgeSync>().ReconcileAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { return; }
            catch (Exception ex) { logger.LogError(ex, "Assistant reconciliation failed; retrying in 15 seconds."); }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
