using LogicCommandCenter.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace LogicCommandCenter.Api.Controllers;

/// <summary>
/// Controller for manual sync triggers (the "Refresh" button).
/// Implements rate limiting and request aggregation for production safety.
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
    /// Trigger a manual sync of specified data sources.
    /// Rate limited to 1 request per 60 seconds per IP.
    /// </summary>
    /// <param name="request">Optional: specify which sources to sync</param>
    /// <returns>
    /// 200 OK - Sync completed or data already up to date
    /// 202 Accepted - Sync already in progress
    /// 429 Too Many Requests - Rate limited
    /// </returns>
    [HttpPost("trigger")]
    [EnableRateLimiting("SyncTriggerPolicy")]
    [ProducesResponseType(typeof(SyncTriggerResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(SyncTriggerResponse), StatusCodes.Status202Accepted)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> TriggerSync([FromBody] SyncTriggerRequest? request = null)
    {
        var clientIp = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        _logger.LogInformation("🔄 Sync trigger from {ClientIp}", clientIp);
        
        // Default to all sources if not specified
        var sources = request?.Sources ?? new[] { "hevy", "github" };
        
        // Validate sources
        var validSources = new[] { "hevy", "github", "notion" };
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
        
        try
        {
            var result = await _syncTriggerService.TriggerSyncAsync(sources);
            
            // If sync was already in progress, return 202 Accepted
            if (result.WasAlreadyInProgress)
            {
                return AcceptedAtAction(nameof(GetStatus), new SyncTriggerResponse
                {
                    Success = true,
                    Message = result.Message,
                    WasTriggered = false,
                    SyncInProgress = true
                });
            }
            
            // If data was recently synced, return cached data
            if (result.WasRecentlySynced)
            {
                return Ok(new SyncTriggerResponse
                {
                    Success = true,
                    Message = result.Message,
                    WasTriggered = false,
                    LastSyncTime = result.LastSyncTime,
                    Snapshot = _dashboardCache.GetSnapshot()
                });
            }
            
            // Sync was triggered and completed
            return Ok(new SyncTriggerResponse
            {
                Success = true,
                Message = result.Message,
                WasTriggered = true,
                LastSyncTime = result.LastSyncTime,
                Snapshot = _dashboardCache.GetSnapshot()
            });
        }
        catch (OperationCanceledException)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new SyncTriggerResponse
            {
                Success = false,
                Message = "Sync was cancelled or timed out"
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error triggering sync");
            return StatusCode(StatusCodes.Status500InternalServerError, new SyncTriggerResponse
            {
                Success = false,
                Message = "An error occurred while syncing"
            });
        }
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
    /// Data sources to sync. Valid values: "hevy", "github", "notion"
    /// If empty or null, defaults to ["hevy", "github"]
    /// </summary>
    public string[]? Sources { get; set; }
}

/// <summary>
/// Response from sync trigger endpoint
/// </summary>
public class SyncTriggerResponse
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public bool WasTriggered { get; set; }
    public bool SyncInProgress { get; set; }
    public DateTime? LastSyncTime { get; set; }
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
    public DateTime? LastNotionSync { get; set; }
    public int CooldownSeconds { get; set; }
    public DateTime Timestamp { get; set; }
}
