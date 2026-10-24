using LogicCommandCenter.Api.Hubs;
using LogicCommandCenter.Api.Services;
using LogicCommandCenter.Api.Models;
using Microsoft.AspNetCore.SignalR;
using System.Collections.Concurrent;

namespace LogicCommandCenter.Api.BackgroundServices;

/// <summary>
/// Background service that polls Hevy API for workout updates,
/// publishes events to EventChannel, and updates the DashboardCache.
/// Supports manual trigger signals from the Refresh button.
/// </summary>
public class HevyBackgroundService : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly IEventChannel _eventChannel;
    private readonly IDashboardCache _dashboardCache;
    private readonly ISyncTriggerService _syncTriggerService;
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
        ISyncTriggerService syncTriggerService,
        ILogger<HevyBackgroundService> logger)
    {
        _serviceProvider = serviceProvider;
        _eventChannel = eventChannel;
        _dashboardCache = dashboardCache;
        _syncTriggerService = syncTriggerService;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("🏋️ Hevy Sync Worker starting with {PollInterval}min poll interval", 
            _pollInterval.TotalMinutes);

        // Initial sync on startup
        await SyncHevyDataAsync(stoppingToken, isInitialSync: true, isManualTrigger: false);

        // Create tasks for both scheduled polling and manual triggers
        var scheduledPollTask = RunScheduledPollAsync(stoppingToken);
        var manualTriggerTask = ListenForManualTriggersAsync(stoppingToken);
        
        // Run both concurrently until cancellation
        await Task.WhenAll(scheduledPollTask, manualTriggerTask);
        
        _logger.LogInformation("🏋️ Hevy Sync Worker stopped");
    }
    
    private async Task RunScheduledPollAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            await Task.Delay(_pollInterval, stoppingToken);
            
            try
            {
                await SyncHevyDataAsync(stoppingToken, isInitialSync: false, isManualTrigger: false);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in scheduled Hevy sync cycle");
                
                await _eventChannel.PublishAsync(new SystemStatusEvent
                {
                    Source = "hevy",
                    StatusType = SystemStatusType.Error,
                    Details = $"Sync failed: {ex.Message}"
                }, stoppingToken);
            }
        }
    }
    
    private async Task ListenForManualTriggersAsync(CancellationToken stoppingToken)
    {
        await foreach (var signal in _syncTriggerService.GetTriggerChannel("hevy", "hevy").ReadAllAsync(stoppingToken))
        {
            // Check if this signal is for us
            if (!signal.Sources.Contains("hevy", StringComparer.OrdinalIgnoreCase))
            {
                continue;
            }
            
            _logger.LogInformation("📡 Received manual trigger signal {RequestId}", signal.RequestId);
            
            var stopwatch = System.Diagnostics.Stopwatch.StartNew();
            
            try
            {
                var (hasNewData, errorMessage) = await SyncHevyDataAsync(stoppingToken, isInitialSync: false, isManualTrigger: true);
                stopwatch.Stop();
                
                // Broadcast sync completed event via SSE
                var syncEvent = new SyncCompletedEvent
                {
                    Sources = new[] { "hevy" },
                    HasNewData = hasNewData,
                    DurationMs = stopwatch.ElapsedMilliseconds,
                    WasManualTrigger = true,
                    LastSyncTime = DateTime.UtcNow
                };
                await _eventChannel.PublishAsync(syncEvent, stoppingToken);
                
                // Also send a toast notification for user feedback
                await _eventChannel.PublishAsync(new NotificationEvent
                {
                    NotificationKind = hasNewData ? NotificationType.SYNC_SUCCESS : NotificationType.INFO,
                    NotificationMessage = hasNewData 
                        ? $"🔄 Hevy synced: new workout data found!"
                        : $"✅ Hevy up to date",
                    TargetSection = "gym",
                    Priority = NotificationPriority.Normal,
                    AutoDismiss = true,
                    DismissAfterMs = 3000
                }, stoppingToken);
                
                _logger.LogInformation("📤 Sent sync notification (hasNewData={HasNew})", hasNewData);
            }
            catch (Exception ex)
            {
                stopwatch.Stop();
                _logger.LogError(ex, "Error in manual Hevy sync");
                
                // Broadcast sync error event via SSE
                await _eventChannel.PublishAsync(new SyncErrorEvent
                {
                    Source = "hevy",
                    Error = ex.Message,
                    WasManualTrigger = true,
                    RetryAfterSeconds = 300
                }, stoppingToken);
                
                // Send error notification toast
                await _eventChannel.PublishAsync(new NotificationEvent
                {
                    NotificationKind = NotificationType.ERROR,
                    NotificationMessage = $"❌ Hevy sync failed: {ex.Message}",
                    TargetSection = "gym",
                    Priority = NotificationPriority.High,
                    AutoDismiss = true,
                    DismissAfterMs = 5000
                }, stoppingToken);
                
                // Report failure to trigger service
                _syncTriggerService.ReportSyncCompleted("hevy", hasNewData: false, errorMessage: ex.Message);
            }
        }
    }

    private async Task<(bool hasNewData, string? errorMessage)> SyncHevyDataAsync(CancellationToken stoppingToken, bool isInitialSync, bool isManualTrigger)
    {
        _logger.LogDebug("Starting Hevy sync cycle (initial={IsInitial}, manual={IsManual})", isInitialSync, isManualTrigger);
        
        var hasNewData = false;
        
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
            var newWorkouts = await ProcessWorkoutsAsync(gymStatus.RecentWorkouts, isInitialSync, stoppingToken);
            if (newWorkouts > 0) hasNewData = true;
        }
        
        // Process PRs for PR events
        if (gymStatus.RecentPRs != null)
        {
            var newPRs = await ProcessPRsAsync(gymStatus.RecentPRs, isInitialSync, stoppingToken);
            if (newPRs > 0) hasNewData = true;
        }

        // Broadcast gym update via SignalR (partial update - client will merge)
        await hubContext.Clients.All.SendAsync("ReceiveGymStatus", gymStatus, cancellationToken: stoppingToken);
        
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
        
        // Report completion to trigger service (for manual triggers)
        if (isManualTrigger)
        {
            _syncTriggerService.ReportSyncCompleted("hevy", hasNewData);
        }
        
        return (hasNewData, null);
    }

    private async Task<int> ProcessWorkoutsAsync(
        List<WorkoutLog> workouts, 
        bool isInitialSync, 
        CancellationToken stoppingToken)
    {
        var newWorkoutCount = 0;
        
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
            newWorkoutCount++;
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
        
        return newWorkoutCount;
    }

    private async Task<int> ProcessPRsAsync(
        List<PersonalRecord> prs, 
        bool isInitialSync, 
        CancellationToken stoppingToken)
    {
        var newPRCount = 0;
        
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
            newPRCount++;
            _logger.LogInformation("🏆 New PR detected: {Exercise} {Weight}kg x {Reps}", 
                pr.ExerciseName, pr.Weight, pr.Reps);
            
            var prEvent = new WorkoutPREvent
            {
                ExerciseName = pr.ExerciseName,
                Weight = pr.Weight,
                Reps = pr.Reps
            };
            
            await _eventChannel.PublishAsync(prEvent, stoppingToken);
            
            // Also publish high-priority notification for toast display
            await _eventChannel.PublishAsync(new NotificationEvent
            {
                NotificationKind = NotificationType.PR_HIT,
                NotificationMessage = $"🔥 New PR: {pr.Weight}kg {pr.ExerciseName}!",
                TargetElementId = prEvent.TargetElementId,
                TargetSection = prEvent.TargetSection,
                Priority = NotificationPriority.High,
                AutoDismiss = true,
                DismissAfterMs = 8000
            }, stoppingToken);
        }
        
        return newPRCount;
    }
}
