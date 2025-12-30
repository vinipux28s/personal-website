using LogicCommandCenter.Api.Hubs;
using LogicCommandCenter.Api.Services;
using LogicCommandCenter.Api.Models;
using Microsoft.AspNetCore.SignalR;
using System.Collections.Concurrent;

namespace LogicCommandCenter.Api.BackgroundServices;

/// <summary>
/// Background service that polls GitHub API for commit/activity updates,
/// publishes events to EventChannel, and updates the DashboardCache.
/// </summary>
public class GitHubBackgroundService : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly IEventChannel _eventChannel;
    private readonly IDashboardCache _dashboardCache;
    private readonly ILogger<GitHubBackgroundService> _logger;
    
    // Poll every 10 minutes for real-time updates
    private readonly TimeSpan _pollInterval = TimeSpan.FromMinutes(10);
    
    // Track seen event IDs to prevent duplicate notifications
    private readonly ConcurrentDictionary<string, DateTime> _seenEventIds = new();
    
    // Cleanup old entries after 24 hours to prevent memory growth
    private const int EventRetentionHours = 24;

    public GitHubBackgroundService(
        IServiceProvider serviceProvider,
        IEventChannel eventChannel,
        IDashboardCache dashboardCache,
        ILogger<GitHubBackgroundService> logger)
    {
        _serviceProvider = serviceProvider;
        _eventChannel = eventChannel;
        _dashboardCache = dashboardCache;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("🐙 GitHub Sync Worker starting with {PollInterval}min poll interval", 
            _pollInterval.TotalMinutes);

        // Initial delay to let other services start
        await Task.Delay(TimeSpan.FromSeconds(10), stoppingToken);

        // Initial sync on startup
        await SyncGitHubDataAsync(stoppingToken, isInitialSync: true);

        while (!stoppingToken.IsCancellationRequested)
        {
            await Task.Delay(_pollInterval, stoppingToken);
            
            try
            {
                await SyncGitHubDataAsync(stoppingToken, isInitialSync: false);
                
                // Periodically cleanup old event IDs
                CleanupOldEventIds();
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                // Graceful shutdown
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in GitHub sync cycle");
                
                // Publish system status event for monitoring
                await _eventChannel.PublishAsync(new SystemStatusEvent
                {
                    Source = "github",
                    StatusType = SystemStatusType.Error,
                    Details = $"Sync failed: {ex.Message}"
                }, stoppingToken);
            }
        }
        
        _logger.LogInformation("🐙 GitHub Sync Worker stopped");
    }

    private async Task SyncGitHubDataAsync(CancellationToken stoppingToken, bool isInitialSync)
    {
        _logger.LogDebug("Starting GitHub sync cycle (initial={IsInitial})", isInitialSync);
        
        using var scope = _serviceProvider.CreateScope();
        var gitHubService = scope.ServiceProvider.GetRequiredService<IGitHubService>();
        var hubContext = scope.ServiceProvider.GetRequiredService<IHubContext<SystemHealthHub>>();

        // Fetch commit stats
        var commitStats = await gitHubService.GetCommitStatsAsync();
        
        // Fetch coding streak data
        var codingStreak = await gitHubService.GetCodingStreakAsync();
        
        // Fetch recent activities (events API)
        var recentActivities = await gitHubService.GetRecentActivitiesAsync();
        
        // Fetch build statuses
        var buildStatuses = await gitHubService.GetBuildStatusesAsync();
        
        // Update the dashboard cache
        var gitHubData = new GitHubDashboardData
        {
            TotalCommits = commitStats.TotalCommits,
            CommitTrend = commitStats.Trend,
            CurrentStreak = codingStreak.CurrentStreak,
            LongestStreak = codingStreak.LongestStreak,
            RecentContributions = codingStreak.RecentContributions,
            BuildStatuses = buildStatuses,
            RecentActivities = recentActivities
        };
        
        _dashboardCache.UpdateGitHubData(gitHubData);
        _dashboardCache.UpdateSyncTimestamp("github");
        
        _logger.LogInformation("GitHub sync: Commits={Commits}, Trend={Trend}, Streak={Streak}, Activities={ActivityCount}", 
            commitStats.TotalCommits, commitStats.Trend, codingStreak.CurrentStreak, recentActivities.Count);

        // Process activities for new commit events
        await ProcessActivitiesAsync(recentActivities, isInitialSync, stoppingToken);

        // Broadcast via SignalR (for existing clients)
        await hubContext.Clients.All.SendAsync("ReceiveGitHubStats", commitStats, cancellationToken: stoppingToken);
        
        // Publish sync success event
        if (!isInitialSync)
        {
            await _eventChannel.PublishAsync(new SystemStatusEvent
            {
                Source = "github",
                StatusType = SystemStatusType.Connected,
                Details = $"Synced: {commitStats.TotalCommits} commits, {recentActivities.Count} activities"
            }, stoppingToken);
        }
    }

    private async Task ProcessActivitiesAsync(
        List<RecentActivity> activities, 
        bool isInitialSync, 
        CancellationToken stoppingToken)
    {
        foreach (var activity in activities.OrderBy(a => a.Timestamp))
        {
            // Create unique key for this activity
            var eventKey = CreateEventKey(activity);
            
            // Skip if we've already seen this activity
            if (_seenEventIds.ContainsKey(eventKey))
            {
                continue;
            }
            
            _seenEventIds[eventKey] = DateTime.UtcNow;
            
            // On initial sync, just populate cache without events
            if (isInitialSync)
            {
                _logger.LogDebug("Initial sync: cached activity {Type} in {Repo}", 
                    activity.Type, activity.Repository);
                continue;
            }
            
            // Only publish events for commits (PushEvents)
            if (activity.Type == "commit")
            {
                _logger.LogInformation("📝 New commit detected: {Repo} - {Title}", 
                    activity.Repository, TruncateMessage(activity.Title, 50));
                
                await _eventChannel.PublishAsync(new GitHubCommitEvent
                {
                    Repository = activity.Repository,
                    CommitMessage = activity.Title,
                    Branch = "main", // GitHub Events API doesn't include branch in simplified view
                    Author = "viniw" // Could be fetched from account config
                }, stoppingToken);
            }
        }
    }

    private static string CreateEventKey(RecentActivity activity)
    {
        // Create unique key from activity properties
        // Url is often unique, but fallback to type+repo+timestamp
        if (!string.IsNullOrEmpty(activity.Url))
        {
            return activity.Url;
        }
        return $"{activity.Type}_{activity.Repository}_{activity.Timestamp:O}";
    }

    private static string TruncateMessage(string message, int maxLength)
    {
        if (string.IsNullOrEmpty(message)) return "";
        var firstLine = message.Split('\n')[0];
        return firstLine.Length <= maxLength 
            ? firstLine 
            : firstLine[..(maxLength - 3)] + "...";
    }

    private void CleanupOldEventIds()
    {
        var cutoff = DateTime.UtcNow.AddHours(-EventRetentionHours);
        var oldKeys = _seenEventIds
            .Where(kvp => kvp.Value < cutoff)
            .Select(kvp => kvp.Key)
            .ToList();
        
        foreach (var key in oldKeys)
        {
            _seenEventIds.TryRemove(key, out _);
        }
        
        if (oldKeys.Count > 0)
        {
            _logger.LogDebug("Cleaned up {Count} old event IDs from cache", oldKeys.Count);
        }
    }
}
