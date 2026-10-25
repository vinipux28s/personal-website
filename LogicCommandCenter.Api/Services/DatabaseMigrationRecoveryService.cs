using LogicCommandCenter.Api.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace LogicCommandCenter.Api.Services;

public interface IDatabaseMigrationRecoveryService
{
    Task EnsureDatabaseReadyAsync(CancellationToken cancellationToken = default);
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

    public async Task EnsureDatabaseReadyAsync(CancellationToken cancellationToken = default)
    {
        await MigrationLock.WaitAsync(cancellationToken);
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<LogicCommandCenterContext>();

            if (!await context.Database.CanConnectAsync(cancellationToken))
            {
                _logger.LogWarning("Skipping database initialization because the database is unreachable.");
                return;
            }

            var encoding = await context.Database
                .SqlQueryRaw<string>("SELECT current_setting('server_encoding') AS \"Value\"")
                .SingleAsync(cancellationToken);
            RequireUtf8Encoding(encoding);

            await UpgradeLegacyGuestbookSchemaAsync(context, cancellationToken);
            await context.Database.MigrateAsync(cancellationToken);
        }
        finally
        {
            MigrationLock.Release();
        }
    }

    internal static void RequireUtf8Encoding(string encoding)
    {
        if (!string.Equals(encoding, "UTF8", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException(
                $"PostgreSQL database encoding is {encoding}; UTF8 is required for blog text, multilingual content, and emoji. " +
                "Back up and restore the database into a UTF8 database using template0. " +
                "Changing client_encoding does not convert the database. See docs/database-encoding.md.");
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

    private async Task UpgradeLegacyGuestbookSchemaAsync(
        LogicCommandCenterContext context,
        CancellationToken cancellationToken)
    {
        if (!await TableExistsAsync(context, "Comments", cancellationToken))
        {
            return;
        }

        var needsLegacyUpgrade =
            !await ColumnExistsAsync(context, "Comments", "AssignedToOwner", cancellationToken) ||
            !await TableExistsAsync(context, "Users", cancellationToken) ||
            !await TableExistsAsync(context, "IssueTimelineEvents", cancellationToken);

        if (!needsLegacyUpgrade)
        {
            return;
        }

        _logger.LogWarning("Detected legacy guestbook schema. Upgrading it to the current EF Core baseline.");

        await context.Database.ExecuteSqlRawAsync(
            """
            CREATE TABLE IF NOT EXISTS "Users" (
                "Id" uuid NOT NULL,
                "Provider" text NOT NULL DEFAULT '',
                "ProviderId" text NOT NULL DEFAULT '',
                "Email" text NOT NULL DEFAULT '',
                "Name" text NOT NULL DEFAULT '',
                "AvatarUrl" text NOT NULL DEFAULT '',
                "CreatedAt" timestamp with time zone NOT NULL DEFAULT NOW(),
                "LastLogin" timestamp with time zone NOT NULL DEFAULT NOW(),
                "IsAdmin" boolean NOT NULL DEFAULT FALSE,
                CONSTRAINT "PK_Users" PRIMARY KEY ("Id")
            );

            CREATE TABLE IF NOT EXISTS "Tasks" (
                "Id" integer GENERATED BY DEFAULT AS IDENTITY,
                "NotionId" text NOT NULL,
                "Title" text NOT NULL DEFAULT '',
                "Status" text NOT NULL DEFAULT '',
                "ProjectName" text NOT NULL DEFAULT '',
                "ProjectCreatedAt" timestamp with time zone NULL,
                "LastEdited" timestamp with time zone NOT NULL DEFAULT NOW(),
                "DueDate" timestamp with time zone NULL,
                "AssignmentCount" integer NOT NULL DEFAULT 0,
                "CompletedCount" integer NOT NULL DEFAULT 0,
                CONSTRAINT "PK_Tasks" PRIMARY KEY ("Id")
            );

            ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "UserId" uuid NULL;
            ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "Title" text NOT NULL DEFAULT '';
            ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "Labels" text[] NOT NULL DEFAULT ARRAY['feedback']::text[];
            ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "IsPinned" boolean NOT NULL DEFAULT FALSE;
            ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "Status" text NOT NULL DEFAULT 'open';
            ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "Projects" text[] NOT NULL DEFAULT ARRAY[]::text[];
            ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "AssignedToOwner" boolean NOT NULL DEFAULT FALSE;
            ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "ParentId" integer NULL;
            ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "IpAddress" text NULL;
            ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "Location" text NULL;
            ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "UserAgent" text NULL;

            ALTER TABLE "Reactions" ADD COLUMN IF NOT EXISTS "UserId" uuid NULL;

            CREATE TABLE IF NOT EXISTS "IssueTimelineEvents" (
                "Id" integer GENERATED BY DEFAULT AS IDENTITY,
                "IssueId" integer NOT NULL,
                "CommentId" integer NULL,
                "ReactionId" integer NULL,
                "ActorUserId" uuid NULL,
                "ActorName" text NULL,
                "ActorAvatarUrl" text NULL,
                "Type" text NOT NULL DEFAULT '',
                "FromStatus" text NULL,
                "ToStatus" text NULL,
                "Pinned" boolean NULL,
                "FromAssigneeId" uuid NULL,
                "FromAssigneeName" text NULL,
                "ToAssigneeId" uuid NULL,
                "ToAssigneeName" text NULL,
                "AddedLabels" text[] NOT NULL DEFAULT ARRAY[]::text[],
                "RemovedLabels" text[] NOT NULL DEFAULT ARRAY[]::text[],
                "AddedProjects" text[] NOT NULL DEFAULT ARRAY[]::text[],
                "RemovedProjects" text[] NOT NULL DEFAULT ARRAY[]::text[],
                "Emoji" text NULL,
                "CreatedAt" timestamp with time zone NOT NULL DEFAULT NOW(),
                CONSTRAINT "PK_IssueTimelineEvents" PRIMARY KEY ("Id")
            );

            CREATE INDEX IF NOT EXISTS "IX_Comments_ParentId" ON "Comments" ("ParentId");
            CREATE INDEX IF NOT EXISTS "IX_Comments_UserId" ON "Comments" ("UserId");
            CREATE INDEX IF NOT EXISTS "IX_IssueTimelineEvents_IssueId" ON "IssueTimelineEvents" ("IssueId");
            CREATE INDEX IF NOT EXISTS "IX_Reactions_CommentId" ON "Reactions" ("CommentId");
            CREATE INDEX IF NOT EXISTS "IX_Reactions_UserId" ON "Reactions" ("UserId");
            CREATE UNIQUE INDEX IF NOT EXISTS "IX_Tasks_NotionId" ON "Tasks" ("NotionId");

            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1
                    FROM pg_constraint
                    WHERE conname = 'FK_Comments_Comments_ParentId'
                ) THEN
                    ALTER TABLE "Comments"
                    ADD CONSTRAINT "FK_Comments_Comments_ParentId"
                    FOREIGN KEY ("ParentId") REFERENCES "Comments"("Id") ON DELETE CASCADE;
                END IF;

                IF NOT EXISTS (
                    SELECT 1
                    FROM pg_constraint
                    WHERE conname = 'FK_Comments_Users_UserId'
                ) THEN
                    ALTER TABLE "Comments"
                    ADD CONSTRAINT "FK_Comments_Users_UserId"
                    FOREIGN KEY ("UserId") REFERENCES "Users"("Id");
                END IF;

                IF NOT EXISTS (
                    SELECT 1
                    FROM pg_constraint
                    WHERE conname = 'FK_Reactions_Users_UserId'
                ) THEN
                    ALTER TABLE "Reactions"
                    ADD CONSTRAINT "FK_Reactions_Users_UserId"
                    FOREIGN KEY ("UserId") REFERENCES "Users"("Id");
                END IF;

                IF NOT EXISTS (
                    SELECT 1
                    FROM pg_constraint
                    WHERE conname = 'FK_IssueTimelineEvents_Comments_IssueId'
                ) THEN
                    ALTER TABLE "IssueTimelineEvents"
                    ADD CONSTRAINT "FK_IssueTimelineEvents_Comments_IssueId"
                    FOREIGN KEY ("IssueId") REFERENCES "Comments"("Id") ON DELETE CASCADE;
                END IF;
            END $$;
            """,
            cancellationToken);

        await MarkInitialMigrationAsAppliedAsync(context, cancellationToken);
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
            CreateMigrationsHistoryTableSql,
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

    private async Task MarkInitialMigrationAsAppliedAsync(
        LogicCommandCenterContext context,
        CancellationToken cancellationToken)
    {
        await context.Database.ExecuteSqlRawAsync(CreateMigrationsHistoryTableSql, cancellationToken);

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

    private static Task<bool> TableExistsAsync(
        LogicCommandCenterContext context,
        string tableName,
        CancellationToken cancellationToken)
    {
        return ObjectExistsAsync(
            context,
            """
            SELECT EXISTS (
                SELECT 1
                FROM information_schema.tables
                WHERE table_schema = current_schema()
                  AND table_name = @name
            );
            """,
            tableName,
            cancellationToken);
    }

    private static Task<bool> ColumnExistsAsync(
        LogicCommandCenterContext context,
        string tableName,
        string columnName,
        CancellationToken cancellationToken)
    {
        var lookup = $"{tableName}.{columnName}";
        return ObjectExistsAsync(
            context,
            """
            SELECT EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = current_schema()
                  AND table_name = split_part(@name, '.', 1)
                  AND column_name = split_part(@name, '.', 2)
            );
            """,
            lookup,
            cancellationToken);
    }

    private static async Task<bool> ObjectExistsAsync(
        LogicCommandCenterContext context,
        string sql,
        string name,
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
            await using var command = connection.CreateCommand();
            command.CommandText = sql;

            var parameter = command.CreateParameter();
            parameter.ParameterName = "name";
            parameter.Value = name;
            command.Parameters.Add(parameter);

            var exists = await command.ExecuteScalarAsync(cancellationToken);
            return exists is true;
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

    private const string CreateMigrationsHistoryTableSql =
        """
        CREATE TABLE IF NOT EXISTS "__EFMigrationsHistory" (
            "MigrationId" character varying(150) NOT NULL,
            "ProductVersion" character varying(32) NOT NULL,
            CONSTRAINT "PK___EFMigrationsHistory" PRIMARY KEY ("MigrationId")
        );
        """;
}
