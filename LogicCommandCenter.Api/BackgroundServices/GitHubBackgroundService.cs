using LogicCommandCenter.Api.Hubs;
using LogicCommandCenter.Api.Services;
using LogicCommandCenter.Api.Models;
using Microsoft.AspNetCore.SignalR;

namespace LogicCommandCenter.Api.BackgroundServices;

// Retains the existing worker registration and legacy GitHub broadcasts while syncing both providers.
public class GitHubBackgroundService : BackgroundService
{
    private readonly IServiceProvider services;
    private readonly IDashboardCache cache;
    private readonly ISyncTriggerService triggers;
    private readonly IEventChannel events;
    private readonly ILogger<GitHubBackgroundService> logger;
    private readonly SemaphoreSlim syncLock = new(1, 1);
    private readonly System.Threading.Channels.ChannelReader<SyncTriggerSignal> channel;
    private readonly Dictionary<string, DateTime> seen = new();
    private readonly Dictionary<string, DateTimeOffset> retryAfter = new();

    public GitHubBackgroundService(IServiceProvider services, IDashboardCache cache, ISyncTriggerService triggers,
        IEventChannel events, ILogger<GitHubBackgroundService> logger)
    {
        this.services = services;
        this.cache = cache;
        this.triggers = triggers;
        this.events = events;
        this.logger = logger;
        channel = triggers.GetTriggerChannel("development", "github", "gitlab");
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        await Task.Delay(TimeSpan.FromSeconds(10), ct);
        await SyncAsync(["github", "gitlab"], false, ct);
        await Task.WhenAll(PollAsync(ct), ManualAsync(ct));
    }

    private async Task PollAsync(CancellationToken ct)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(10));
        while (await timer.WaitForNextTickAsync(ct)) await SyncAsync(["github", "gitlab"], false, ct);
    }

    private async Task ManualAsync(CancellationToken ct)
    {
        await foreach (var signal in channel.ReadAllAsync(ct))
            await SyncAsync(signal.Sources.Where(s => s is "github" or "gitlab").ToArray(), true, ct);
    }

    private async Task SyncAsync(string[] sources, bool manual, CancellationToken ct)
    {
        await syncLock.WaitAsync(ct);
        try
        {
            using var scope = services.CreateScope();
            var client = scope.ServiceProvider.GetRequiredService<DevelopmentProviderClient>();
            var hub = scope.ServiceProvider.GetRequiredService<IHubContext<SystemHealthHub>>();
            var started = DateTime.UtcNow;
            var changed = false;
            foreach (var source in sources.Distinct(StringComparer.OrdinalIgnoreCase))
            {
                var previous = cache.GetDevelopmentProvider(source);
                if (retryAfter.TryGetValue(source, out var retry) && retry > DateTimeOffset.UtcNow)
                {
                    if (manual) triggers.ReportSyncCompleted(source, false, "Provider rate limited");
                    continue;
                }
                try
                {
                    var next = await client.FetchAsync(source, DateTime.UtcNow, ct);
                    if (next.RetryAt is { } resumeAt) retryAfter[source] = resumeAt;
                    else retryAfter.Remove(source);
                    cache.UpdateDevelopmentProvider(next);
                    cache.UpdateSyncTimestamp(source);
                    foreach (var activity in next.Activities.OrderBy(a => a.Timestamp))
                    {
                        var key = $"{source}:{activity.Id}";
                        if (!seen.TryAdd(key, activity.Timestamp) || !previous.LastSuccessAt.HasValue || activity.Type != "commit") continue;
                        changed = true;
                        // Historical backfills update the calendar without replaying old notifications.
                        if (activity.Timestamp < previous.LastSuccessAt.Value) continue;
                        if (source == "github")
                            await events.PublishAsync(new GitHubCommitEvent { Repository = activity.Repository, CommitMessage = activity.Title, CommitSha = activity.Url.Split('/').Last(), Branch = "main", Author = "" }, ct);
                        await events.PublishAsync(new NotificationEvent { NotificationKind = NotificationType.COMMIT_PUSHED, NotificationMessage = $"{(source == "gitlab" ? "GitLab" : "GitHub")}: {activity.Repository} — {activity.Title}", TargetSection = "github", TargetElementId = "github-activity", AutoDismiss = true, DismissAfterMs = 5000 }, ct);
                    }
                    if (source == "github")
                    {
                        var github = DevelopmentMetrics.Merge([next], DateTime.UtcNow);
                        var legacy = new GitHubDashboardData { TotalCommits = github.CommitStats.TotalCommits, CommitTrend = github.CommitStats.Trend, CurrentStreak = github.CodingStreak.CurrentStreak, LongestStreak = github.CodingStreak.LongestStreak, RecentContributions = github.CodingStreak.RecentContributions, BuildStatuses = github.BuildStatuses, RecentActivities = github.RecentActivities };
                        cache.UpdateGitHubData(legacy);
                        await hub.Clients.All.SendAsync("ReceiveGitHubDashboard", legacy, ct);
                    }
                    if (manual) triggers.ReportSyncCompleted(source, changed);
                }
                catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
                catch (Exception ex)
                {
                    // Never replace a valid cached snapshot with zero counts after a failed request.
                    cache.UpdateDevelopmentProvider(previous with { Failed = true });
                    if (ex is DevelopmentRateLimitException rateLimit) retryAfter[source] = rateLimit.RetryAt;
                    logger.LogWarning("{Provider} development sync failed ({FailureType}); retaining saved data", source, ex.GetType().Name);
                    if (manual)
                    {
                        triggers.ReportSyncCompleted(source, false, "Provider unavailable");
                        await events.PublishAsync(new SyncErrorEvent { Source = source, Error = "Provider unavailable", WasManualTrigger = true, RetryAfterSeconds = 600 }, ct);
                    }
                }
            }
            foreach (var key in seen.Where(e => e.Value < DateTime.UtcNow.AddDays(-365)).Select(e => e.Key).ToArray()) seen.Remove(key);
            await hub.Clients.All.SendAsync("ReceiveDevelopmentDashboard", cache.DevelopmentData, ct);
            if (manual) await events.PublishAsync(new SyncCompletedEvent { Sources = sources, HasNewData = changed, DurationMs = (long)(DateTime.UtcNow - started).TotalMilliseconds, WasManualTrigger = true, LastSyncTime = cache.DevelopmentData.LastUpdated ?? DateTime.UtcNow }, ct);
        }
        finally { syncLock.Release(); }
    }
}
