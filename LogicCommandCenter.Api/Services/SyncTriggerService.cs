using System.Diagnostics;
using System.Threading.Channels;
using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Services;

/// <summary>
/// Coordinates manual sync triggers with request aggregation.
/// Uses SemaphoreSlim to ensure only one sync runs at a time,
/// and additional requests "attach" to the existing sync task.
/// </summary>
public interface ISyncTriggerService
{
    /// <summary>
    /// Trigger a manual sync. If a sync is already in progress, attaches to it.
    /// Returns the result of the sync operation.
    /// </summary>
    Task<SyncTriggerResult> TriggerSyncAsync(string[] sources, CancellationToken cancellationToken = default);
    
    /// <summary>
    /// Check if a sync is currently in progress
    /// </summary>
    bool IsSyncInProgress { get; }
    
    /// <summary>
    /// Channel that background workers subscribe to for manual trigger signals
    /// </summary>
    ChannelReader<SyncTriggerSignal> TriggerChannel { get; }
    
    /// <summary>
    /// Called by background workers to report sync completion
    /// </summary>
    void ReportSyncCompleted(string source, bool hasNewData);
}

/// <summary>
/// Signal sent to background workers to trigger immediate sync
/// </summary>
public record SyncTriggerSignal
{
    public string[] Sources { get; init; } = Array.Empty<string>();
    public Guid RequestId { get; init; } = Guid.NewGuid();
    public DateTime RequestedAt { get; init; } = DateTime.UtcNow;
}

/// <summary>
/// Result of a sync trigger request
/// </summary>
public record SyncTriggerResult
{
    public bool WasTriggered { get; init; }
    public bool WasAlreadyInProgress { get; init; }
    public bool WasRecentlySynced { get; init; }
    public DateTime? LastSyncTime { get; init; }
    public string Message { get; init; } = string.Empty;
}

public class SyncTriggerService : ISyncTriggerService
{
    private readonly IEventChannel _eventChannel;
    private readonly IDashboardCache _dashboardCache;
    private readonly ILogger<SyncTriggerService> _logger;
    
    // SemaphoreSlim for request aggregation - only one sync at a time
    private readonly SemaphoreSlim _syncLock = new(1, 1);
    
    // Channel to signal background workers
    private readonly Channel<SyncTriggerSignal> _triggerChannel;
    
    // TaskCompletionSource for request aggregation - pending requests wait on this
    private TaskCompletionSource<SyncTriggerResult>? _pendingSyncTask;
    private readonly object _pendingTaskLock = new();
    
    // Track sync state per source
    private readonly Dictionary<string, SyncSourceState> _sourceStates = new();
    private readonly object _statelock = new();
    
    // Cooldown period - don't trigger if synced within this window
    private static readonly TimeSpan CooldownPeriod = TimeSpan.FromMinutes(1);
    
    public SyncTriggerService(
        IEventChannel eventChannel,
        IDashboardCache dashboardCache,
        ILogger<SyncTriggerService> logger)
    {
        _eventChannel = eventChannel;
        _dashboardCache = dashboardCache;
        _logger = logger;
        
        // Bounded channel - workers should process signals quickly
        _triggerChannel = Channel.CreateBounded<SyncTriggerSignal>(new BoundedChannelOptions(10)
        {
            FullMode = BoundedChannelFullMode.DropOldest
        });
    }
    
    public bool IsSyncInProgress => _syncLock.CurrentCount == 0;
    
    public ChannelReader<SyncTriggerSignal> TriggerChannel => _triggerChannel.Reader;

    public async Task<SyncTriggerResult> TriggerSyncAsync(string[] sources, CancellationToken cancellationToken = default)
    {
        var sourcesStr = string.Join(", ", sources);
        _logger.LogInformation("🔄 Manual sync requested for: {Sources}", sourcesStr);
        
        // Check cooldown for all requested sources
        var recentlySynced = CheckCooldown(sources);
        if (recentlySynced.All(r => r.Value))
        {
            var lastSync = GetMostRecentSync(sources);
            _logger.LogInformation("⏳ All sources recently synced, returning cached data");
            
            return new SyncTriggerResult
            {
                WasTriggered = false,
                WasRecentlySynced = true,
                LastSyncTime = lastSync,
                Message = "Data is already up to date"
            };
        }
        
        // Try to acquire the lock - if we can't, attach to existing sync
        if (!await _syncLock.WaitAsync(0, cancellationToken))
        {
            _logger.LogInformation("⏳ Sync already in progress, attaching to existing task");
            
            // Attach to existing pending task
            TaskCompletionSource<SyncTriggerResult>? existingTask;
            lock (_pendingTaskLock)
            {
                existingTask = _pendingSyncTask;
            }
            
            if (existingTask != null)
            {
                return await existingTask.Task;
            }
            
            // Edge case: sync completed between our checks
            return new SyncTriggerResult
            {
                WasTriggered = false,
                WasAlreadyInProgress = true,
                Message = "Sync just completed"
            };
        }
        
        try
        {
            // We have the lock - create a new pending task for others to attach to
            var pendingTask = new TaskCompletionSource<SyncTriggerResult>();
            lock (_pendingTaskLock)
            {
                _pendingSyncTask = pendingTask;
            }
            
            var stopwatch = Stopwatch.StartNew();
            
            // Signal background workers
            var signal = new SyncTriggerSignal
            {
                Sources = sources,
                RequestId = Guid.NewGuid()
            };
            
            await _triggerChannel.Writer.WriteAsync(signal, cancellationToken);
            _logger.LogInformation("📡 Sent trigger signal {RequestId} to background workers", signal.RequestId);
            
            // Wait for workers to complete (with timeout)
            // Workers will call ReportSyncCompleted which we track
            var timeout = Task.Delay(TimeSpan.FromSeconds(30), cancellationToken);
            var completionTask = WaitForSyncCompletionAsync(sources, cancellationToken);
            
            var completed = await Task.WhenAny(completionTask, timeout);
            stopwatch.Stop();
            
            var hasNewData = completed == completionTask && await completionTask;
            
            var result = new SyncTriggerResult
            {
                WasTriggered = true,
                WasAlreadyInProgress = false,
                LastSyncTime = DateTime.UtcNow,
                Message = hasNewData ? "Sync completed with new data" : "Sync completed, no new data"
            };
            
            // Broadcast completion event via SSE
            await _eventChannel.PublishAsync(new SyncCompletedEvent
            {
                Sources = sources,
                HasNewData = hasNewData,
                DurationMs = stopwatch.ElapsedMilliseconds,
                WasManualTrigger = true
            }, cancellationToken);
            
            // Complete the pending task for attached requests
            pendingTask.TrySetResult(result);
            
            return result;
        }
        finally
        {
            lock (_pendingTaskLock)
            {
                _pendingSyncTask = null;
            }
            _syncLock.Release();
        }
    }

    public void ReportSyncCompleted(string source, bool hasNewData)
    {
        lock (_statelock)
        {
            _sourceStates[source] = new SyncSourceState
            {
                LastSyncTime = DateTime.UtcNow,
                HasNewData = hasNewData
            };
        }
        
        _logger.LogDebug("📊 Sync completed for {Source}, hasNewData={HasNewData}", source, hasNewData);
    }
    
    private Dictionary<string, bool> CheckCooldown(string[] sources)
    {
        var result = new Dictionary<string, bool>();
        var now = DateTime.UtcNow;
        
        foreach (var source in sources)
        {
            var lastSync = GetLastSyncTime(source);
            result[source] = lastSync.HasValue && (now - lastSync.Value) < CooldownPeriod;
        }
        
        return result;
    }
    
    private DateTime? GetLastSyncTime(string source)
    {
        // Check DashboardCache first
        return source.ToLowerInvariant() switch
        {
            "hevy" => _dashboardCache.LastHevySync,
            "github" => _dashboardCache.LastGitHubSync,
            "notion" => _dashboardCache.LastNotionSync,
            _ => null
        };
    }
    
    private DateTime? GetMostRecentSync(string[] sources)
    {
        return sources
            .Select(GetLastSyncTime)
            .Where(t => t.HasValue)
            .OrderByDescending(t => t)
            .FirstOrDefault();
    }
    
    private async Task<bool> WaitForSyncCompletionAsync(string[] sources, CancellationToken cancellationToken)
    {
        // Simple poll-based wait for sync completion
        // In production, could use a more sophisticated signaling mechanism
        var startTime = DateTime.UtcNow;
        var hasNewData = false;
        
        while (!cancellationToken.IsCancellationRequested)
        {
            await Task.Delay(100, cancellationToken);
            
            lock (_statelock)
            {
                var allCompleted = sources.All(s => 
                    _sourceStates.TryGetValue(s, out var state) && 
                    state.LastSyncTime > startTime);
                
                if (allCompleted)
                {
                    hasNewData = sources.Any(s => 
                        _sourceStates.TryGetValue(s, out var state) && state.HasNewData);
                    return hasNewData;
                }
            }
        }
        
        return hasNewData;
    }
    
    private record SyncSourceState
    {
        public DateTime LastSyncTime { get; init; }
        public bool HasNewData { get; init; }
    }
}
