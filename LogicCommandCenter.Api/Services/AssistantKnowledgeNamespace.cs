using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using LogicCommandCenter.Api.Models;
using Npgsql;

namespace LogicCommandCenter.Api.Services;

internal static class AssistantKnowledgeNamespace
{
    public static void Configure(AssistantOptions options, IConfiguration configuration, IHostEnvironment environment)
    {
        var knowledge = options.Knowledge;
        var publicSite = Uri.TryCreate(configuration["FrontendUrl"], UriKind.Absolute, out var site)
            ? site.Authority.ToLowerInvariant() : null;
        if (string.IsNullOrWhiteSpace(knowledge.DeploymentId))
        {
            knowledge.DeploymentId = !environment.IsDevelopment() && publicSite is not null ? publicSite : "local";
        }

        var database = new NpgsqlConnectionStringBuilder(configuration.GetConnectionString("DefaultConnection") ?? "");
        // Never include credentials: rotating a password must not create a new namespace.
        // A copied database gets a separate journal and namespace on its first reconciliation.
        var identity = JsonSerializer.Serialize(new
        {
            version = 1,
            prefix = options.Pinecone.Namespace,
            deployment = knowledge.DeploymentId,
            environment = environment.EnvironmentName,
            publicSite,
            host = database.Host?.ToLowerInvariant(),
            database.Port,
            database = string.IsNullOrEmpty(database.Database) ? database.Username : database.Database,
            database.SearchPath
        });
        var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(identity)))[..24].ToLowerInvariant();
        knowledge.ResolvedNamespace = $"{Label(options.Pinecone.Namespace, "assistant")}-{Label(knowledge.DeploymentId, "local")}-{hash}-managed";
    }

    private static string Label(string value, string fallback)
    {
        var label = new string(value.ToLowerInvariant()
            .Select(c => char.IsAsciiLetterOrDigit(c) || c is '-' or '_' ? c : '-')
            .Take(80).ToArray()).Trim('-', '_');
        return label.Length == 0 ? fallback : label;
    }
}
