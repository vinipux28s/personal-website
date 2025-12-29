using LogicCommandCenter.Api.Hubs;
using LogicCommandCenter.Api.Services;
using Microsoft.AspNetCore.SignalR;

namespace LogicCommandCenter.Api.BackgroundServices;

/// <summary>
/// Background service that periodically fetches GitHub commit stats
/// </summary>
public class GitHubBackgroundService : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<GitHubBackgroundService> _logger;
    private readonly TimeSpan _checkInterval = TimeSpan.FromMinutes(30); // Check every 30 mins

    public GitHubBackgroundService(IServiceProvider serviceProvider, ILogger<GitHubBackgroundService> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("GitHub Background Service is starting.");

        // Initial delay to let other services start
        await Task.Delay(TimeSpan.FromSeconds(10), stoppingToken);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = _serviceProvider.CreateScope();
                var gitHubService = scope.ServiceProvider.GetRequiredService<IGitHubService>();
                var hubContext = scope.ServiceProvider.GetRequiredService<IHubContext<SystemHealthHub>>();

                var commitStats = await gitHubService.GetCommitStatsAsync();
                
                _logger.LogInformation("Fetched GitHub stats: Commits={Commits}, Trend={Trend}", 
                    commitStats.TotalCommits, commitStats.Trend);

                // Broadcast to connected clients
                await hubContext.Clients.All.SendAsync("ReceiveGitHubStats", commitStats, cancellationToken: stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in GitHub Background Service");
            }

            await Task.Delay(_checkInterval, stoppingToken);
        }
    }
}
