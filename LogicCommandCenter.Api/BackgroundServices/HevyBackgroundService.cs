using LogicCommandCenter.Api.Hubs;
using LogicCommandCenter.Api.Services;
using LogicCommandCenter.Api.Models;
using Microsoft.AspNetCore.SignalR;
using System.Collections.Concurrent;

namespace LogicCommandCenter.Api.BackgroundServices;

/// <summary>
/// Background service that polls Hevy API for workout updates,
/// publishes events to EventChannel, and updates the DashboardCache.
/// </summary>
public class HevyBackgroundService : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly IEventChannel _eventChannel;
    private readonly IDashboardCache _dashboardCache;
    private readonly ILogger<HevyBackgroundService> _logger;
    
    // Poll every 5 minutes for real-time updates
    private readonly TimeSpan _pollInterval = TimeSpan.FromMinutes(5);
    
    // Track seen workout IDs to prevent duplicate events (persists across polls)
    // Using ConcurrentDictionary for thread safety, value is the workout's nth_workout number
    private readonly ConcurrentDictionary<string, int> _seenWorkoutIds = new();
    
    // Track the highest nth_workout we've seen (validates sequential order)
    private int _highestNthWorkout = 0;
    
    // Track seen PR events to prevent duplicates
    private readonly ConcurrentDictionary<string, bool> _seenPRs = new();

    public HevyBackgroundService(
        IServiceProvider serviceProvider,
        IEventChannel eventChannel,
        IDashboardCache dashboardCache,
        ILogger<HevyBackgroundService> logger)
    {
        _serviceProvider = serviceProvider;
        _eventChannel = eventChannel;
        _dashboardCache = dashboardCache;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("🏋️ Hevy Sync Worker starting with {PollInterval}min poll interval", 
            _pollInterval.TotalMinutes);

        // Initial sync on startup
        await SyncHevyDataAsync(stoppingToken, isInitialSync: true);

        while (!stoppingToken.IsCancellationRequested)
        {
            await Task.Delay(_pollInterval, stoppingToken);
            
            try
            {
                await SyncHevyDataAsync(stoppingToken, isInitialSync: false);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                // Graceful shutdown
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in Hevy sync cycle");
                
                // Publish system status event for monitoring
                await _eventChannel.PublishAsync(new SystemStatusEvent
                {
                    Source = "hevy",
                    StatusType = SystemStatusType.Error,
                    Details = $"Sync failed: {ex.Message}"
                }, stoppingToken);
            }
        }
        
        _logger.LogInformation("🏋️ Hevy Sync Worker stopped");
    }

    private async Task SyncHevyDataAsync(CancellationToken stoppingToken, bool isInitialSync)
    {
        _logger.LogDebug("Starting Hevy sync cycle (initial={IsInitial})", isInitialSync);
        
        using var scope = _serviceProvider.CreateScope();
        var gymService = scope.ServiceProvider.GetRequiredService<IGymService>();
        var hubContext = scope.ServiceProvider.GetRequiredService<IHubContext<SystemHealthHub>>();

        // Fetch current gym status (includes workouts and PRs)
        var gymStatus = await gymService.GetGymStatusAsync();
        
        // Update the dashboard cache
        _dashboardCache.UpdateGymStatus(gymStatus);
        _dashboardCache.UpdateSyncTimestamp("hevy");
        
        _logger.LogInformation("Hevy sync: Streak={Streak}, Recovery={Recovery}%, Workouts={WorkoutCount}", 
            gymStatus.CurrentStreak, gymStatus.RecoveryPercentage, gymStatus.RecentWorkouts?.Count ?? 0);

        // Process workouts for new workout events
        if (gymStatus.RecentWorkouts != null)
        {
            await ProcessWorkoutsAsync(gymStatus.RecentWorkouts, isInitialSync, stoppingToken);
        }
        
        // Process PRs for PR events
        if (gymStatus.RecentPRs != null)
        {
            await ProcessPRsAsync(gymStatus.RecentPRs, isInitialSync, stoppingToken);
        }

        // Broadcast via SignalR (for existing clients)
        var systemStatus = new SystemStatusResponse
        {
            Gym = gymStatus,
            Timestamp = DateTime.UtcNow
        };
        await hubContext.Clients.All.SendAsync("ReceiveSystemStatus", systemStatus, cancellationToken: stoppingToken);
        
        // Publish sync success event
        if (!isInitialSync)
        {
            await _eventChannel.PublishAsync(new SystemStatusEvent
            {
                Source = "hevy",
                StatusType = SystemStatusType.Connected,
                Details = $"Synced {gymStatus.RecentWorkouts?.Count ?? 0} workouts"
            }, stoppingToken);
        }
    }

    private async Task ProcessWorkoutsAsync(
        List<WorkoutLog> workouts, 
        bool isInitialSync, 
        CancellationToken stoppingToken)
    {
        foreach (var workout in workouts.OrderBy(w => w.Date))
        {
            // Skip if we've already seen this workout
            if (_seenWorkoutIds.ContainsKey(workout.WorkoutId))
            {
                continue;
            }
            
            // Validate nth_workout if available (should be sequential)
            if (workout.NthWorkout.HasValue)
            {
                var nthWorkout = workout.NthWorkout.Value;
                
                if (nthWorkout <= _highestNthWorkout && _highestNthWorkout > 0)
                {
                    _logger.LogWarning(
                        "Workout {WorkoutId} has nth_workout={NthWorkout} but highest seen is {Highest}. Possible data issue.",
                        workout.WorkoutId, nthWorkout, _highestNthWorkout);
                }
                
                if (nthWorkout > _highestNthWorkout)
                {
                    _highestNthWorkout = nthWorkout;
                }
                
                _seenWorkoutIds[workout.WorkoutId] = nthWorkout;
            }
            else
            {
                _seenWorkoutIds[workout.WorkoutId] = 0; // No nth_workout available
            }
            
            // On initial sync, just populate the cache without events
            if (isInitialSync)
            {
                _logger.LogDebug("Initial sync: cached workout {WorkoutId} ({Name})", 
                    workout.WorkoutId, workout.Name);
                continue;
            }
            
            // This is a genuinely new workout - publish event!
            _logger.LogInformation("🆕 New workout detected: {WorkoutName} ({Duration}min)", 
                workout.Name, workout.DurationMinutes);
            
            await _eventChannel.PublishAsync(new NewWorkoutEvent
            {
                WorkoutId = workout.WorkoutId,
                WorkoutName = workout.Name,
                DurationMinutes = workout.DurationMinutes,
                ExerciseCount = workout.ExerciseCount,
                TotalSets = workout.TotalSets
            }, stoppingToken);
        }
    }

    private async Task ProcessPRsAsync(
        List<PersonalRecord> prs, 
        bool isInitialSync, 
        CancellationToken stoppingToken)
    {
        foreach (var pr in prs)
        {
            // Create unique key for this PR (exercise + weight + reps)
            var prKey = $"{pr.ExerciseName}_{pr.Weight}_{pr.Reps}";
            
            // Skip if we've already seen this PR
            if (_seenPRs.ContainsKey(prKey))
            {
                continue;
            }
            
            _seenPRs[prKey] = true;
            
            // On initial sync, just populate cache without events
            if (isInitialSync)
            {
                _logger.LogDebug("Initial sync: cached PR {Exercise} {Weight}kg x {Reps}", 
                    pr.ExerciseName, pr.Weight, pr.Reps);
                continue;
            }
            
            // This is a new PR - publish event!
            _logger.LogInformation("🏆 New PR detected: {Exercise} {Weight}kg x {Reps}", 
                pr.ExerciseName, pr.Weight, pr.Reps);
            
            await _eventChannel.PublishAsync(new WorkoutPREvent
            {
                ExerciseName = pr.ExerciseName,
                Weight = pr.Weight,
                Reps = pr.Reps
            }, stoppingToken);
        }
    }
}
