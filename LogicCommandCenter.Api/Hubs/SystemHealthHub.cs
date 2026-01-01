using Microsoft.AspNetCore.SignalR;
using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Hubs;

public class SystemHealthHub : Hub
{
    public async Task SendSystemStatus(SystemStatusResponse status)
    {
        await Clients.All.SendAsync("ReceiveSystemStatus", status);
    }
    
    public async Task SendGtdVelocity(double velocity)
    {
        await Clients.All.SendAsync("ReceiveGtdVelocity", velocity);
    }
    
    public async Task SendGtdMetrics(GtdMetrics metrics)
    {
        await Clients.All.SendAsync("ReceiveGtdMetrics", metrics);
    }
    
    public async Task SendProjectMetrics(ProjectMetrics metrics)
    {
        await Clients.All.SendAsync("ReceiveProjectMetrics", metrics);
    }
    
    public async Task SendTaskEvent(NotionTaskEvent taskEvent)
    {
        await Clients.All.SendAsync("ReceiveTaskEvent", taskEvent);
    }
}
