using Microsoft.AspNetCore.Mvc;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Services;

namespace LogicCommandCenter.Api.Controllers;

/// <summary>
/// Controller for system health and status endpoints.
/// Returns cached data from background workers - does NOT trigger API calls or DB queries.
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Route("api/system-status")]
public class SystemStatusController : ControllerBase
{
    private readonly IDashboardCache _dashboardCache;
    private readonly ILogger<SystemStatusController> _logger;

    public SystemStatusController(
        IDashboardCache dashboardCache,
        ILogger<SystemStatusController> logger)
    {
        _dashboardCache = dashboardCache;
        _logger = logger;
    }

    /// <summary>
    /// GET /api/system-status
    /// Returns unified system health metrics from cache (no API calls).
    /// Data is populated by background workers.
    /// </summary>
    [HttpGet]
    [ProducesResponseType<SystemStatusResponse>(StatusCodes.Status200OK)]
    public ActionResult<SystemStatusResponse> GetSystemStatus()
    {
        _logger.LogDebug("Returning cached system status at {Time}", DateTime.UtcNow);

        // Get cached data - no external API calls or DB queries
        var gymStatus = _dashboardCache.GymStatus;
        var githubData = _dashboardCache.GitHubData;
        var gtdMetrics = _dashboardCache.GtdMetrics ?? new GtdMetrics();
        var projectMetrics = _dashboardCache.ProjectMetrics ?? new ProjectMetrics();

        var response = new SystemStatusResponse
        {
            Gtd = gtdMetrics,
            Gym = gymStatus ?? GetFallbackGymStatus(),
            System = GetSystemMetrics(
                githubData != null 
                    ? new CommitStats { TotalCommits = githubData.TotalCommits, Trend = githubData.CommitTrend }
                    : new CommitStats { TotalCommits = 0, Trend = "+0%" },
                projectMetrics
            ),
            Timestamp = DateTime.UtcNow
        };

        return Ok(response);
    }

    /// <summary>
    /// GET /api/system-status/gtd
    /// Returns GTD task velocity metrics from cache
    /// </summary>
    [HttpGet("gtd")]
    [ProducesResponseType<GtdMetrics>(StatusCodes.Status200OK)]
    public ActionResult<GtdMetrics> GetGtdMetrics()
    {
        var metrics = _dashboardCache.GtdMetrics ?? new GtdMetrics();
        return Ok(metrics);
    }

    /// <summary>
    /// GET /api/system-status/gym
    /// Returns gym and recovery metrics from cache (no Hevy API call)
    /// </summary>
    [HttpGet("gym")]
    [ProducesResponseType<GymStatus>(StatusCodes.Status200OK)]
    public ActionResult<GymStatus> GetGymStatus()
    {
        var status = _dashboardCache.GymStatus ?? GetFallbackGymStatus();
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
            Environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") ?? "Production",
            CacheStatus = new
            {
                HasGymData = _dashboardCache.GymStatus != null,
                HasGitHubData = _dashboardCache.GitHubData != null,
                DevelopmentProviders = _dashboardCache.DevelopmentData.Providers,
                HasGtdMetrics = _dashboardCache.GtdMetrics != null,
                LastHevySync = _dashboardCache.LastHevySync,
                LastGitHubSync = _dashboardCache.LastGitHubSync,
                LastNotionSync = _dashboardCache.LastNotionSync
            }
        });
    }

    /// <summary>
    /// GET /api/system-status/github
    /// Returns GitHub dashboard data from cache (no GitHub API call)
    /// </summary>
    [HttpGet("github")]
    [ProducesResponseType<GitHubDashboard>(StatusCodes.Status200OK)]
    public ActionResult<GitHubDashboard> GetGitHubDashboard()
    {
        var cachedData = _dashboardCache.GitHubData;
        
        if (cachedData == null)
        {
            return Ok(GetFallbackGitHubDashboard());
        }

        // Convert cached data to GitHubDashboard format
        var dashboard = new GitHubDashboard
        {
            CommitStats = new CommitStats 
            { 
                TotalCommits = cachedData.TotalCommits, 
                Trend = cachedData.CommitTrend 
            },
            CodingStreak = new CodingStreak
            {
                CurrentStreak = cachedData.CurrentStreak,
                LongestStreak = cachedData.LongestStreak,
                RecentContributions = cachedData.RecentContributions
            },
            BuildStatuses = cachedData.BuildStatuses,
            RecentActivities = cachedData.RecentActivities
        };

        return Ok(dashboard);
    }

    [HttpGet("development")]
    [ProducesResponseType<DevelopmentDashboard>(StatusCodes.Status200OK)]
    public ActionResult<DevelopmentDashboard> GetDevelopmentDashboard() => Ok(_dashboardCache.DevelopmentData);

    private static GymStatus GetFallbackGymStatus()
    {
        return new GymStatus
        {
            CurrentStreak = 0,
            SleepQuality = 0,
            RecoveryPercentage = 0,
            Status = "No data yet",
            TotalMinutesThisMonth = 0,
            AverageSessionMinutes = 0,
            RecentPRs = new List<PersonalRecord>()
        };
    }

    private static GitHubDashboard GetFallbackGitHubDashboard()
    {
        return new GitHubDashboard
        {
            CommitStats = new CommitStats { TotalCommits = 0, Trend = "+0%" },
            CodingStreak = new CodingStreak
            {
                CurrentStreak = 0,
                LongestStreak = 0,
                RecentContributions = new List<ContributionDay>()
            },
            BuildStatuses = new List<BuildStatus>(),
            RecentActivities = new List<RecentActivity>()
        };
    }

    private static SystemMetrics GetSystemMetrics(CommitStats commitStats, ProjectMetrics projectMetrics)
    {
        return new SystemMetrics
        {
            ActiveProjects = projectMetrics.ActiveProjects,
            CodeCommits = commitStats.TotalCommits,
            UptimePercentage = 99.9,
            CommitTrend = commitStats.Trend
        };
    }
}
