using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace LogicCommandCenter.Api.Services;

/// <summary>
/// Interface for GTD (Getting Things Done) task tracking service
/// </summary>
public interface IGtdService
{
    Task<GtdMetrics> GetGtdMetricsAsync();
    Task<double> CalculateVelocityAsync();
    Task<ProjectMetrics> GetProjectMetricsAsync();
}

/// <summary>
/// Service for GTD task velocity tracking using local database synced from Notion
/// </summary>
public class GtdService : IGtdService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<GtdService> _logger;

    public GtdService(
        IServiceScopeFactory scopeFactory,
        ILogger<GtdService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    public async Task<GtdMetrics> GetGtdMetricsAsync()
    {
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<LogicCommandCenterContext>();

            var fourteenDaysAgo = DateTime.UtcNow.AddDays(-14);

            // Get all tasks from local database
            var tasks = await context.Tasks.ToListAsync();

            // Total tasks = all tasks in db (active or with completion history)
            var totalTasks = tasks.Count;

            // Count completed tasks in last 14 days from CompletionHistory
            var completedInPeriod = 0;
            foreach (var task in tasks)
            {
                if (task.CompletionHistory != null)
                {
                    completedInPeriod += task.CompletionHistory.Count(d => d >= fourteenDaysAgo);
                }
            }

            // Velocity = tasks completed per day over 14 days
            var velocity = completedInPeriod / 14.0;

            return new GtdMetrics
            {
                TasksCompleted = completedInPeriod,
                TotalTasks = totalTasks,
                AverageVelocity = Math.Round(velocity, 1),
                SyncStatus = "Active",
                LastSync = DateTime.UtcNow
            };
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to fetch GTD metrics from database");
            return GetFallbackMetrics();
        }
    }

    public async Task<double> CalculateVelocityAsync()
    {
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<LogicCommandCenterContext>();

            var fourteenDaysAgo = DateTime.UtcNow.AddDays(-14);

            // Fetch tasks with completion history
            var tasksWithHistory = await context.Tasks
                .Where(t => t.CompletionHistory != null)
                .Select(t => t.CompletionHistory)
                .ToListAsync();

            var completedInPeriod = 0;
            foreach (var history in tasksWithHistory)
            {
                if (history != null)
                {
                    completedInPeriod += history.Count(d => d >= fourteenDaysAgo);
                }
            }

            return Math.Round(completedInPeriod / 14.0, 1);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to calculate velocity from database");
            return 0;
        }
    }

    public async Task<ProjectMetrics> GetProjectMetricsAsync()
    {
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<LogicCommandCenterContext>();

            var now = DateTime.UtcNow;
            var startOfThisMonth = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
            var startOfLastMonth = startOfThisMonth.AddMonths(-1);

            // Get all tasks with project names
            var tasks = await context.Tasks
                .Where(t => !string.IsNullOrEmpty(t.ProjectName))
                .Select(t => new { t.ProjectName, t.LastEdited })
                .ToListAsync();

            // Count distinct active projects (all unique project names)
            var activeProjects = tasks
                .Select(t => t.ProjectName)
                .Distinct()
                .Count();

            // Projects that first appeared this month
            var projectsByFirstSeen = tasks
                .GroupBy(t => t.ProjectName)
                .Select(g => new { ProjectName = g.Key, FirstSeen = g.Min(t => t.LastEdited) })
                .ToList();

            var newThisMonth = projectsByFirstSeen.Count(p => p.FirstSeen >= startOfThisMonth);
            var newLastMonth = projectsByFirstSeen.Count(p => p.FirstSeen >= startOfLastMonth && p.FirstSeen < startOfThisMonth);

            return new ProjectMetrics
            {
                ActiveProjects = activeProjects,
                NewThisMonth = newThisMonth,
                NewLastMonth = newLastMonth
            };
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to fetch project metrics from database");
            return new ProjectMetrics { ActiveProjects = 0, NewThisMonth = 0, NewLastMonth = 0 };
        }
    }

    private static GtdMetrics GetFallbackMetrics()
    {
        return new GtdMetrics
        {
            TasksCompleted = 0,
            TotalTasks = 0,
            AverageVelocity = 0,
            SyncStatus = "Error",
            LastSync = DateTime.UtcNow
        };
    }
}
