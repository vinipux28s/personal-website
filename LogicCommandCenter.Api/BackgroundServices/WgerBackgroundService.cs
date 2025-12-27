using LogicCommandCenter.Api.Hubs;
using LogicCommandCenter.Api.Services;
using LogicCommandCenter.Api.Models;
using Microsoft.AspNetCore.SignalR;

namespace LogicCommandCenter.Api.BackgroundServices;

public class WgerBackgroundService : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<WgerBackgroundService> _logger;
    private readonly TimeSpan _checkInterval = TimeSpan.FromMinutes(15); // Check every 15 mins

    public WgerBackgroundService(IServiceProvider serviceProvider, ILogger<WgerBackgroundService> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("Wger Background Service is starting.");

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using (var scope = _serviceProvider.CreateScope())
                {
                    var gymService = scope.ServiceProvider.GetRequiredService<IGymService>();
                    var hubContext = scope.ServiceProvider.GetRequiredService<IHubContext<SystemHealthHub>>();

                    var gymStatus = await gymService.GetGymStatusAsync();
                    
                    _logger.LogInformation("Broadcasting system status: Recovery={Recovery}, Streak={Streak}", 
                        gymStatus.Status, gymStatus.CurrentStreak);

                    var systemStatus = new SystemStatusResponse
                    {
                        Gym = gymStatus,
                        Timestamp = DateTime.UtcNow
                    };

                    await hubContext.Clients.All.SendAsync("ReceiveSystemStatus", systemStatus, cancellationToken: stoppingToken);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in Wger Background Service");
            }

            await Task.Delay(_checkInterval, stoppingToken);
        }
    }
}
