using LogicCommandCenter.Api.Hubs;
using LogicCommandCenter.Api.Services;
using LogicCommandCenter.Api.Models;
using Microsoft.AspNetCore.SignalR;

namespace LogicCommandCenter.Api.BackgroundServices;

public class HevyBackgroundService : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<HevyBackgroundService> _logger;
    private readonly TimeSpan _checkInterval = TimeSpan.FromMinutes(15); // Check every 15 mins

    public HevyBackgroundService(IServiceProvider serviceProvider, ILogger<HevyBackgroundService> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("Hevy Background Service is starting.");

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
                _logger.LogError(ex, "Error in Hevy Background Service");
            }

            await Task.Delay(_checkInterval, stoppingToken);
        }
    }
}
