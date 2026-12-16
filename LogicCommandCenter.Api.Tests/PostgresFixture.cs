using Npgsql;

internal static class PostgresFixture
{
    // Every verification creates and drops only its own schema. Authorize the same
    // isolated PostgreSQL service for the assistant and the blog in GitLab CI.
    public static NpgsqlConnectionStringBuilder Connection()
    {
        var connection = new NpgsqlConnectionStringBuilder(Environment.GetEnvironmentVariable("TEST_BLOG_DATABASE_CONNECTION")
            ?? throw new InvalidOperationException("Set TEST_BLOG_DATABASE_CONNECTION to a local test database."));
        var local = connection.Host is "localhost" or "127.0.0.1" or "::1";
        var service = Environment.GetEnvironmentVariable("CI") == "true"
            && connection.Host == "postgres" && connection.Database == "assistant_ci"
            && connection.Username == "assistant_ci" && connection.Port == 5432;
        if (!local && !service)
            throw new InvalidOperationException("Verification requires local PostgreSQL or the dedicated CI service database.");
        connection.Pooling = false;
        return connection;
    }
}
