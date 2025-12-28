using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace LogicCommandCenter.Api.BackgroundServices;

public class NotionSyncStartupService : IHostedService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<NotionSyncStartupService> _logger;

    public NotionSyncStartupService(IServiceProvider serviceProvider, ILogger<NotionSyncStartupService> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    public Task StartAsync(CancellationToken cancellationToken)
    {
        _logger.LogInformation("NotionSyncStartupService starting...");

        // Run sync in background to not block startup
        _ = Task.Run(async () =>
        {
            try
            {
                // Create a scope for the background task
                using (var scope = _serviceProvider.CreateScope())
                {
                    // Ensure database exists
                    var context = scope.ServiceProvider.GetRequiredService<LogicCommandCenterContext>();
                    // EnsureCreatedAsync does NOT apply migrations if the DB exists.
                    // We should use MigrateAsync to ensure schema is up to date.
                    // await context.Database.EnsureCreatedAsync(cancellationToken);
                    await context.Database.MigrateAsync(cancellationToken);

                    // Small delay to ensure other services are ready
                    await Task.Delay(5000, cancellationToken);

                    var syncService = scope.ServiceProvider.GetRequiredService<INotionSyncService>();
                    await syncService.SyncAllTasksAsync();
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in Notion startup sync.");
            }
        }, cancellationToken);

        return Task.CompletedTask;
    }

    public Task StopAsync(CancellationToken cancellationToken)
    {
        return Task.CompletedTask;
    }
}
