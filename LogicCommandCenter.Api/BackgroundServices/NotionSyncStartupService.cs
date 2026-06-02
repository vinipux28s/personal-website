using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace LogicCommandCenter.Api.BackgroundServices;

public class NotionSyncStartupService : IHostedService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<NotionSyncStartupService> _logger;
    private readonly IDatabaseMigrationRecoveryService _migrationRecoveryService;

    public NotionSyncStartupService(
        IServiceProvider serviceProvider,
        ILogger<NotionSyncStartupService> logger,
        IDatabaseMigrationRecoveryService migrationRecoveryService)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
        _migrationRecoveryService = migrationRecoveryService;
    }

    public Task StartAsync(CancellationToken cancellationToken)
    {
        _logger.LogInformation("NotionSyncStartupService starting...");

        // Run sync in background to not block startup
        _ = Task.Run(async () =>
        {
            for (var attempt = 1; attempt <= 2; attempt++)
            {
                try
                {
                    await RunStartupSyncAsync(cancellationToken);
                    return;
                }
                catch (Exception ex) when (attempt == 1)
                {
                    var recovered = await _migrationRecoveryService.TryRecoverAsync(ex, cancellationToken);
                    if (!recovered)
                    {
                        _logger.LogError(ex, "Error in Notion startup sync.");
                        return;
                    }

                    _logger.LogInformation("Database migration recovery completed. Retrying startup sync.");
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error in Notion startup sync after migration recovery.");
                    return;
                }
            }
        }, cancellationToken);

        return Task.CompletedTask;
    }

    public Task StopAsync(CancellationToken cancellationToken)
    {
        return Task.CompletedTask;
    }

    private async Task RunStartupSyncAsync(CancellationToken cancellationToken)
    {
        using var scope = _serviceProvider.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<LogicCommandCenterContext>();

        if (!await context.Database.CanConnectAsync(cancellationToken))
        {
            _logger.LogCritical("Database does not exist. Please create the database manually with UTF8 encoding.");
            return;
        }

        await ValidateDatabaseLocaleAsync(scope.ServiceProvider, cancellationToken);

        // Small delay to ensure other services are ready
        await Task.Delay(5000, cancellationToken);

        var syncService = scope.ServiceProvider.GetRequiredService<INotionSyncService>();
        await syncService.SyncAllTasksAsync();
        
        // Populate metrics cache after sync
        var gtdService = scope.ServiceProvider.GetRequiredService<IGtdService>();
        var dashboardCache = scope.ServiceProvider.GetRequiredService<IDashboardCache>();
        
        var gtdMetrics = await gtdService.GetGtdMetricsAsync();
        dashboardCache.UpdateGtdMetrics(gtdMetrics);
        
        var projectMetrics = await gtdService.GetProjectMetricsAsync();
        dashboardCache.UpdateProjectMetrics(projectMetrics);
        
        _logger.LogInformation("Populated metrics cache: GTD={Completed}/{Total}, Projects={Active}",
            gtdMetrics.TasksCompleted, gtdMetrics.TotalTasks, projectMetrics.ActiveProjects);
    }

    private Task ValidateDatabaseLocaleAsync(IServiceProvider serviceProvider, CancellationToken cancellationToken)
    {
        return Task.CompletedTask;
    }
}
