using System.Text.Json;
using LogicCommandCenter.Api.Hubs;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;

namespace LogicCommandCenter.Api.Controllers;

/// <summary>
/// Webhook controller for Notion automation triggers.
/// Receives page update events and publishes them to the EventChannel.
/// </summary>
[ApiController]
[Route("api/webhook/notion")]
public class NotionWebhookController : ControllerBase
{
    private readonly INotionService _notionService;
    private readonly INotionSyncService _notionSyncService;
    private readonly IEventChannel _eventChannel;
    private readonly IDashboardCache _dashboardCache;
    private readonly IGtdService _gtdService;
    private readonly IHubContext<SystemHealthHub> _hubContext;
    private readonly ILogger<NotionWebhookController> _logger;

    public NotionWebhookController(
        INotionService notionService,
        INotionSyncService notionSyncService,
        IEventChannel eventChannel,
        IDashboardCache dashboardCache,
        IGtdService gtdService,
        IHubContext<SystemHealthHub> hubContext,
        ILogger<NotionWebhookController> logger)
    {
        _notionService = notionService;
        _notionSyncService = notionSyncService;
        _eventChannel = eventChannel;
        _dashboardCache = dashboardCache;
        _gtdService = gtdService;
        _hubContext = hubContext;
        _logger = logger;
    }

    // Next Actions database ID - only process webhooks from this database
    private const string NextActionsDatabaseId = "26d4cb0e-9b80-8071-989e-fdd0cd738fe9";

    /// <summary>
    /// Receive Notion webhook for page updates.
    /// Processes the update, syncs to database, updates cache, and publishes event.
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> ReceiveWebhook([FromBody] JsonElement rawPayload)
    {
        var rawText = rawPayload.GetRawText();

        // 1. Log the raw payload so you can copy the verification token from your server logs!
        _logger.LogInformation("RAW NOTION PAYLOAD: {Payload}", rawText);

        // 2. Deserialize into your standard model
        var payload = JsonSerializer.Deserialize<NotionWebhookPayload>(rawText, new JsonSerializerOptions
        {
            PropertyNameCaseInsensitive = true
        });

        // 3. Gracefully handle the verification ping without throwing a 400 error
        if (payload?.Entity == null || string.IsNullOrEmpty(payload.Entity.Id))
        {
            _logger.LogInformation("Received non-entity payload (likely verification). Returning 200 OK.");
            return Ok(new { message = "Webhook verification received" });
        }

        var pageId = payload.Entity.Id;
        var parentId = payload.Data?.Parent?.Id;

        _logger.LogInformation("📋 Received Notion webhook for page {PageId}, type: {Type}, parent: {ParentId}",
            pageId, payload.Type, parentId ?? "unknown");

        // Only process webhooks from Next Actions database
        if (parentId != NextActionsDatabaseId)
        {
            _logger.LogDebug("📋 Ignoring webhook - not from Next Actions database");
            return Ok(new { message = "Ignored", reason = "Not from Next Actions database" });
        }

        try
        {
            // 1. Fetch full page properties
            var page = await _notionService.GetPageAsync(pageId);

            // 2. Sync to local database
            await _notionSyncService.SyncPageAsync(page);

            // 3. Extract task info for event publishing
            var taskInfo = ExtractTaskInfo(page);

            // 4. Publish event to EventChannel for SSE subscribers
            if (taskInfo != null)
            {
                _logger.LogInformation("📋 Publishing NotionTaskEvent: {Action} - {Title}",
                    taskInfo.Action, taskInfo.Title);

                var taskEvent = new NotionTaskEvent
                {
                    TaskId = page.Id ?? "",
                    TaskTitle = taskInfo.Title,
                    Status = taskInfo.Status,
                    ProjectName = taskInfo.ProjectName,
                    Action = taskInfo.Action
                };

                await _eventChannel.PublishAsync(taskEvent);

                // Broadcast task event via SignalR
                await _hubContext.Clients.All.SendAsync("ReceiveTaskEvent", taskEvent);

                // 5. Add to dashboard cache
                _dashboardCache.AddEvent(taskEvent);
            }

            // 6. Update GTD metrics in cache
            await RefreshGtdMetricsAsync();

            // 7. Update Project metrics in cache
            await RefreshProjectMetricsAsync();

            // 8. Update sync timestamp
            _dashboardCache.UpdateSyncTimestamp("notion");

            return Ok(new
            {
                message = "Processed",
                pageId = page.Id,
                action = taskInfo?.Action.ToString()
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "❌ Error processing Notion webhook");

            // Publish error event
            await _eventChannel.PublishAsync(new SystemStatusEvent
            {
                Source = "notion",
                StatusType = SystemStatusType.Error,
                Details = $"Webhook processing failed: {ex.Message}"
            });

            return StatusCode(500, "Internal server error");
        }
    }

    /// <summary>
    /// Manual trigger to refresh GTD metrics and sync status.
    /// Useful for testing and manual cache refresh.
    /// </summary>
    [HttpPost("refresh")]
    public async Task<IActionResult> RefreshMetrics()
    {
        try
        {
            await RefreshGtdMetricsAsync();
            await RefreshProjectMetricsAsync();
            _dashboardCache.UpdateSyncTimestamp("notion");

            await _eventChannel.PublishAsync(new SystemStatusEvent
            {
                Source = "notion",
                StatusType = SystemStatusType.Connected,
                Details = "Manual refresh completed"
            });

            return Ok(new
            {
                message = "Refreshed",
                gtdMetrics = _dashboardCache.GtdMetrics,
                projectMetrics = _dashboardCache.ProjectMetrics
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error refreshing metrics");
            return StatusCode(500, "Internal server error");
        }
    }

    /// <summary>
    /// Extract task information from Notion page properties.
    /// </summary>
    private TaskInfo? ExtractTaskInfo(NotionPage page)
    {
        if (page.Properties == null)
        {
            return null;
        }

        // Extract title
        var title = "Untitled";
        if (page.Properties.TryGetValue("Task", out var taskProp) && taskProp.Title != null)
        {
            title = string.Join("", taskProp.Title.Select(t => t.PlainText));
        }
        else if (page.Properties.TryGetValue("Name", out var nameProp) && nameProp.Title != null)
        {
            title = string.Join("", nameProp.Title.Select(t => t.PlainText));
        }

        // Extract status
        var status = "Unknown";
        if (page.Properties.TryGetValue("Status", out var statusProp) && statusProp.Status != null)
        {
            status = statusProp.Status.Name ?? "Unknown";
        }

        // Determine action based on status
        var action = DetermineAction(status, page);

        // Extract project (if available)
        string? projectName = null;
        if (page.Properties.TryGetValue("Project", out var projectProp))
        {
            // Handle different property types
            if (projectProp.Formula?.String != null)
            {
                projectName = projectProp.Formula.String;
            }
        }

        return new TaskInfo
        {
            Title = title,
            Status = status,
            ProjectName = projectName,
            Action = action
        };
    }

    /// <summary>
    /// Determine the action type based on task status.
    /// </summary>
    private static NotionTaskAction DetermineAction(string status, NotionPage page)
    {
        var normalizedStatus = status.ToLowerInvariant();

        // Check for completion
        if (normalizedStatus.Contains("done") || normalizedStatus.Contains("complete"))
        {
            return NotionTaskAction.Completed;
        }

        // Check if recently created (within last minute)
        var timeSinceCreation = DateTime.UtcNow - page.CreatedTime;
        if (timeSinceCreation.TotalMinutes < 1)
        {
            return NotionTaskAction.Created;
        }

        // Default to updated
        return NotionTaskAction.Updated;
    }

    /// <summary>
    /// Refresh GTD metrics from the database and update cache.
    /// </summary>
    private async Task RefreshGtdMetricsAsync()
    {
        try
        {
            var metrics = await _gtdService.GetGtdMetricsAsync();
            _dashboardCache.UpdateGtdMetrics(metrics);

            // Broadcast full GTD metrics via SignalR (includes velocity, completed, total)
            await _hubContext.Clients.All.SendAsync("ReceiveGtdMetrics", metrics);

            _logger.LogDebug("Refreshed GTD metrics: TasksToday={TasksToday}, InProgress={InProgress}, Velocity={Velocity}",
                metrics.TasksDueToday, metrics.InProgressCount, metrics.AverageVelocity);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to refresh GTD metrics");
        }
    }

    /// <summary>
    /// Refresh Project metrics from the database and update cache.
    /// </summary>
    private async Task RefreshProjectMetricsAsync()
    {
        try
        {
            var metrics = await _gtdService.GetProjectMetricsAsync();
            _dashboardCache.UpdateProjectMetrics(metrics);

            // Broadcast ProjectMetrics update via SignalR
            await _hubContext.Clients.All.SendAsync("ReceiveProjectMetrics", metrics);

            _logger.LogDebug("Refreshed Project metrics: ActiveProjects={Active}", metrics.ActiveProjects);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to refresh Project metrics");
        }
    }

    /// <summary>
    /// Internal class to hold extracted task information.
    /// </summary>
    private class TaskInfo
    {
        public string Title { get; init; } = "";
        public string Status { get; init; } = "";
        public string? ProjectName { get; init; }
        public NotionTaskAction Action { get; init; }
    }
}
