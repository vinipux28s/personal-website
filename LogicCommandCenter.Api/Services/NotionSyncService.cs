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
        var completionHistory = ExtractCompletionHistory(page);

        if (existingTask != null)
        {
            existingTask.Title = title;
            existingTask.Status = status;
            existingTask.LastEdited = page.LastEditedTime;
            existingTask.DueDate = dueDate;
            existingTask.ProjectName = projectName;
            existingTask.ProjectCreatedAt = projectCreatedAt;
            existingTask.CompletionHistory = completionHistory;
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
                CompletionHistory = completionHistory
            };
            await context.Tasks.AddAsync(newTask);
        }
    }

    private List<DateTime> ExtractCompletionHistory(NotionPage page)
    {
        var history = new List<DateTime>();
        if (page.Properties == null || !page.Properties.TryGetValue("Site_Completed_At", out var prop))
            return history;

        // Site_Completed_At is a formula returning a comma-separated string of dates
        // Format: "@December 14, 2025 3:05 PM (GMT+2),@December 25, 2025 2:31 PM (GMT+2)"
        if (prop.Formula?.String != null)
        {
            var dateStrings = prop.Formula.String.Split(',', StringSplitOptions.RemoveEmptyEntries);
            foreach (var dateStr in dateStrings)
            {
                // Remove the leading '@' and timezone info like "(GMT+2)"
                var cleanedDate = dateStr.Trim().TrimStart('@');
                
                // Remove timezone suffix in parentheses
                var tzIndex = cleanedDate.LastIndexOf('(');
                if (tzIndex > 0)
                {
                    cleanedDate = cleanedDate.Substring(0, tzIndex).Trim();
                }

                if (DateTime.TryParse(cleanedDate, out var date))
                {
                    history.Add(DateTime.SpecifyKind(date, DateTimeKind.Utc));
                }
            }
        }
        // Fallback: Handle Rollup if the property type changes
        else if (prop.Rollup?.Array != null)
        {
            foreach (var item in prop.Rollup.Array)
            {
                if (item.Date != null && DateTime.TryParse(item.Date.Start, out var date))
                {
                    history.Add(DateTime.SpecifyKind(date, DateTimeKind.Utc));
                }
            }
        }

        return history;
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
            // Count tasks completed in the last 14 days using the history array
            var fourteenDaysAgo = DateTime.UtcNow.AddDays(-14);
            
            // We need to fetch all tasks that have completion history and flatten it in memory 
            // because EF Core translation for arrays might be limited depending on the provider/version.
            // However, Npgsql supports array operations. Let's try to do it efficiently.
            // But since we just added the column, let's fetch relevant tasks and count in memory for simplicity and correctness first.
            
            var tasksWithHistory = await context.Tasks
                .Where(t => t.CompletionHistory != null)
                .Select(t => t.CompletionHistory)
                .ToListAsync();

            int totalCompletedInPeriod = 0;
            if (tasksWithHistory != null)
            {
                foreach (var history in tasksWithHistory)
                {
                    if (history != null)
                    {
                        totalCompletedInPeriod += history.Count(d => d >= fourteenDaysAgo);
                    }
                }
            }
            
            // Velocity = tasks per day over the last 14 days
            velocity = totalCompletedInPeriod / 14.0;
        }

        await _hubContext.Clients.All.SendAsync("ReceiveGtdVelocity", velocity);
    }
}
