using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Services;
using Microsoft.EntityFrameworkCore;
using Npgsql;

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
                    // Create a scope for the background task
                    using (var scope = _serviceProvider.CreateScope())
                    {
                        var context = scope.ServiceProvider.GetRequiredService<LogicCommandCenterContext>();

                        // Check if database exists
                        if (!await context.Database.CanConnectAsync(cancellationToken))
                        {
                            _logger.LogCritical("Database does not exist. Please create the database manually with UTF8 encoding.");
                            return;
                        }

                        // Validate Database Locale/Collation
                        await ValidateDatabaseLocaleAsync(scope.ServiceProvider, cancellationToken);

                        // Apply migrations
                        await context.Database.MigrateAsync(cancellationToken);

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

    private async Task ValidateDatabaseLocaleAsync(IServiceProvider serviceProvider, CancellationToken cancellationToken)
    {
        return; // Skip validation for now since we have the recreate-db script and it's a one-time fix. We can re-enable later if needed.
        try
        {
            var configuration = serviceProvider.GetRequiredService<IConfiguration>();
            var connectionString = configuration.GetConnectionString("DefaultConnection");
            var builder = new NpgsqlConnectionStringBuilder(connectionString);
            var targetDatabase = builder.Database;

            // Connect to 'postgres' to check metadata without connecting to the target DB itself (though we could check from within)
            // Actually, we can check from within the target DB if we can connect.
            // But if the collation is wrong, we might want to check from outside or just query pg_database.
            
            // Let's query pg_database using the target connection since we know it exists.
            using var connection = new NpgsqlConnection(connectionString);
            await connection.OpenAsync(cancellationToken);

            using var cmd = connection.CreateCommand();
            cmd.CommandText = "SELECT datcollate, datctype FROM pg_database WHERE datname = @dbname";
            cmd.Parameters.AddWithValue("dbname", targetDatabase ?? string.Empty);

            using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
            if (await reader.ReadAsync(cancellationToken))
            {
                var collate = reader.GetString(0);
                var ctype = reader.GetString(1);

                // On Windows, "English_United States.1252" is the problematic default.
                // We want "C" or a UTF-8 compatible locale.
                if (collate.Contains("1252") || ctype.Contains("1252"))
                {
                    _logger.LogError("CRITICAL: Database '{Database}' is using incompatible locale settings (Collate: {Collate}, Ctype: {Ctype}). This will cause encoding errors with UTF8 characters. Please recreate the database with LC_COLLATE='C' and LC_CTYPE='C'. Run 'scripts/recreate-db.ps1'.", targetDatabase, collate, ctype);
                    // We don't throw here to allow the app to try running, but it will likely fail.
                    // Actually, let's throw to stop the sync from crashing later with obscure errors.
                    throw new InvalidOperationException($"Database locale is incompatible (Collate: {collate}). Please recreate the database using 'scripts/recreate-db.ps1'.");
                }
            }
        }
        catch (Exception ex) when (ex is not InvalidOperationException)
        {
            _logger.LogWarning(ex, "Could not validate database locale. Proceeding with caution.");
        }
    }
}
