using LogicCommandCenter.Api.Models.Blog;
using LogicCommandCenter.Api.Services.Blog;
using Microsoft.Extensions.Options;

namespace LogicCommandCenter.Api.BackgroundServices;

/// <summary>
/// Periodically polls Buffer for engagement counters on published posts.
/// Failures are logged and never bubble up to block the host process.
/// </summary>
public sealed class BlogSocialMetricsBackgroundService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IOptions<BlogOptions> _options;
    private readonly ILogger<BlogSocialMetricsBackgroundService> _logger;

    public BlogSocialMetricsBackgroundService(
        IServiceScopeFactory scopeFactory,
        IOptions<BlogOptions> options,
        ILogger<BlogSocialMetricsBackgroundService> logger)
    {
        _scopeFactory = scopeFactory;
        _options = options;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var interval = TimeSpan.FromMinutes(Math.Max(5, _options.Value.SocialMetrics.PollIntervalMinutes));
        _logger.LogInformation("Blog social metrics poller starting interval={IntervalMinutes}m", interval.TotalMinutes);

        await Task.Delay(TimeSpan.FromSeconds(20), stoppingToken);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var orchestrator = scope.ServiceProvider.GetRequiredService<IBlogPublishOrchestrator>();
                await orchestrator.SyncMetricsForPublishedPostsAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Blog social metrics poll cycle failed");
            }

            try
            {
                await Task.Delay(interval, stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
        }

        _logger.LogInformation("Blog social metrics poller stopped");
    }
}
