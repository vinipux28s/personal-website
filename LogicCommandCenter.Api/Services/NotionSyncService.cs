using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Hubs;
using LogicCommandCenter.Api.Models;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace LogicCommandCenter.Api.Services;

public interface INotionSyncService
{
    Task SyncAllTasksAsync();
    Task SyncPageAsync(NotionPage page);
}

public class NotionSyncService : INotionSyncService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly INotionService _notionService;
    private readonly IHubContext<SystemHealthHub> _hubContext;
    private readonly IConfiguration _configuration;
    private readonly ILogger<NotionSyncService> _logger;

    public NotionSyncService(
        IServiceScopeFactory scopeFactory,
        INotionService notionService,
        IHubContext<SystemHealthHub> hubContext,
        IConfiguration configuration,
        ILogger<NotionSyncService> logger)
    {
        _scopeFactory = scopeFactory;
        _notionService = notionService;
        _hubContext = hubContext;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task SyncAllTasksAsync()
    {
        _logger.LogInformation("Starting full Notion sync...");
        var databaseId = _configuration["Notion:TaskDatabaseId"];
        if (string.IsNullOrEmpty(databaseId))
        {
            _logger.LogError("Notion TaskDatabaseId is not configured.");
            return;
        }

        try
        {
            var pages = await _notionService.GetDatabaseTasksAsync(databaseId);
            _logger.LogInformation("Fetched {Count} pages from Notion.", pages.Count);

            using (var scope = _scopeFactory.CreateScope())
            {
                var context = scope.ServiceProvider.GetRequiredService<LogicCommandCenterContext>();
                
                foreach (var page in pages)
                {
                    await UpsertTaskAsync(context, page);
                }

                await context.SaveChangesAsync();
            }

            await BroadcastUpdatesAsync();
            _logger.LogInformation("Full Notion sync completed.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error during full Notion sync.");
        }
    }

    public async Task SyncPageAsync(NotionPage page)
    {
        using (var scope = _scopeFactory.CreateScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<LogicCommandCenterContext>();
            await UpsertTaskAsync(context, page);
            await context.SaveChangesAsync();
        }
        
        await BroadcastUpdatesAsync();
    }

    private async Task UpsertTaskAsync(LogicCommandCenterContext context, NotionPage page)
    {
        var existingTask = await context.Tasks.FirstOrDefaultAsync(t => t.NotionId == page.Id);
        
        var title = ExtractTitle(page);
        var status = ExtractStatus(page);
        var dueDate = ExtractDate(page);

        if (existingTask != null)
        {
            existingTask.Title = title;
            existingTask.Status = status;
            existingTask.LastEdited = page.LastEditedTime;
            existingTask.DueDate = dueDate;
            context.Tasks.Update(existingTask);
        }
        else
        {
            var newTask = new TodoTask
            {
                NotionId = page.Id,
                Title = title,
                Status = status,
                LastEdited = page.LastEditedTime,
                DueDate = dueDate
            };
            await context.Tasks.AddAsync(newTask);
        }
    }

    private string ExtractTitle(NotionPage page)
    {
        if (page.Properties.TryGetValue("Name", out var prop) && prop.Title != null && prop.Title.Count > 0)
        {
            return prop.Title[0].PlainText;
        }
        // Fallback for different property names if "Name" isn't the title
        foreach (var p in page.Properties.Values)
        {
            if (p.Type == "title" && p.Title != null && p.Title.Count > 0)
            {
                return p.Title[0].PlainText;
            }
        }
        return "Untitled";
    }

    private string ExtractStatus(NotionPage page)
    {
        if (page.Properties.TryGetValue("Status", out var prop) && prop.Status != null)
        {
            return prop.Status.Name;
        }
        return "Unknown";
    }

    private DateTime? ExtractDate(NotionPage page)
    {
        if (page.Properties.TryGetValue("Date", out var prop) && prop.Date != null)
        {
            if (DateTime.TryParse(prop.Date.Start, out var date))
            {
                return date;
            }
        }
        return null;
    }

    private async Task BroadcastUpdatesAsync()
    {
        // In a real scenario, we might calculate velocity here
        var velocity = await _notionService.CalculateGtdVelocityAsync();
        await _hubContext.Clients.All.SendAsync("ReceiveGtdVelocity", velocity);
        
        // Also broadcast the updated task list if needed
        // await _hubContext.Clients.All.SendAsync("ReceiveTasks", ...);
    }
}
