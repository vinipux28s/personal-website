using LogicCommandCenter.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace LogicCommandCenter.Api.Controllers;

/// <summary>
/// Controller for manual sync triggers (the "Refresh" button).
/// Implements non-blocking async pattern with rate limiting.
/// Returns 202 Accepted immediately, actual sync happens in background workers.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class SyncController : ControllerBase
{
    private readonly ISyncTriggerService _syncTriggerService;
    private readonly IDashboardCache _dashboardCache;
    private readonly ILogger<SyncController> _logger;

    public SyncController(
        ISyncTriggerService syncTriggerService,
        IDashboardCache dashboardCache,
        ILogger<SyncController> logger)
    {
        _syncTriggerService = syncTriggerService;
        _dashboardCache = dashboardCache;
        _logger = logger;
    }

    /// <summary>
    /// Trigger a manual sync of specified data sources (non-blocking).
    /// Validates rate limit (60s cooldown), signals background workers, and returns immediately.
    /// Sync completion is broadcast via SSE.
    /// </summary>
    /// <param name="request">Optional: specify which sources to sync</param>
    /// <returns>
    /// 202 Accepted - Sync started, completion will be broadcast via SSE
    /// 200 OK - Rate limited, data synced recently (within 60s)
    /// 400 Bad Request - Invalid source specified
    /// 429 Too Many Requests - Sync queue is full
    /// </returns>
    [HttpPost("trigger")]
    [ProducesResponseType(typeof(SyncTriggerResponse), StatusCodes.Status202Accepted)]
    [ProducesResponseType(typeof(SyncTriggerResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(SyncTriggerResponse), StatusCodes.Status429TooManyRequests)]
    public IActionResult TriggerSync([FromBody] SyncTriggerRequest? request = null)
    {
        var clientIp = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        _logger.LogInformation("🔄 Sync trigger from {ClientIp}", clientIp);
        
        // Default to all sources if not specified
        var sources = request?.Sources ?? new[] { "hevy", "github", "gitlab" };
        
        sources = sources.Select(source => source.ToLowerInvariant()).Distinct().ToArray();

        // Validate sources
        var validSources = new[] { "hevy", "github", "gitlab" };
        var invalidSources = sources.Except(validSources, StringComparer.OrdinalIgnoreCase).ToArray();
        
        if (invalidSources.Length > 0)
        {
            return BadRequest(new SyncTriggerResponse
            {
                Success = false,
                Message = $"Invalid sources: {string.Join(", ", invalidSources)}",
                ValidSources = validSources
            });
        }
        
        // Non-blocking trigger (returns immediately)
        var result = _syncTriggerService.TriggerSync(sources);
        
        // If rate limited (recently synced), return 200 with cached data
        if (result.WasRateLimited || result.WasRecentlySynced)
        {
            return Ok(new SyncTriggerResponse
            {
                Success = true,
                Message = result.Message,
                WasTriggered = false,
                SyncInProgress = _syncTriggerService.IsSyncInProgress,
                LastSyncTime = result.LastSyncTime,
                Snapshot = _dashboardCache.GetSnapshot()
            });
        }
        
        // If queue was full
        if (result.WasAlreadyInProgress && !result.WasTriggered)
        {
            return StatusCode(StatusCodes.Status429TooManyRequests, new SyncTriggerResponse
            {
                Success = false,
                Message = result.Message,
                WasTriggered = false,
                SyncInProgress = true
            });
        }
        
        // Sync was triggered - return 202 Accepted immediately
        // Actual sync happens in background workers, completion broadcast via SSE
        return AcceptedAtAction(nameof(GetStatus), new SyncTriggerResponse
        {
            Success = true,
            Message = "Sync started. Listen for completion via SSE.",
            WasTriggered = true,
            SyncInProgress = true,
            RequestId = result.RequestId,
            LastSyncTime = result.LastSyncTime
        });
    }

    /// <summary>
    /// Get the current sync status without triggering a new sync.
    /// </summary>
    [HttpGet("status")]
    [ProducesResponseType(typeof(SyncStatusResponse), StatusCodes.Status200OK)]
    public IActionResult GetStatus()
    {
        return Ok(new SyncStatusResponse
        {
            SyncInProgress = _syncTriggerService.IsSyncInProgress,
            LastHevySync = _dashboardCache.LastHevySync,
            LastGitHubSync = _dashboardCache.LastGitHubSync,
            LastGitLabSync = _dashboardCache.LastGitLabSync,
            LastNotionSync = _dashboardCache.LastNotionSync,
            CooldownSeconds = 60,
            Timestamp = DateTime.UtcNow
        });
    }
}

/// <summary>
/// Request body for sync trigger
/// </summary>
public class SyncTriggerRequest
{
    /// <summary>
    /// Data sources to sync. Valid values: "hevy", "github", "gitlab"
    /// If empty or null, defaults to ["hevy", "github", "gitlab"]
    /// </summary>
    public string[]? Sources { get; set; }
}

/// <summary>
/// Response from sync trigger endpoint (non-blocking pattern)
/// </summary>
public class SyncTriggerResponse
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public bool WasTriggered { get; set; }
    public bool SyncInProgress { get; set; }
    public DateTime? LastSyncTime { get; set; }
    public Guid? RequestId { get; set; }
    public string[]? ValidSources { get; set; }
    public DashboardSnapshot? Snapshot { get; set; }
}

/// <summary>
/// Response from sync status endpoint
/// </summary>
public class SyncStatusResponse
{
    public bool SyncInProgress { get; set; }
    public DateTime? LastHevySync { get; set; }
    public DateTime? LastGitHubSync { get; set; }
    public DateTime? LastGitLabSync { get; set; }
    public DateTime? LastNotionSync { get; set; }
    public int CooldownSeconds { get; set; }
    public DateTime Timestamp { get; set; }
}
