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
    private readonly IHubContext<SystemHealthHub> _hubContext;
    private readonly ILogger<NotionWebhookController> _logger;

    public NotionWebhookController(
        INotionService notionService, 
        IHubContext<SystemHealthHub> hubContext,
        ILogger<NotionWebhookController> logger)
    {
        _notionService = notionService;
        _hubContext = hubContext;
        _logger = logger;
    }

    [HttpPost]
    public async Task<IActionResult> ReceiveWebhook([FromBody] NotionWebhookPayload payload)
    {
        if (payload?.Data == null)
        {
            return BadRequest("Invalid payload");
        }

        _logger.LogInformation("Received Notion webhook for page {PageId}", payload.Data.Id);

        try
        {
            // 1. Fetch full page properties
            var page = await _notionService.GetPageAsync(payload.Data.Id);
            
            // 2. Calculate GTD Velocity (mocked or real logic)
            var velocity = await _notionService.CalculateGtdVelocityAsync();
            
            // 3. Broadcast updates
            await _hubContext.Clients.All.SendAsync("ReceiveGtdVelocity", velocity);
            
            return Ok(new { message = "Processed", pageId = page.Id, velocity });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing Notion webhook");
            return StatusCode(500, "Internal server error");
        }
    }
}
