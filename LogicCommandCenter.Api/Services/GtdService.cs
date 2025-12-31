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

            // Get tasks that are relevant (show=true OR assigned OR completed in the last 30 days)
            var tasks = await context.Tasks
                .Where(t => t.Show || t.AssignmentCount > 0 || t.CompletedCount > 0)
                .ToListAsync();

            // Total assignments = sum of all assignment counts
            // If Show=true but AssignmentCount=0, count as 1 assignment
            // If a task was completed but has 0 assignments, count it as at least 1 assignment
            var totalAssignments = tasks.Sum(t => 
                t.AssignmentCount > 0 ? t.AssignmentCount : 
                (t.Show || t.CompletedCount > 0 ? Math.Max(1, t.CompletedCount) : 0));

            // Total completions = sum of all completed counts (how many times tasks were completed)
            var totalCompletions = tasks.Sum(t => t.CompletedCount);

            // Velocity = tasks completed per day over 2 weeks (since counts are for 14 days)
            var velocity = totalCompletions / 14.0;

            return new GtdMetrics
            {
                TasksCompleted = totalCompletions,
                TotalTasks = totalAssignments,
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

            // Sum all completed counts (already represents 30-day window from Notion)
            var totalCompletions = await context.Tasks.SumAsync(t => t.CompletedCount);

            return Math.Round(totalCompletions / 30.0, 1);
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
            var thirtyDaysAgo = now.AddDays(-30);

            // Get all tasks with project names (non-empty ProjectName means task belongs to a project)
            var tasks = await context.Tasks
                .Where(t => !string.IsNullOrEmpty(t.ProjectName))
                .Select(t => new { t.ProjectName, t.ProjectCreatedAt })
                .ToListAsync();

            // Count distinct active projects by ProjectName
            var uniqueProjects = tasks
                .Select(t => t.ProjectName)
                .Distinct()
                .ToList();

            var activeProjects = uniqueProjects.Count;

            // Count unique projects created within the last 30 days
            // Group by ProjectName and check if the project has a creation date in the window
            var projectsCreatedLast30Days = tasks
                .Where(t => t.ProjectCreatedAt.HasValue && t.ProjectCreatedAt.Value >= thirtyDaysAgo)
                .Select(t => t.ProjectName)
                .Distinct()
                .Count();

            return new ProjectMetrics
            {
                ActiveProjects = activeProjects,
                ProjectsCreatedLast30Days = projectsCreatedLast30Days
            };
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to fetch project metrics from database");
            return new ProjectMetrics { ActiveProjects = 0, ProjectsCreatedLast30Days = 0 };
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
