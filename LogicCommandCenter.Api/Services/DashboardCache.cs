using System.Collections.Concurrent;
using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Services;

/// <summary>
/// Interface for the thread-safe dashboard cache
/// </summary>
public interface IDashboardCache
{
    // Workout data
    GymStatus? GymStatus { get; }
    void UpdateGymStatus(GymStatus status);
    
    // GitHub data
    GitHubDashboardData? GitHubData { get; }
    void UpdateGitHubData(GitHubDashboardData data);
    
    DevelopmentDashboard DevelopmentData { get; }
    DevelopmentProviderData GetDevelopmentProvider(string provider);
    void UpdateDevelopmentProvider(DevelopmentProviderData data);
    DateTime? LastGitLabSync { get; }

    // GTD/Notion data
    GtdMetrics? GtdMetrics { get; }
    void UpdateGtdMetrics(GtdMetrics metrics);
    
    // Project analytics data
    ProjectMetrics? ProjectMetrics { get; }
    void UpdateProjectMetrics(ProjectMetrics metrics);
    
    // Recent events (for new SSE clients)
    IReadOnlyList<DashboardEvent> RecentEvents { get; }
    void AddEvent(DashboardEvent @event);
    
    // Sync state tracking
    DateTime? LastHevySync { get; }
    DateTime? LastGitHubSync { get; }
    DateTime? LastNotionSync { get; }
    void UpdateSyncTimestamp(string source);
    
    // Get complete snapshot for SSE initial state
    DashboardSnapshot GetSnapshot();
}

/// <summary>
/// Complete dashboard state snapshot for SSE initial push
/// </summary>
public record DashboardSnapshot
{
    public DevelopmentDashboard? DevelopmentData { get; init; }
    public GymStatus? GymStatus { get; init; }
    public GitHubDashboardData? GitHubData { get; init; }
    public GtdMetrics? GtdMetrics { get; init; }
    public ProjectMetrics? ProjectMetrics { get; init; }
    public IReadOnlyList<DashboardEvent> RecentEvents { get; init; } = Array.Empty<DashboardEvent>();
    public DateTime? LastHevySync { get; init; }
    public DateTime? LastGitHubSync { get; init; }
    public DateTime? LastNotionSync { get; init; }
    public DateTime Timestamp { get; init; } = DateTime.UtcNow;
}

/// <summary>
/// GitHub dashboard data aggregation
/// </summary>
public record GitHubDashboardData
{
    public int TotalCommits { get; init; }
    public string CommitTrend { get; init; } = "+0%";
    public int CurrentStreak { get; init; }
    public int LongestStreak { get; init; }
    public List<ContributionDay> RecentContributions { get; init; } = new();
    public List<BuildStatus> BuildStatuses { get; init; } = new();
    public List<RecentActivity> RecentActivities { get; init; } = new();
}

/// <summary>
/// Thread-safe singleton cache for dashboard data using ConcurrentDictionary
/// </summary>
public class DashboardCache : IDashboardCache
{
    private readonly ConcurrentDictionary<string, DevelopmentProviderData> _development = new();
    public DevelopmentProviderData GetDevelopmentProvider(string provider) => _development.GetValueOrDefault(provider) ?? new DevelopmentProviderData { Provider = provider };
    public void UpdateDevelopmentProvider(DevelopmentProviderData data) => _development[data.Provider] = data;
    public DevelopmentDashboard DevelopmentData => DevelopmentMetrics.Merge(new[] { GetDevelopmentProvider("github"), GetDevelopmentProvider("gitlab") }, DateTime.UtcNow);
    public DateTime? LastGitLabSync => GetDevelopmentProvider("gitlab").LastSuccessAt;

    private readonly ILogger<DashboardCache> _logger;
    private readonly SemaphoreSlim _eventLock = new(1, 1);
    
    // Use ConcurrentDictionary for thread-safe atomic updates
    private readonly ConcurrentDictionary<string, object> _cache = new();
    
    // Fixed-size ring buffer for recent events
    private readonly LinkedList<DashboardEvent> _recentEvents = new();
    private const int MaxRecentEvents = 50;
    
    private const string KeyGymStatus = "gym_status";
    private const string KeyGitHubData = "github_data";
    private const string KeyGtdMetrics = "gtd_metrics";
    private const string KeyProjectMetrics = "project_metrics";
    private const string KeyLastHevySync = "last_hevy_sync";
    private const string KeyLastGitHubSync = "last_github_sync";
    private const string KeyLastNotionSync = "last_notion_sync";
    
    public DashboardCache(ILogger<DashboardCache> logger)
    {
        _logger = logger;
    }
    
    public GymStatus? GymStatus => 
        _cache.TryGetValue(KeyGymStatus, out var value) ? value as GymStatus : null;
    
    public void UpdateGymStatus(GymStatus status)
    {
        _cache[KeyGymStatus] = status;
        _logger.LogDebug("Updated GymStatus cache: Streak={Streak}, Recovery={Recovery}%", 
            status.CurrentStreak, status.RecoveryPercentage);
    }
    
    public GitHubDashboardData? GitHubData => 
        _cache.TryGetValue(KeyGitHubData, out var value) ? value as GitHubDashboardData : null;
    
    public void UpdateGitHubData(GitHubDashboardData data)
    {
        _cache[KeyGitHubData] = data;
        _logger.LogDebug("Updated GitHubData cache: Commits={Commits}, Streak={Streak}", 
            data.TotalCommits, data.CurrentStreak);
    }
    
    public GtdMetrics? GtdMetrics => 
        _cache.TryGetValue(KeyGtdMetrics, out var value) ? value as GtdMetrics : null;
    
    public void UpdateGtdMetrics(GtdMetrics metrics)
    {
        _cache[KeyGtdMetrics] = metrics;
        _logger.LogDebug("Updated GtdMetrics cache: Tasks={Completed}/{Total}", 
            metrics.TasksCompleted, metrics.TotalTasks);
    }
    
    public ProjectMetrics? ProjectMetrics => 
        _cache.TryGetValue(KeyProjectMetrics, out var value) ? value as ProjectMetrics : null;
    
    public void UpdateProjectMetrics(ProjectMetrics metrics)
    {
        _cache[KeyProjectMetrics] = metrics;
        _logger.LogDebug("Updated ProjectMetrics cache: ActiveProjects={Active}", metrics.ActiveProjects);
    }
    
    public IReadOnlyList<DashboardEvent> RecentEvents
    {
        get
        {
            _eventLock.Wait();
            try
            {
                return _recentEvents.ToList();
            }
            finally
            {
                _eventLock.Release();
            }
        }
    }
    
    public void AddEvent(DashboardEvent @event)
    {
        _eventLock.Wait();
        try
        {
            _recentEvents.AddFirst(@event);
            
            // Trim to max size
            while (_recentEvents.Count > MaxRecentEvents)
            {
                _recentEvents.RemoveLast();
            }
            
            _logger.LogDebug("Added event to cache: {EventType} - {Message}", 
                @event.EventType, @event.Message);
        }
        finally
        {
            _eventLock.Release();
        }
    }
    
    public DateTime? LastHevySync => 
        _cache.TryGetValue(KeyLastHevySync, out var value) ? value as DateTime? : null;
    
    public DateTime? LastGitHubSync => 
        _cache.TryGetValue(KeyLastGitHubSync, out var value) ? value as DateTime? : null;
    
    public DateTime? LastNotionSync => 
        _cache.TryGetValue(KeyLastNotionSync, out var value) ? value as DateTime? : null;
    
    public void UpdateSyncTimestamp(string source)
    {
        var key = source.ToLowerInvariant() switch
        {
            "hevy" => KeyLastHevySync,
            "github" => KeyLastGitHubSync,
            "gitlab" => "last_gitlab_sync",
            "notion" => KeyLastNotionSync,
            _ => throw new ArgumentException($"Unknown source: {source}")
        };
        
        _cache[key] = DateTime.UtcNow;
        _logger.LogDebug("Updated sync timestamp for {Source}", source);
    }
    
    public DashboardSnapshot GetSnapshot()
    {
        return new DashboardSnapshot
        {
            DevelopmentData = DevelopmentData,
            GymStatus = GymStatus,
            GitHubData = GitHubData,
            GtdMetrics = GtdMetrics,
            ProjectMetrics = ProjectMetrics,
            RecentEvents = RecentEvents,
            LastHevySync = LastHevySync,
            LastGitHubSync = LastGitHubSync,
            LastNotionSync = LastNotionSync,
            Timestamp = DateTime.UtcNow
        };
    }
}
