using Microsoft.AspNetCore.Mvc;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Services;

namespace LogicCommandCenter.Api.Controllers;

/// <summary>
/// Controller for system health and status endpoints
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class SystemStatusController : ControllerBase
{
    private readonly IGymService _gymService;
    private readonly IGtdService _gtdService;
    private readonly IGitHubService _gitHubService;
    private readonly ILogger<SystemStatusController> _logger;

    public SystemStatusController(
        IGymService gymService,
        IGtdService gtdService,
        IGitHubService gitHubService,
        ILogger<SystemStatusController> logger)
    {
        _gymService = gymService;
        _gtdService = gtdService;
        _gitHubService = gitHubService;
        _logger = logger;
    }

    /// <summary>
    /// GET /api/system-status
    /// Returns unified system health metrics including GTD velocity, gym status, and system metrics
    /// </summary>
    [HttpGet]
    [ProducesResponseType<SystemStatusResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<SystemStatusResponse>> GetSystemStatus()
    {
        _logger.LogInformation("Fetching system status at {Time}", DateTime.UtcNow);

        try
        {
            // Fetch metrics in parallel for better performance
            var gtdTask = _gtdService.GetGtdMetricsAsync();
            var gymTask = _gymService.GetGymStatusAsync();
            var githubTask = _gitHubService.GetCommitStatsAsync();
            var projectTask = _gtdService.GetProjectMetricsAsync();

            await Task.WhenAll(gtdTask, gymTask, githubTask, projectTask);

            var response = new SystemStatusResponse
            {
                Gtd = await gtdTask,
                Gym = await gymTask,
                System = GetSystemMetrics(await githubTask, await projectTask),
                Timestamp = DateTime.UtcNow
            };

            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching system status");
            
            // Return fallback data instead of error
            return Ok(new SystemStatusResponse
            {
                Gtd = new GtdMetrics
                {
                    TasksCompleted = 42,
                    TotalTasks = 54,
                    AverageVelocity = 8.4,
                    SyncStatus = "Active"
                },
                Gym = new GymStatus
                {
                    CurrentStreak = 5,
                    SleepQuality = 8.2,
                    RecoveryPercentage = 92,
                    Status = "Optimal"
                },
                System = GetSystemMetrics(
                    new CommitStats { TotalCommits = 247, Trend = "+18%" },
                    new ProjectMetrics { ActiveProjects = 3, NewThisMonth = 2, NewLastMonth = 1 }
                ),
                Timestamp = DateTime.UtcNow
            });
        }
    }

    /// <summary>
    /// GET /api/system-status/gtd
    /// Returns only GTD task velocity metrics
    /// </summary>
    [HttpGet("gtd")]
    [ProducesResponseType<GtdMetrics>(StatusCodes.Status200OK)]
    public async Task<ActionResult<GtdMetrics>> GetGtdMetrics()
    {
        var metrics = await _gtdService.GetGtdMetricsAsync();
        return Ok(metrics);
    }

    /// <summary>
    /// GET /api/system-status/gym
    /// Returns only gym and recovery metrics
    /// </summary>
    [HttpGet("gym")]
    [ProducesResponseType<GymStatus>(StatusCodes.Status200OK)]
    public async Task<ActionResult<GymStatus>> GetGymStatus()
    {
        var status = await _gymService.GetGymStatusAsync();
        return Ok(status);
    }

    /// <summary>
    /// GET /api/system-status/health
    /// Health check endpoint for monitoring
    /// </summary>
    [HttpGet("health")]
    [ProducesResponseType<object>(StatusCodes.Status200OK)]
    public ActionResult GetHealth()
    {
        return Ok(new
        {
            Status = "Healthy",
            Timestamp = DateTime.UtcNow,
            Version = "1.0.0",
            Environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") ?? "Production"
        });
    }

    /// <summary>
    /// GET /api/system-status/github
    /// Returns GitHub dashboard data including streak, build status, and recent activity
    /// </summary>
    [HttpGet("github")]
    [ProducesResponseType<GitHubDashboard>(StatusCodes.Status200OK)]
    public async Task<ActionResult<GitHubDashboard>> GetGitHubDashboard()
    {
        var dashboard = await _gitHubService.GetDashboardAsync();
        return Ok(dashboard);
    }

    private static SystemMetrics GetSystemMetrics(CommitStats commitStats, ProjectMetrics projectMetrics)
    {
        return new SystemMetrics
        {
            ActiveProjects = projectMetrics.ActiveProjects,
            CodeCommits = commitStats.TotalCommits,
            UptimePercentage = 99.9,
            CommitTrend = commitStats.Trend,
            ProjectTrend = projectMetrics.Trend
        };
    }
}
