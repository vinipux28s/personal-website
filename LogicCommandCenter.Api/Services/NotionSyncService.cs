using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Hubs;
using LogicCommandCenter.Api.Models;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Npgsql;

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
                
                // Get all NotionIds that we're about to sync
                var activeNotionIds = pages.Select(p => p.Id).Where(id => id != null).ToHashSet();
                
                // Remove tasks that are no longer active (not in the current sync set)
                var staleTasks = await context.Tasks
                    .Where(t => !activeNotionIds.Contains(t.NotionId))
                    .ToListAsync();
                
                if (staleTasks.Any())
                {
                    _logger.LogInformation("Removing {Count} stale tasks from database.", staleTasks.Count);
                    context.Tasks.RemoveRange(staleTasks);
                }
                
                foreach (var page in pages)
                {
                    await UpsertTaskAsync(context, page);
                }

                await context.SaveChangesAsync();
            }

            await BroadcastUpdatesAsync();
            _logger.LogInformation("Full Notion sync completed.");
        }
        catch (DbUpdateException dbEx) when (dbEx.InnerException is PostgresException pgEx && pgEx.SqlState == "22P05")
        {
            _logger.LogError(dbEx, "Database encoding error detected. The database likely uses WIN1252 instead of UTF8. Please recreate the database with UTF8 encoding.");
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
        var projectName = ExtractProjectName(page);
        var projectCreatedAt = ExtractProjectCreatedAt(page);
        var assignmentCount = ExtractAssignmentCount(page);
        var completedCount = ExtractCompletedCount(page);
        var show = ExtractShow(page);

        if (existingTask != null)
        {
            existingTask.Title = title;
            existingTask.Status = status;
            existingTask.LastEdited = page.LastEditedTime;
            existingTask.DueDate = dueDate;
            existingTask.ProjectName = projectName;
            existingTask.ProjectCreatedAt = projectCreatedAt;
            existingTask.AssignmentCount = assignmentCount;
            existingTask.CompletedCount = completedCount;
            existingTask.Show = show;
            context.Tasks.Update(existingTask);
        }
        else
        {
            var newTask = new TodoTask
            {
                NotionId = page.Id ?? string.Empty,
                Title = title,
                Status = status,
                LastEdited = page.LastEditedTime,
                DueDate = dueDate,
                ProjectName = projectName,
                ProjectCreatedAt = projectCreatedAt,
                AssignmentCount = assignmentCount,
                CompletedCount = completedCount,
                Show = show
            };
            await context.Tasks.AddAsync(newTask);
        }
    }

    private int ExtractAssignmentCount(NotionPage page)
    {
        if (page.Properties == null || !page.Properties.TryGetValue("Site_Assignment_Count", out var prop))
            return 0;

        // Site_Assignment_Count is a formula returning a number
        if (prop.Formula?.Number != null)
        {
            return (int)prop.Formula.Number.Value;
        }

        return 0;
    }

    private int ExtractCompletedCount(NotionPage page)
    {
        if (page.Properties == null || !page.Properties.TryGetValue("Site_Completed_Count", out var prop))
            return 0;

        // Site_Completed_Count is a formula returning a number
        if (prop.Formula?.Number != null)
        {
            return (int)prop.Formula.Number.Value;
        }

        return 0;
    }

    private bool ExtractShow(NotionPage page)
    {
        if (page.Properties == null || !page.Properties.TryGetValue("show", out var prop))
            return false;

        // show is a formula returning a boolean
        if (prop.Formula?.Boolean != null)
        {
            return prop.Formula.Boolean.Value;
        }

        return false;
    }

    private string ExtractTitle(NotionPage page)
    {
        if (page.Properties != null && page.Properties.TryGetValue("Name", out var prop) && prop.Title != null && prop.Title.Count > 0)
        {
            return prop.Title[0].PlainText ?? "Untitled";
        }
        // Fallback for different property names if "Name" isn't the title
        if (page.Properties != null)
        {
            foreach (var p in page.Properties.Values)
            {
                if (p.Type == "title" && p.Title != null && p.Title.Count > 0)
                {
                    return p.Title[0].PlainText ?? "Untitled";
                }
            }
        }
        return "Untitled";
    }

    private string ExtractStatus(NotionPage page)
    {
        if (page.Properties == null) return "Unknown";

        // Try "isDone" formula first
        if (page.Properties.TryGetValue("isDone", out var isDoneProp) && isDoneProp.Formula != null && isDoneProp.Formula.Boolean.HasValue)
        {
            return isDoneProp.Formula.Boolean.Value ? "Done" : "Todo";
        }

        if (page.Properties.TryGetValue("Status", out var prop) && prop.Status != null)
        {
            return prop.Status.Name ?? "Unknown";
        }
        return "Unknown";
    }

    private string ExtractProjectName(NotionPage page)
    {
        if (page.Properties != null && page.Properties.TryGetValue("Site_Project_Name", out var prop) && prop.Formula != null)
        {
            return prop.Formula.String ?? string.Empty;
        }
        return string.Empty;
    }

    private DateTime? ExtractProjectCreatedAt(NotionPage page)
    {
        if (page.Properties == null || !page.Properties.TryGetValue("Site_Project_Created_At", out var prop))
            return null;

        // Site_Project_Created_At is a formula returning a date string
        // Format example: "@December 14, 2025 3:05 PM (GMT+2)" or just a date
        if (prop.Formula?.String != null)
        {
            var dateStr = prop.Formula.String.Trim().TrimStart('@');
            
            // Remove timezone suffix in parentheses if present
            var tzIndex = dateStr.LastIndexOf('(');
            if (tzIndex > 0)
            {
                dateStr = dateStr.Substring(0, tzIndex).Trim();
            }

            if (DateTime.TryParse(dateStr, out var date))
            {
                return DateTime.SpecifyKind(date, DateTimeKind.Utc);
            }
        }
        // Fallback: Handle Date property type
        else if (prop.Date?.Start != null)
        {
            if (DateTime.TryParse(prop.Date.Start, out var date))
            {
                return DateTime.SpecifyKind(date, DateTimeKind.Utc);
            }
        }

        return null;
    }

    private DateTime? ExtractLastCompleted(NotionPage page)
    {
        // Deprecated in favor of ExtractCompletionHistory, but kept for fallback if needed
        if (page.Properties != null && page.Properties.TryGetValue("Site_Last_Completed", out var prop) && prop.Formula != null && !string.IsNullOrEmpty(prop.Formula.String))
        {
            if (DateTime.TryParse(prop.Formula.String, out var date))
            {
                return date;
            }
        }
        return null;
    }

    private DateTime? ExtractDate(NotionPage page)
    {
        if (page.Properties != null && page.Properties.TryGetValue("Date", out var prop) && prop.Date != null)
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
        // Calculate velocity from local DB
        double velocity = 0;
        using (var scope = _scopeFactory.CreateScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<LogicCommandCenterContext>();
            
            // Sum all completed counts (represents 2-week window from Notion)
            var totalCompletedInPeriod = await context.Tasks.SumAsync(t => t.CompletedCount);
            
            // Velocity = tasks per day over the last 14 days (2 weeks)
            velocity = totalCompletedInPeriod / 14.0;
        }

        await _hubContext.Clients.All.SendAsync("ReceiveGtdVelocity", velocity);
    }
}
