using System.Text.Json.Serialization;

namespace LogicCommandCenter.Api.Models;

public class GitHubGraphQLResponse
{
    [JsonPropertyName("data")]
    public GitHubData? Data { get; set; }
}

public class GitHubData
{
    [JsonPropertyName("user")]
    public GitHubUser? User { get; set; }
}

public class GitHubUser
{
    [JsonPropertyName("contributionsCollection")]
    public ContributionsCollection? ContributionsCollection { get; set; }
}

public class ContributionsCollection
{
    [JsonPropertyName("totalCommitContributions")]
    public int TotalCommitContributions { get; set; }
}

public class GitHubAccountConfig
{
    public string Username { get; set; } = string.Empty;
    public string Token { get; set; } = string.Empty;
}

public class CommitStats
{
    public int TotalCommits { get; set; }
    public string Trend { get; set; } = string.Empty;
}
