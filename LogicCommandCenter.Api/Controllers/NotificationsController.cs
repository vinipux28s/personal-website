using System.Text.Json;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace LogicCommandCenter.Api.Controllers;

/// <summary>
/// Server-Sent Events (SSE) endpoint for real-time dashboard notifications.
/// Streams events from the EventChannel to connected clients.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class NotificationsController : ControllerBase
{
    private readonly IEventChannel _eventChannel;
    private readonly IDashboardCache _dashboardCache;
    private readonly ILogger<NotificationsController> _logger;

    // JSON serialization options for SSE
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        WriteIndented = false
    };

    public NotificationsController(
        IEventChannel eventChannel,
        IDashboardCache dashboardCache,
        ILogger<NotificationsController> logger)
    {
        _eventChannel = eventChannel;
        _dashboardCache = dashboardCache;
        _logger = logger;
    }

    /// <summary>
    /// SSE endpoint for real-time dashboard events.
    /// Clients connect and receive:
    /// 1. Initial snapshot of current dashboard state
    /// 2. Real-time events as they occur (workouts, commits, task updates)
    /// </summary>
    /// <remarks>
    /// Content-Type: text/event-stream
    /// 
    /// Event format:
    /// event: {eventType}
    /// data: {json}
    /// 
    /// Event types:
    /// - snapshot: Initial state on connect
    /// - workout_pr: New personal record
    /// - new_workout: Workout completed
    /// - github_commit: New commit pushed
    /// - notion_task: Task created/updated/completed
    /// - system_status: Connection/sync status
    /// </remarks>
    [HttpGet("stream")]
    [Produces("text/event-stream")]
    public async Task StreamEvents(CancellationToken cancellationToken)
    {
        var clientId = Guid.NewGuid().ToString("N")[..8];
        _logger.LogInformation("🔗 SSE client {ClientId} connected", clientId);

        Response.ContentType = "text/event-stream";
        Response.Headers.Append("Cache-Control", "no-cache");
        Response.Headers.Append("Connection", "keep-alive");
        Response.Headers.Append("X-Accel-Buffering", "no"); // Disable nginx buffering

        try
        {
            // 1. Send initial snapshot with lastSynced timestamp
            await SendSnapshotAsync(cancellationToken);
            
            // 2. Send connected event with lastSynced info
            var lastSynced = GetMostRecentSyncTime();
            await SendEventAsync("connected", new 
            { 
                clientId, 
                subscriberCount = _eventChannel.SubscriberCount + 1,
                lastSynced = lastSynced?.ToString("o"),
                serverTime = DateTime.UtcNow.ToString("o")
            }, cancellationToken);

            // 3. Stream events from EventChannel
            await foreach (var dashboardEvent in _eventChannel.SubscribeAsync(cancellationToken))
            {
                await SendEventAsync(dashboardEvent.EventType, dashboardEvent, cancellationToken);
            }
        }
        catch (OperationCanceledException)
        {
            // Client disconnected - this is normal
            _logger.LogInformation("🔌 SSE client {ClientId} disconnected", clientId);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "❌ SSE error for client {ClientId}", clientId);
            throw;
        }
    }

    /// <summary>
    /// GET endpoint to retrieve current dashboard snapshot without SSE streaming.
    /// Useful for initial page load or when SSE is not supported.
    /// </summary>
    [HttpGet("snapshot")]
    [Produces("application/json")]
    public ActionResult<DashboardSnapshot> GetSnapshot()
    {
        var snapshot = _dashboardCache.GetSnapshot();
        return Ok(snapshot);
    }

    /// <summary>
    /// GET endpoint to check SSE connection health and subscriber count.
    /// </summary>
    [HttpGet("health")]
    [Produces("application/json")]
    public ActionResult GetHealth()
    {
        return Ok(new
        {
            Status = "healthy",
            SubscriberCount = _eventChannel.SubscriberCount,
            CacheState = new
            {
                HasGymStatus = _dashboardCache.GymStatus != null,
                HasGitHubData = _dashboardCache.GitHubData != null,
                HasGtdMetrics = _dashboardCache.GtdMetrics != null,
                RecentEventCount = _dashboardCache.RecentEvents.Count,
                LastHevySync = _dashboardCache.LastHevySync,
                LastGitHubSync = _dashboardCache.LastGitHubSync,
                LastNotionSync = _dashboardCache.LastNotionSync
            },
            Timestamp = DateTime.UtcNow
        });
    }

    /// <summary>
    /// Send the initial dashboard snapshot to new SSE clients.
    /// </summary>
    private async Task SendSnapshotAsync(CancellationToken cancellationToken)
    {
        var snapshot = _dashboardCache.GetSnapshot();
        
        _logger.LogDebug("Sending snapshot: GymStatus={HasGym}, GitHub={HasGitHub}, Events={EventCount}",
            snapshot.GymStatus != null, snapshot.GitHubData != null, snapshot.RecentEvents.Count);
        
        await SendEventAsync("snapshot", snapshot, cancellationToken);
        
        // Also send any cached recent events so client sees recent activity
        foreach (var recentEvent in snapshot.RecentEvents)
        {
            await SendEventAsync(recentEvent.EventType, recentEvent, cancellationToken);
        }
    }

    /// <summary>
    /// Format and send a single SSE event to the response stream.
    /// </summary>
    private async Task SendEventAsync<T>(string eventType, T data, CancellationToken cancellationToken)
    {
        var json = JsonSerializer.Serialize(data, JsonOptions);
        
        // SSE format: event: type\ndata: json\n\n
        var sseMessage = $"event: {eventType}\ndata: {json}\n\n";
        
        await Response.WriteAsync(sseMessage, cancellationToken);
        await Response.Body.FlushAsync(cancellationToken);
    }
    
    /// <summary>
    /// Get the most recent sync time across all sources
    /// </summary>
    private DateTime? GetMostRecentSyncTime()
    {
        var syncTimes = new[]
        {
            _dashboardCache.LastHevySync,
            _dashboardCache.LastGitHubSync,
            _dashboardCache.LastNotionSync
        };
        
        return syncTimes.Where(t => t.HasValue).Max();
    }
}
