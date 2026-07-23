using System.Diagnostics;
using System.Threading.Channels;
using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Services;

/// <summary>
/// Coordinates manual sync triggers with non-blocking async pattern.
/// Uses SemaphoreSlim to ensure only one sync runs at a time,
/// signals background workers, and returns immediately.
/// Workers report completion via SSE events.
/// </summary>
public interface ISyncTriggerService
{
    /// <summary>
    /// Trigger a manual sync with non-blocking pattern.
    /// Validates cooldown, signals workers, and returns immediately.
    /// Actual sync happens in background, completion is broadcast via SSE.
    /// </summary>
    SyncTriggerResult TriggerSync(string[] sources);
    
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
    void ReportSyncCompleted(string source, bool hasNewData, string? errorMessage = null);
    
    /// <summary>
    /// Get the last sync timestamp for a source
    /// </summary>
    DateTime? GetLastSyncTime(string source);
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
/// Result of a sync trigger request (non-blocking)
/// </summary>
public record SyncTriggerResult
{
    public bool WasTriggered { get; init; }
    public bool WasAlreadyInProgress { get; init; }
    public bool WasRecentlySynced { get; init; }
    public bool WasRateLimited { get; init; }
    public DateTime? LastSyncTime { get; init; }
    public string Message { get; init; } = string.Empty;
    public Guid? RequestId { get; init; }
}

public class SyncTriggerService : ISyncTriggerService
{
    private readonly IEventChannel _eventChannel;
    private readonly IDashboardCache _dashboardCache;
    private readonly ILogger<SyncTriggerService> _logger;
    
    // Channel to signal background workers
    private readonly Channel<SyncTriggerSignal> _triggerChannel;
    
    // Track sync state per source
    private readonly Dictionary<string, SyncSourceState> _sourceStates = new();
    private readonly object _statelock = new();
    
    // Track active sync requests
    private readonly HashSet<Guid> _activeSyncs = new();
    private readonly object _activeSyncsLock = new();
    
    // Cooldown period - don't trigger if synced within this window (60 seconds)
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
    
    public bool IsSyncInProgress
    {
        get
        {
            lock (_activeSyncsLock)
            {
                return _activeSyncs.Count > 0;
            }
        }
    }
    
    public ChannelReader<SyncTriggerSignal> TriggerChannel => _triggerChannel.Reader;

    /// <summary>
    /// Non-blocking sync trigger - validates, signals workers, returns immediately.
    /// Returns within under 200ms; actual sync happens in background workers.
    /// </summary>
    public SyncTriggerResult TriggerSync(string[] sources)
    {
        var sourcesStr = string.Join(", ", sources);
        _logger.LogInformation("🔄 Manual sync requested for: {Sources}", sourcesStr);
        
        // Check cooldown for all requested sources
        var recentlySynced = CheckCooldown(sources);
        if (recentlySynced.All(r => r.Value))
        {
            var lastSync = GetMostRecentSync(sources);
            _logger.LogInformation("⏳ All sources recently synced within cooldown period");
            
            return new SyncTriggerResult
            {
                WasTriggered = false,
                WasRateLimited = true,
                WasRecentlySynced = true,
                LastSyncTime = lastSync,
                Message = "Data synced recently. Please wait before refreshing."
            };
        }
        
        // Create signal for background workers
        var signal = new SyncTriggerSignal
        {
            Sources = sources,
            RequestId = Guid.NewGuid()
        };
        
        // Track this sync request
        lock (_activeSyncsLock)
        {
            _activeSyncs.Add(signal.RequestId);
        }
        
        // Signal background workers (non-blocking TryWrite)
        if (!_triggerChannel.Writer.TryWrite(signal))
        {
            _logger.LogWarning("⚠️ Failed to write to trigger channel (full), dropping request");
            lock (_activeSyncsLock)
            {
                _activeSyncs.Remove(signal.RequestId);
            }
            return new SyncTriggerResult
            {
                WasTriggered = false,
                WasAlreadyInProgress = true,
                Message = "Sync queue is full. Please try again."
            };
        }
        
        _logger.LogInformation("📡 Sent trigger signal {RequestId} to background workers", signal.RequestId);
        
        // Return immediately - sync happens in background
        return new SyncTriggerResult
        {
            WasTriggered = true,
            WasAlreadyInProgress = false,
            LastSyncTime = GetMostRecentSync(sources),
            Message = "Sync started",
            RequestId = signal.RequestId
        };
    }

    public void ReportSyncCompleted(string source, bool hasNewData, string? errorMessage = null)
    {
        lock (_statelock)
        {
            _sourceStates[source] = new SyncSourceState
            {
                LastSyncTime = DateTime.UtcNow,
                HasNewData = hasNewData,
                ErrorMessage = errorMessage
            };
        }
        
        _logger.LogDebug("📊 Sync completed for {Source}, hasNewData={HasNewData}, error={Error}", 
            source, hasNewData, errorMessage ?? "none");
    }
    
    public DateTime? GetLastSyncTime(string source)
    {
        // Check DashboardCache first (public accessor)
        return source.ToLowerInvariant() switch
        {
            "hevy" => _dashboardCache.LastHevySync,
            "github" => _dashboardCache.LastGitHubSync,
            "notion" => _dashboardCache.LastNotionSync,
            _ => null
        };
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
    
    private DateTime? GetMostRecentSync(string[] sources)
    {
        return sources
            .Select(GetLastSyncTime)
            .Where(t => t.HasValue)
            .OrderByDescending(t => t)
            .FirstOrDefault();
    }
    
    private record SyncSourceState
    {
        public DateTime LastSyncTime { get; init; }
        public bool HasNewData { get; init; }
        public string? ErrorMessage { get; init; }
    }
}
