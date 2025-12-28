using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Services;
using Microsoft.EntityFrameworkCore;
using Npgsql;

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
                    await EnsureDatabaseUtf8Async(scope.ServiceProvider, cancellationToken);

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

    private async Task EnsureDatabaseUtf8Async(IServiceProvider serviceProvider, CancellationToken cancellationToken)
    {
        var configuration = serviceProvider.GetRequiredService<IConfiguration>();
        var connectionString = configuration.GetConnectionString("DefaultConnection");
        var builder = new NpgsqlConnectionStringBuilder(connectionString);
        var targetDatabase = builder.Database;
        
        // Connect to 'postgres' database to perform administrative tasks
        builder.Database = "postgres";
        var adminConnectionString = builder.ToString();

        try 
        {
            using var connection = new NpgsqlConnection(adminConnectionString);
            await connection.OpenAsync(cancellationToken);

            // Check if database exists and its encoding
            using var checkCmd = connection.CreateCommand();
            checkCmd.CommandText = $"SELECT pg_encoding_to_char(encoding) FROM pg_database WHERE datname = '{targetDatabase}';";
            var encoding = await checkCmd.ExecuteScalarAsync(cancellationToken) as string;

            if (encoding != null)
            {
                if (encoding != "UTF8")
                {
                    _logger.LogWarning("Database {Database} exists but has encoding {Encoding}. Dropping and recreating with UTF8...", targetDatabase, encoding);
                    
                    // Terminate connections
                    using var killCmd = connection.CreateCommand();
                    killCmd.CommandText = $"SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '{targetDatabase}';";
                    await killCmd.ExecuteNonQueryAsync(cancellationToken);

                    // Drop
                    using var dropCmd = connection.CreateCommand();
                    dropCmd.CommandText = $"DROP DATABASE \"{targetDatabase}\";";
                    await dropCmd.ExecuteNonQueryAsync(cancellationToken);
                    
                    encoding = null; // Signal to create
                }
                else
                {
                    _logger.LogInformation("Database {Database} exists and has UTF8 encoding.", targetDatabase);
                }
            }

            if (encoding == null)
            {
                _logger.LogInformation("Creating database {Database} with UTF8 encoding...", targetDatabase);
                using var createCmd = connection.CreateCommand();
                createCmd.CommandText = $"CREATE DATABASE \"{targetDatabase}\" WITH ENCODING 'UTF8';";
                await createCmd.ExecuteNonQueryAsync(cancellationToken);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to ensure database UTF8 encoding. Migration might fail if encoding is incorrect.");
        }
    }
}
