using LogicCommandCenter.Api.Hubs;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;

namespace LogicCommandCenter.Api.Controllers;

[ApiController]
[Route("api/webhook/notion")]
public class NotionWebhookController : ControllerBase
{
    private readonly INotionService _notionService;
    private readonly INotionSyncService _notionSyncService;
    private readonly ILogger<NotionWebhookController> _logger;

    public NotionWebhookController(
        INotionService notionService, 
        INotionSyncService notionSyncService,
        ILogger<NotionWebhookController> logger)
    {
        _notionService = notionService;
        _notionSyncService = notionSyncService;
        _logger = logger;
    }

    [HttpPost]
    public async Task<IActionResult> ReceiveWebhook([FromBody] NotionWebhookPayload payload)
    {
        if (payload?.Data == null || string.IsNullOrEmpty(payload.Data.Id))
        {
            return BadRequest("Invalid payload");
        }

        _logger.LogInformation("Received Notion webhook for page {PageId}", payload.Data.Id);

        try
        {
            // 1. Fetch full page properties
            var page = await _notionService.GetPageAsync(payload.Data.Id);
            
            // 2. Sync to local database
            await _notionSyncService.SyncPageAsync(page);
            
            return Ok(new { message = "Processed", pageId = page.Id });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing Notion webhook");
            return StatusCode(500, "Internal server error");
        }
    }
}
