using LogicCommandCenter.Api.Hubs;
using LogicCommandCenter.Api.Services;
using LogicCommandCenter.Api.Models;
using Microsoft.AspNetCore.SignalR;
using System.Collections.Concurrent;

namespace LogicCommandCenter.Api.BackgroundServices;

/// <summary>
/// Background service that polls GitHub API for commit/activity updates,
/// publishes events to EventChannel, and updates the DashboardCache.
/// Supports manual trigger signals from the Refresh button.
/// </summary>
public class GitHubBackgroundService : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly IEventChannel _eventChannel;
    private readonly IDashboardCache _dashboardCache;
    private readonly ISyncTriggerService _syncTriggerService;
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
        ISyncTriggerService syncTriggerService,
        ILogger<GitHubBackgroundService> logger)
    {
        _serviceProvider = serviceProvider;
        _eventChannel = eventChannel;
        _dashboardCache = dashboardCache;
        _syncTriggerService = syncTriggerService;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("🐙 GitHub Sync Worker starting with {PollInterval}min poll interval", 
            _pollInterval.TotalMinutes);

        // Initial delay to let other services start
        await Task.Delay(TimeSpan.FromSeconds(10), stoppingToken);

        // Initial sync on startup
        await SyncGitHubDataAsync(stoppingToken, isInitialSync: true, isManualTrigger: false);

        // Create tasks for both scheduled polling and manual triggers
        var scheduledPollTask = RunScheduledPollAsync(stoppingToken);
        var manualTriggerTask = ListenForManualTriggersAsync(stoppingToken);
        
        // Run both concurrently until cancellation
        await Task.WhenAll(scheduledPollTask, manualTriggerTask);
        
        _logger.LogInformation("🐙 GitHub Sync Worker stopped");
    }
    
    private async Task RunScheduledPollAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            await Task.Delay(_pollInterval, stoppingToken);
            
            try
            {
                await SyncGitHubDataAsync(stoppingToken, isInitialSync: false, isManualTrigger: false);
                CleanupOldEventIds();
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in scheduled GitHub sync cycle");
                
                await _eventChannel.PublishAsync(new SystemStatusEvent
                {
                    Source = "github",
                    StatusType = SystemStatusType.Error,
                    Details = $"Sync failed: {ex.Message}"
                }, stoppingToken);
            }
        }
    }
    
    private async Task ListenForManualTriggersAsync(CancellationToken stoppingToken)
    {
        await foreach (var signal in _syncTriggerService.TriggerChannel.ReadAllAsync(stoppingToken))
        {
            // Check if this signal is for us
            if (!signal.Sources.Contains("github", StringComparer.OrdinalIgnoreCase))
            {
                continue;
            }
            
            _logger.LogInformation("📡 Received manual trigger signal {RequestId}", signal.RequestId);
            
            var stopwatch = System.Diagnostics.Stopwatch.StartNew();
            
            try
            {
                var hasNewData = await SyncGitHubDataAsync(stoppingToken, isInitialSync: false, isManualTrigger: true);
                stopwatch.Stop();
                
                // Broadcast sync completed event via SSE
                var syncEvent = new SyncCompletedEvent
                {
                    Sources = new[] { "github" },
                    HasNewData = hasNewData,
                    DurationMs = stopwatch.ElapsedMilliseconds,
                    WasManualTrigger = true,
                    LastSyncTime = DateTime.UtcNow
                };
                await _eventChannel.PublishAsync(syncEvent, stoppingToken);
                
                // Also send a toast notification for user feedback
                await _eventChannel.PublishAsync(new NotificationEvent
                {
                    NotificationKind = hasNewData ? NotificationType.SYNC_SUCCESS : NotificationType.INFO,
                    NotificationMessage = hasNewData 
                        ? $"🔄 GitHub synced: new activity found!"
                        : $"✅ GitHub up to date",
                    TargetSection = "github",
                    Priority = NotificationPriority.Normal,
                    AutoDismiss = true,
                    DismissAfterMs = 3000
                }, stoppingToken);
                
                _logger.LogInformation("📤 Sent sync notification (hasNewData={HasNew})", hasNewData);
            }
            catch (Exception ex)
            {
                stopwatch.Stop();
                _logger.LogError(ex, "Error in manual GitHub sync");
                
                // Broadcast sync error event via SSE
                await _eventChannel.PublishAsync(new SyncErrorEvent
                {
                    Source = "github",
                    Error = ex.Message,
                    WasManualTrigger = true,
                    RetryAfterSeconds = 300
                }, stoppingToken);
                
                // Send error notification toast
                await _eventChannel.PublishAsync(new NotificationEvent
                {
                    NotificationKind = NotificationType.ERROR,
                    NotificationMessage = $"❌ GitHub sync failed: {ex.Message}",
                    TargetSection = "github",
                    Priority = NotificationPriority.High,
                    AutoDismiss = true,
                    DismissAfterMs = 5000
                }, stoppingToken);
                
                _syncTriggerService.ReportSyncCompleted("github", hasNewData: false, errorMessage: ex.Message);
            }
        }
    }

    private async Task<bool> SyncGitHubDataAsync(CancellationToken stoppingToken, bool isInitialSync, bool isManualTrigger)
    {
        _logger.LogDebug("Starting GitHub sync cycle (initial={IsInitial}, manual={IsManual})", isInitialSync, isManualTrigger);
        
        var hasNewData = false;
        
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
        var newActivities = await ProcessActivitiesAsync(recentActivities, isInitialSync, stoppingToken);
        if (newActivities > 0) hasNewData = true;

        // Broadcast GitHub dashboard update via SignalR (partial update - client will merge)
        await hubContext.Clients.All.SendAsync("ReceiveGitHubDashboard", gitHubData, cancellationToken: stoppingToken);
        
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
        
        // Report completion to trigger service (for manual triggers)
        if (isManualTrigger)
        {
            _syncTriggerService.ReportSyncCompleted("github", hasNewData);
        }
        
        return hasNewData;
    }

    private async Task<int> ProcessActivitiesAsync(
        List<RecentActivity> activities, 
        bool isInitialSync, 
        CancellationToken stoppingToken)
    {
        var newActivityCount = 0;
        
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
                newActivityCount++;
                _logger.LogInformation("📝 New commit detected: {Repo} - {Title}", 
                    activity.Repository, TruncateMessage(activity.Title, 50));
                
                var commitEvent = new GitHubCommitEvent
                {
                    Repository = activity.Repository,
                    CommitMessage = activity.Title,
                    CommitSha = activity.Url?.Split('/').LastOrDefault() ?? Guid.NewGuid().ToString("N")[..7],
                    Branch = "main", // GitHub Events API doesn't include branch in simplified view
                    Author = "viniw" // Could be fetched from account config
                };
                
                await _eventChannel.PublishAsync(commitEvent, stoppingToken);
                
                // Also publish notification for toast display
                await _eventChannel.PublishAsync(new NotificationEvent
                {
                    NotificationKind = NotificationType.COMMIT_PUSHED,
                    NotificationMessage = $"📝 Pushed to {activity.Repository}: {TruncateMessage(activity.Title, 40)}",
                    TargetElementId = commitEvent.TargetElementId,
                    TargetSection = commitEvent.TargetSection,
                    Priority = NotificationPriority.Normal,
                    AutoDismiss = true,
                    DismissAfterMs = 5000
                }, stoppingToken);
            }
        }
        
        return newActivityCount;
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
