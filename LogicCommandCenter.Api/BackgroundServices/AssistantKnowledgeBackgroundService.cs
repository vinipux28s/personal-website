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
            !options.Value.VectorProvider.Equals("Pinecone", StringComparison.OrdinalIgnoreCase)) return;
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(15));
        do
        {
            try
            {
                using var scope = scopes.CreateScope();
                await scope.ServiceProvider.GetRequiredService<AssistantKnowledgeSync>().ReconcileAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { return; }
            catch (Exception ex) { logger.LogError("Assistant reconciliation failed ({ErrorType}); retrying in 15 seconds.", ex.GetType().Name); }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
