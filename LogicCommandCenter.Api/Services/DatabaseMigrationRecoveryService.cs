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
    private const string InitialMigrationId = "20260531114130_InitialCreate";
    private const string InitialMigrationProductVersion = "10.0.1";

    private static readonly string[] InitialMigrationTables =
    [
        "Tasks",
        "Users",
        "Comments",
        "IssueTimelineEvents",
        "Reactions"
    ];

    private static readonly SemaphoreSlim MigrationLock = new(1, 1);
    private static readonly HashSet<string> RecoverableSqlStates = new(StringComparer.Ordinal)
    {
        PostgresErrorCodes.UndefinedTable,
        PostgresErrorCodes.UndefinedColumn,
        PostgresErrorCodes.InvalidSchemaName,
        PostgresErrorCodes.DuplicateTable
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

            if (postgresException.SqlState == PostgresErrorCodes.DuplicateTable)
            {
                var repairedBaseline = await TryMarkExistingInitialSchemaAsync(
                    context,
                    pendingMigrations,
                    cancellationToken);

                if (!repairedBaseline)
                {
                    return false;
                }

                pendingMigrations = (await context.Database.GetPendingMigrationsAsync(cancellationToken)).ToArray();
                if (pendingMigrations.Length == 0)
                {
                    return true;
                }
            }

            _logger.LogWarning(
                exception,
                "Detected database schema drift ({SqlState}). Applying {Count} pending migration(s).",
                postgresException.SqlState,
                pendingMigrations.Length);

            try
            {
                await context.Database.MigrateAsync(cancellationToken);
            }
            catch (Exception migrationException) when (
                FindPostgresException(migrationException)?.SqlState == PostgresErrorCodes.DuplicateTable)
            {
                var repairedBaseline = await TryMarkExistingInitialSchemaAsync(
                    context,
                    pendingMigrations,
                    cancellationToken);

                if (!repairedBaseline)
                {
                    throw;
                }

                await context.Database.MigrateAsync(cancellationToken);
            }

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

    private async Task<bool> TryMarkExistingInitialSchemaAsync(
        LogicCommandCenterContext context,
        IReadOnlyList<string> pendingMigrations,
        CancellationToken cancellationToken)
    {
        if (pendingMigrations.Count == 0 || pendingMigrations[0] != InitialMigrationId)
        {
            return false;
        }

        var allInitialTablesExist = await AllTablesExistAsync(context, InitialMigrationTables, cancellationToken);
        if (!allInitialTablesExist)
        {
            _logger.LogWarning(
                "Detected duplicate table while applying {MigrationId}, but not all baseline tables exist. Leaving migration history unchanged.",
                InitialMigrationId);
            return false;
        }

        await context.Database.ExecuteSqlRawAsync(
            """
            CREATE TABLE IF NOT EXISTS "__EFMigrationsHistory" (
                "MigrationId" character varying(150) NOT NULL,
                "ProductVersion" character varying(32) NOT NULL,
                CONSTRAINT "PK___EFMigrationsHistory" PRIMARY KEY ("MigrationId")
            );
            """,
            cancellationToken);

        await context.Database.ExecuteSqlRawAsync(
            """
            INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
            SELECT {0}, {1}
            WHERE NOT EXISTS (
                SELECT 1
                FROM "__EFMigrationsHistory"
                WHERE "MigrationId" = {0}
            );
            """,
            [InitialMigrationId, InitialMigrationProductVersion],
            cancellationToken);

        _logger.LogWarning(
            "Marked {MigrationId} as applied because the baseline schema already exists.",
            InitialMigrationId);

        return true;
    }

    private static async Task<bool> AllTablesExistAsync(
        LogicCommandCenterContext context,
        IEnumerable<string> tableNames,
        CancellationToken cancellationToken)
    {
        var connection = context.Database.GetDbConnection();
        var shouldClose = connection.State == System.Data.ConnectionState.Closed;

        if (shouldClose)
        {
            await connection.OpenAsync(cancellationToken);
        }

        try
        {
            foreach (var tableName in tableNames)
            {
                await using var command = connection.CreateCommand();
                command.CommandText =
                    """
                    SELECT EXISTS (
                        SELECT 1
                        FROM information_schema.tables
                        WHERE table_schema = current_schema()
                          AND table_name = @tableName
                    );
                    """;

                var parameter = command.CreateParameter();
                parameter.ParameterName = "tableName";
                parameter.Value = tableName;
                command.Parameters.Add(parameter);

                var exists = await command.ExecuteScalarAsync(cancellationToken);
                if (exists is not true)
                {
                    return false;
                }
            }

            return true;
        }
        finally
        {
            if (shouldClose)
            {
                await connection.CloseAsync();
            }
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
