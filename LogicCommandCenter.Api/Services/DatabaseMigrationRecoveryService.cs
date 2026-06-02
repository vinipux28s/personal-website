using LogicCommandCenter.Api.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace LogicCommandCenter.Api.Services;

public interface IDatabaseMigrationRecoveryService
{
    Task<bool> TryRecoverAsync(Exception exception, CancellationToken cancellationToken = default);
}

public sealed class DatabaseMigrationRecoveryService : IDatabaseMigrationRecoveryService
{
    private static readonly SemaphoreSlim MigrationLock = new(1, 1);
    private static readonly HashSet<string> RecoverableSqlStates = new(StringComparer.Ordinal)
    {
        PostgresErrorCodes.UndefinedTable,
        PostgresErrorCodes.UndefinedColumn,
        PostgresErrorCodes.InvalidSchemaName
    };

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<DatabaseMigrationRecoveryService> _logger;

    public DatabaseMigrationRecoveryService(
        IServiceScopeFactory scopeFactory,
        ILogger<DatabaseMigrationRecoveryService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    public async Task<bool> TryRecoverAsync(Exception exception, CancellationToken cancellationToken = default)
    {
        var postgresException = FindPostgresException(exception);
        if (postgresException is null || !RecoverableSqlStates.Contains(postgresException.SqlState))
        {
            return false;
        }

        await MigrationLock.WaitAsync(cancellationToken);
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<LogicCommandCenterContext>();
            var pendingMigrations = (await context.Database.GetPendingMigrationsAsync(cancellationToken)).ToArray();

            if (pendingMigrations.Length == 0)
            {
                _logger.LogWarning(
                    "Detected database schema error ({SqlState}) but found no pending migrations. Skipping automatic recovery.",
                    postgresException.SqlState);
                return false;
            }

            _logger.LogWarning(
                exception,
                "Detected database schema drift ({SqlState}). Applying {Count} pending migration(s).",
                postgresException.SqlState,
                pendingMigrations.Length);

            await context.Database.MigrateAsync(cancellationToken);
            return true;
        }
        catch (Exception migrationException)
        {
            _logger.LogError(migrationException, "Automatic database migration recovery failed.");
            return false;
        }
        finally
        {
            MigrationLock.Release();
        }
    }

    private static PostgresException? FindPostgresException(Exception exception)
    {
        return exception switch
        {
            PostgresException postgresException => postgresException,
            DbUpdateException dbUpdateException when dbUpdateException.InnerException is not null
                => FindPostgresException(dbUpdateException.InnerException),
            _ when exception.InnerException is not null
                => FindPostgresException(exception.InnerException),
            _ => null
        };
    }
}
