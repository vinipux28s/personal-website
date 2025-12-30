using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Services;

/// <summary>
/// Interface for gym/workout data service
/// </summary>
public interface IGymService
{
    Task<GymStatus> GetGymStatusAsync();
    Task<List<WorkoutLog>> GetRecentWorkoutsAsync(int count = 5);
    Task<List<PersonalRecord>> GetRecentPRsAsync(int count = 3);
}

/// <summary>
/// Service for integrating with the Hevy REST API for workout tracking
/// </summary>
public class GymService : IGymService
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<GymService> _logger;
    private readonly IConfiguration _configuration;

    private const string HevyBaseUrl = "https://api.hevyapp.com";
    private const string HevyApiKey = "klean_kanteen_insulated";

    public GymService(
        HttpClient httpClient,
        ILogger<GymService> logger,
        IConfiguration configuration)
    {
        _httpClient = httpClient;
        _logger = logger;
        _configuration = configuration;

        ConfigureHttpClient();
    }

    private void ConfigureHttpClient()
    {
        _httpClient.BaseAddress = new Uri(HevyBaseUrl);
        _httpClient.DefaultRequestHeaders.Add("Accept", "application/json, text/plain, */*");
        _httpClient.DefaultRequestHeaders.Add("User-Agent", "okhttp/4.9.3");
        _httpClient.DefaultRequestHeaders.Add("Host", "api.hevyapp.com");
        _httpClient.DefaultRequestHeaders.Add("Pragma", "no-cache");
        _httpClient.DefaultRequestHeaders.Add("Cache-Control", "no-cache");
    }

    private HttpRequestMessage CreateAuthenticatedRequest(string endpoint)
    {
        var authToken = _configuration["Hevy:AuthToken"];
        
        if (string.IsNullOrEmpty(authToken))
        {
            _logger.LogWarning("Hevy auth token not configured in appsettings.json");
        }

        var request = new HttpRequestMessage(HttpMethod.Get, endpoint);
        request.Headers.Add("x-api-key", HevyApiKey);
        
        if (!string.IsNullOrEmpty(authToken))
        {
            request.Headers.Add("auth-token", authToken);
        }

        return request;
    }

    public async Task<GymStatus> GetGymStatusAsync()
    {
        try
        {
            // Fetch ALL workouts with pagination (single API call sequence, data reused)
            var allWorkouts = await FetchAllWorkoutsAsync();
            var workoutLogs = allWorkouts.Select(MapToWorkoutLog).ToList();
            
            var streak = CalculateStreak(workoutLogs);
            var recovery = CalculateRecoveryStatus(workoutLogs);
            
            // Extract PRs from the same data (no additional API call)
            var recentPRs = ExtractPRsFromWorkouts(allWorkouts, 3);

            // Calculate workout stats for the last 30 days of activity
            // If no recent workouts, calculate from all available data
            var now = DateTime.UtcNow;
            var thirtyDaysAgo = now.AddDays(-30);
            
            // Get workouts from last 30 days, or if none, use all workouts for averages
            var recentWorkouts = workoutLogs.Where(w => w.Date >= thirtyDaysAgo).ToList();
            
            int totalMinutes;
            double avgMinutes;
            
            if (recentWorkouts.Count > 0)
            {
                // We have recent workouts - use them
                totalMinutes = recentWorkouts.Sum(w => w.DurationMinutes);
                avgMinutes = recentWorkouts.Average(w => w.DurationMinutes);
            }
            else if (workoutLogs.Count > 0)
            {
                // No recent workouts, but we have historical data - show lifetime stats
                totalMinutes = workoutLogs.Sum(w => w.DurationMinutes);
                avgMinutes = workoutLogs.Average(w => w.DurationMinutes);
            }
            else
            {
                totalMinutes = 0;
                avgMinutes = 0;
            }

            return new GymStatus
            {
                CurrentStreak = streak,
                SleepQuality = 8.2, // Could integrate with sleep tracking API
                RecoveryPercentage = recovery,
                Status = recovery >= 80 ? "Optimal" : recovery >= 50 ? "Recovering" : "Rest Needed",
                RecentWorkouts = workoutLogs.Take(5).ToList(),
                TotalMinutesThisMonth = totalMinutes,
                AverageSessionMinutes = Math.Round(avgMinutes, 1),
                RecentPRs = recentPRs
            };
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to fetch gym status from Hevy API");
            // Return empty state, let UI handle display
            return new GymStatus
            {
                CurrentStreak = 0,
                SleepQuality = 0,
                RecoveryPercentage = 100,
                Status = "Unknown",
                RecentWorkouts = new List<WorkoutLog>(),
                TotalMinutesThisMonth = 0,
                AverageSessionMinutes = 0,
                RecentPRs = new List<PersonalRecord>()
            };
        }
    }

    /// <summary>
    /// Fetches ALL workouts from Hevy API with proper pagination.
    /// Hevy returns 20 workouts per batch. We continue fetching until we get fewer than 20.
    /// </summary>
    private async Task<List<HevyWorkout>> FetchAllWorkoutsAsync()
    {
        var allWorkouts = new List<HevyWorkout>();
        var pageIndex = 0;
        const int pageSize = 20; // Hevy returns max 20 per batch
        
        try
        {
            while (true)
            {
                var request = CreateAuthenticatedRequest($"/workouts_batch/{pageIndex}");
                var response = await _httpClient.SendAsync(request);
                
                if (!response.IsSuccessStatusCode)
                {
                    _logger.LogWarning("Hevy API returned status {StatusCode} at page index {PageIndex}", 
                        response.StatusCode, pageIndex);
                    break;
                }
                
                var workouts = await response.Content.ReadFromJsonAsync<List<HevyWorkout>>();
                
                if (workouts == null || workouts.Count == 0)
                {
                    break;
                }
                
                allWorkouts.AddRange(workouts);
                _logger.LogDebug("Fetched {Count} workouts from page {PageIndex}, total so far: {Total}", 
                    workouts.Count, pageIndex, allWorkouts.Count);
                
                // If we got fewer than 20, we've reached the end
                if (workouts.Count < pageSize)
                {
                    break;
                }
                
                // Move to next page - use the index of the last workout
                // The API expects the index (0-based position), not workout ID
                pageIndex = allWorkouts.Count;
            }
            
            _logger.LogInformation("Successfully fetched {TotalCount} total workouts from Hevy ({Pages} pages)", 
                allWorkouts.Count, (allWorkouts.Count / pageSize) + 1);
            
            return allWorkouts;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to fetch workouts from Hevy API");
            return allWorkouts; // Return what we have so far
        }
    }

    public async Task<List<WorkoutLog>> GetRecentWorkoutsAsync(int count = 5)
    {
        try
        {
            // For the interface method, just fetch the first batch (optimization)
            var request = CreateAuthenticatedRequest("/workouts_batch/0");
            var response = await _httpClient.SendAsync(request);
            
            if (response.IsSuccessStatusCode)
            {
                var workouts = await response.Content.ReadFromJsonAsync<List<HevyWorkout>>();
                
                if (workouts != null && workouts.Count > 0)
                {
                    _logger.LogInformation("Successfully fetched {Count} workouts from Hevy", workouts.Count);
                    return workouts.Take(count).Select(MapToWorkoutLog).ToList();
                }
            }

            _logger.LogWarning("Hevy API returned status {StatusCode}", response.StatusCode);
            return new List<WorkoutLog>();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to fetch workouts from Hevy API");
            return new List<WorkoutLog>();
        }
    }

    /// <summary>
    /// Extracts PRs from already-fetched workout data (no additional API call)
    /// </summary>
    private List<PersonalRecord> ExtractPRsFromWorkouts(List<HevyWorkout> workouts, int count)
    {
        if (workouts == null || workouts.Count == 0)
        {
            return new List<PersonalRecord>();
        }

        // Extract PRs that are marked in the sets (prs array contains actual PR markers)
        var recentPRs = workouts
            .SelectMany(w => w.Exercises
                .SelectMany(e => e.Sets
                    .Where(s => (s.Prs != null && s.Prs.Count > 0) || 
                               (s.PersonalRecords != null && s.PersonalRecords.Count > 0))
                    .SelectMany(s => {
                        var prs = s.Prs ?? s.PersonalRecords ?? new List<HevyPersonalRecord>();
                        return prs.Select(pr => new PersonalRecord
                        {
                            ExerciseId = e.ExerciseTemplateId.GetHashCode(),
                            ExerciseName = e.Title,
                            Weight = s.WeightKg ?? 0,
                            Reps = s.Reps ?? 0,
                            Date = w.StartTime,
                            IsNew = w.StartTime >= DateTime.UtcNow.AddDays(-7)
                        });
                    })))
            .DistinctBy(pr => new { pr.ExerciseName, pr.Weight })
            .OrderByDescending(pr => pr.Date)
            .Take(count)
            .ToList();

        // If no marked PRs found, fall back to finding max weights per exercise
        if (recentPRs.Count == 0)
        {
            var allSets = workouts
                .SelectMany(w => w.Exercises
                    .SelectMany(e => e.Sets
                        .Where(s => s.Indicator == "normal" && s.WeightKg.HasValue && s.Reps.HasValue)
                        .Select(s => new
                        {
                            ExerciseTemplateId = e.ExerciseTemplateId,
                            ExerciseName = e.Title,
                            Weight = s.WeightKg!.Value,
                            Reps = s.Reps!.Value,
                            Date = w.StartTime
                        })))
                .ToList();

            recentPRs = allSets
                .GroupBy(s => s.ExerciseTemplateId)
                .Select(g => {
                    var maxSet = g.OrderByDescending(s => s.Weight).ThenByDescending(s => s.Reps).First();
                    return new PersonalRecord
                    {
                        ExerciseId = 0,
                        ExerciseName = maxSet.ExerciseName,
                        Weight = maxSet.Weight,
                        Reps = maxSet.Reps,
                        Date = maxSet.Date,
                        IsNew = maxSet.Date >= DateTime.UtcNow.AddDays(-7)
                    };
                })
                .OrderByDescending(pr => pr.Weight)
                .Take(count)
                .ToList();
        }

        return recentPRs;
    }

    public async Task<List<PersonalRecord>> GetRecentPRsAsync(int count = 3)
    {
        try
        {
            // Fetch first batch of workouts for PRs
            var request = CreateAuthenticatedRequest("/workouts_batch/0");
            var response = await _httpClient.SendAsync(request);
            
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("Hevy API returned status {StatusCode} for workouts", response.StatusCode);
                return new List<PersonalRecord>();
            }

            var workouts = await response.Content.ReadFromJsonAsync<List<HevyWorkout>>();
            return ExtractPRsFromWorkouts(workouts ?? new List<HevyWorkout>(), count);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to fetch PRs from Hevy API");
            return new List<PersonalRecord>();
        }
    }

    // Fallback PRs removed - we show empty state in UI instead

    private static WorkoutLog MapToWorkoutLog(HevyWorkout workout)
    {
        var exerciseCount = workout.Exercises?.Count ?? 0;
        var totalSets = workout.Exercises?.Sum(e => e.Sets?.Count ?? 0) ?? 0;
        
        return new WorkoutLog
        {
            Id = workout.Id.GetHashCode(), // Convert string ID to int for compatibility
            WorkoutId = workout.Id,
            Date = workout.StartTime,
            Name = workout.Name ?? workout.Description ?? "Workout Session",
            Description = workout.Name ?? workout.Description ?? "Workout Session",
            DurationMinutes = workout.EndTime.HasValue
                ? (int)(workout.EndTime.Value - workout.StartTime).TotalMinutes
                : 60,
            Impression = "Good", // Hevy doesn't have impression, default to positive
            NthWorkout = workout.NthWorkout,
            ExerciseCount = exerciseCount,
            TotalSets = totalSets
        };
    }

    private static int CalculateStreak(List<WorkoutLog> workouts)
    {
        if (workouts.Count == 0) return 0;

        var orderedWorkouts = workouts.OrderByDescending(w => w.Date).ToList();
        var today = DateTime.Today;
        var lastWorkoutDate = orderedWorkouts.First().Date.Date;
        
        // If the last workout was more than 7 days ago, streak is broken
        // But show how many consecutive workout days there were
        var daysSinceLastWorkout = (today - lastWorkoutDate).Days;
        
        if (daysSinceLastWorkout > 7)
        {
            // Streak is broken, but count consecutive workout days in the data
            // to show historical streak
            var streak = 1;
            for (int i = 1; i < orderedWorkouts.Count; i++)
            {
                var daysBetween = (orderedWorkouts[i - 1].Date.Date - orderedWorkouts[i].Date.Date).Days;
                // Allow up to 3 days between workouts to count as maintaining a streak
                if (daysBetween <= 3)
                {
                    streak++;
                }
                else
                {
                    break;
                }
            }
            return streak;
        }

        // Active streak - count from today backwards
        var activeStreak = 0;
        var checkDate = today;

        foreach (var workout in orderedWorkouts)
        {
            var workoutDate = workout.Date.Date;
            var daysDiff = (checkDate - workoutDate).Days;
            
            // Allow up to 3 days gap for a streak (rest days are normal)
            if (daysDiff <= 3)
            {
                activeStreak++;
                checkDate = workoutDate;
            }
            else
            {
                break;
            }
        }

        return activeStreak;
    }

    private static int CalculateRecoveryStatus(List<WorkoutLog> workouts)
    {
        if (workouts.Count == 0) return 100;

        var lastWorkout = workouts.OrderByDescending(w => w.Date).FirstOrDefault();
        if (lastWorkout == null) return 100;

        var hoursSinceLastWorkout = (DateTime.UtcNow - lastWorkout.Date).TotalHours;

        // Recovery calculation: full recovery after 48 hours
        var recoveryPercentage = Math.Min(100, (int)(hoursSinceLastWorkout / 48 * 100));
        return Math.Max(20, recoveryPercentage);
    }

    // Fallback methods removed - UI now handles empty states gracefully
}
