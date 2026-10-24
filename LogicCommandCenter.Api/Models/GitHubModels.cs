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

// Extended models for new features

public class ContributionDay
{
    public DateTime Date { get; set; }
    public int Count { get; set; }
}

public class CodingStreak
{
    public int CurrentStreak { get; set; }
    public int LongestStreak { get; set; }
    public List<ContributionDay> RecentContributions { get; set; } = new();
}

public class BuildStatus
{
    public string Provider { get; set; } = "github";
    public string Repository { get; set; } = string.Empty;
    public string WorkflowName { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty; // success, failure, pending
    public string Branch { get; set; } = string.Empty;
    public DateTime? LastRun { get; set; }
    public string Url { get; set; } = string.Empty;
}

public class RecentActivity
{
    public string Id { get; set; } = string.Empty;
    public string Provider { get; set; } = "github";
    public string Type { get; set; } = string.Empty; // commit, pr_opened, pr_merged, issue_opened, issue_closed
    public string Repository { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }
}

public class GitHubDashboard
{
    public CommitStats CommitStats { get; set; } = new();
    public CodingStreak CodingStreak { get; set; } = new();
    public List<BuildStatus> BuildStatuses { get; set; } = new();
    public List<RecentActivity> RecentActivities { get; set; } = new();
}

// Extended GraphQL response models
public class ContributionCalendarResponse
{
    [JsonPropertyName("data")]
    public ContributionCalendarData? Data { get; set; }
}

public class ContributionCalendarData
{
    [JsonPropertyName("user")]
    public ContributionCalendarUser? User { get; set; }
}

public class ContributionCalendarUser
{
    [JsonPropertyName("contributionsCollection")]
    public ContributionCalendarCollection? ContributionsCollection { get; set; }
}

public class ContributionCalendarCollection
{
    [JsonPropertyName("contributionCalendar")]
    public ContributionCalendar? ContributionCalendar { get; set; }
}

public class ContributionCalendar
{
    [JsonPropertyName("weeks")]
    public List<ContributionWeek>? Weeks { get; set; }
}

public class ContributionWeek
{
    [JsonPropertyName("contributionDays")]
    public List<ContributionDayRaw>? ContributionDays { get; set; }
}

public class ContributionDayRaw
{
    [JsonPropertyName("date")]
    public string Date { get; set; } = string.Empty;
    
    [JsonPropertyName("contributionCount")]
    public int ContributionCount { get; set; }
}

// GitHub Actions API models
public class GitHubActionsResponse
{
    [JsonPropertyName("workflow_runs")]
    public List<WorkflowRun>? WorkflowRuns { get; set; }
}

public class WorkflowRun
{
    [JsonPropertyName("id")]
    public long Id { get; set; }
    
    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;
    
    [JsonPropertyName("head_branch")]
    public string HeadBranch { get; set; } = string.Empty;
    
    [JsonPropertyName("conclusion")]
    public string? Conclusion { get; set; }
    
    [JsonPropertyName("status")]
    public string Status { get; set; } = string.Empty;
    
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; }
    
    [JsonPropertyName("html_url")]
    public string HtmlUrl { get; set; } = string.Empty;
    
    [JsonPropertyName("repository")]
    public WorkflowRepository? Repository { get; set; }
}

public class WorkflowRepository
{
    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;
}

// GitHub Events API models
public class GitHubEvent
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;
    
    [JsonPropertyName("type")]
    public string Type { get; set; } = string.Empty;
    
    [JsonPropertyName("repo")]
    public EventRepo? Repo { get; set; }
    
    [JsonPropertyName("payload")]
    public EventPayload? Payload { get; set; }
    
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; }
}

public class EventRepo
{
    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;
}

public class EventPayload
{
    [JsonPropertyName("action")]
    public string? Action { get; set; }
    
    [JsonPropertyName("commits")]
    public List<EventCommit>? Commits { get; set; }
    
    [JsonPropertyName("pull_request")]
    public EventPullRequest? PullRequest { get; set; }
    
    [JsonPropertyName("issue")]
    public EventIssue? Issue { get; set; }
}

public class EventCommit
{
    [JsonPropertyName("message")]
    public string Message { get; set; } = string.Empty;
}

public class EventPullRequest
{
    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty;
    
    [JsonPropertyName("html_url")]
    public string HtmlUrl { get; set; } = string.Empty;
}

public class EventIssue
{
    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty;
    
    [JsonPropertyName("html_url")]
    public string HtmlUrl { get; set; } = string.Empty;
}
