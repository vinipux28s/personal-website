namespace LogicCommandCenter.Api.Models;

public record DevelopmentProviderData
{
    public required string Provider { get; init; }
    public DateTime? LastSuccessAt { get; init; }
    public bool Failed { get; init; }
    public bool Incomplete { get; init; }
    // A provider can throttle optional enrichment after verifying public push activity.
    public DateTimeOffset? RetryAt { get; init; }
    public int CurrentCommits { get; init; }
    public int PreviousCommits { get; init; }
    public List<ContributionDay> Contributions { get; init; } = new();
    public List<BuildStatus> Builds { get; init; } = new();
    public List<RecentActivity> Activities { get; init; } = new();
}

public record DevelopmentProviderStatus(string Provider, string Status, DateTime? LastSuccessAt);

public record DevelopmentDashboard
{
    public CommitStats CommitStats { get; init; } = new();
    public CodingStreak CodingStreak { get; init; } = new();
    public List<BuildStatus> BuildStatuses { get; init; } = new();
    public List<RecentActivity> RecentActivities { get; init; } = new();
    public List<DevelopmentProviderStatus> Providers { get; init; } = new();
    public DateTime? LastUpdated { get; init; }
}
