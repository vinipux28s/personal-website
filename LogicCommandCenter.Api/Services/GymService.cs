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
/// Service for integrating with the Wger REST API for workout tracking
/// </summary>
public class GymService : IGymService
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<GymService> _logger;
    private readonly IConfiguration _configuration;

    private const string WgerBaseUrl = "https://wger.de/api/v2/";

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
        _httpClient.BaseAddress = new Uri(WgerBaseUrl);
        _httpClient.DefaultRequestHeaders.Add("Accept", "application/json");

        var apiToken = _configuration["Wger:ApiToken"];
        if (!string.IsNullOrEmpty(apiToken))
        {
            _httpClient.DefaultRequestHeaders.Add("Authorization", $"Token {apiToken}");
        }
    }

    public async Task<GymStatus> GetGymStatusAsync()
    {
        try
        {
            var workouts = await GetRecentWorkoutsAsync(30); // Get last 30 for stats
            var recentPRs = await GetRecentPRsAsync(3);
            var streak = CalculateStreak(workouts);
            var recovery = CalculateRecoveryStatus(workouts);

            // Calculate monthly workout stats
            var startOfMonth = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1);
            var workoutsThisMonth = workouts.Where(w => w.Date >= startOfMonth).ToList();
            var totalMinutes = workoutsThisMonth.Sum(w => w.DurationMinutes);
            var avgMinutes = workoutsThisMonth.Count > 0 
                ? workoutsThisMonth.Average(w => w.DurationMinutes) 
                : 0;

            return new GymStatus
            {
                CurrentStreak = streak,
                SleepQuality = 8.2, // Could integrate with sleep tracking API
                RecoveryPercentage = recovery,
                Status = recovery >= 80 ? "Optimal" : recovery >= 50 ? "Recovering" : "Rest Needed",
                RecentWorkouts = workouts.Take(5).ToList(),
                TotalMinutesThisMonth = totalMinutes,
                AverageSessionMinutes = Math.Round(avgMinutes, 1),
                RecentPRs = recentPRs
            };
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to fetch gym status from Wger API, using fallback data");
            return GetFallbackGymStatus();
        }
    }

    public async Task<List<WorkoutLog>> GetRecentWorkoutsAsync(int count = 5)
    {
        try
        {
            // Fetch workout sessions from Wger API
            var response = await _httpClient.GetAsync($"workoutsession/?limit={count}&ordering=-date");
            
            if (response.IsSuccessStatusCode)
            {
                var content = await response.Content.ReadFromJsonAsync<WgerWorkoutSessionResponse>();
                return content?.Results?.Select(MapToWorkoutLog).ToList() ?? new List<WorkoutLog>();
            }

            _logger.LogWarning("Wger API returned status {StatusCode}", response.StatusCode);
            return GetFallbackWorkouts();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to fetch workouts from Wger API");
            return GetFallbackWorkouts();
        }
    }

    public async Task<List<PersonalRecord>> GetRecentPRsAsync(int count = 3)
    {
        try
        {
            // Fetch workout logs (exercise sets) from Wger API - ordered by date desc
            var response = await _httpClient.GetAsync($"workoutlog/?limit=100&ordering=-date");
            
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("Wger API returned status {StatusCode} for workout logs", response.StatusCode);
                return GetFallbackPRs();
            }

            var content = await response.Content.ReadFromJsonAsync<WgerWorkoutLogResponse>();
            if (content?.Results == null || content.Results.Count == 0)
            {
                return GetFallbackPRs();
            }

            // Group by exercise and find max weight for each
            var prsByExercise = content.Results
                .Where(log => log.Weight > 0)
                .GroupBy(log => log.Exercise)
                .Select(g => {
                    var maxLog = g.OrderByDescending(l => l.Weight).ThenByDescending(l => l.Reps).First();
                    var isRecent = DateTime.TryParse(maxLog.Date, out var date) && date >= DateTime.UtcNow.AddDays(-7);
                    return new PersonalRecord
                    {
                        ExerciseId = maxLog.Exercise,
                        ExerciseName = $"Exercise #{maxLog.Exercise}", // Would need separate call to get name
                        Weight = maxLog.Weight,
                        Reps = maxLog.Reps,
                        Date = DateTime.TryParse(maxLog.Date, out var d) ? d : DateTime.UtcNow,
                        IsNew = isRecent
                    };
                })
                .OrderByDescending(pr => pr.Weight)
                .Take(count)
                .ToList();

            return prsByExercise;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to fetch PRs from Wger API");
            return GetFallbackPRs();
        }
    }

    private static List<PersonalRecord> GetFallbackPRs()
    {
        return new List<PersonalRecord>
        {
            new() { ExerciseId = 1, ExerciseName = "Bench Press", Weight = 100, Reps = 5, Date = DateTime.Today.AddDays(-3), IsNew = true },
            new() { ExerciseId = 2, ExerciseName = "Squat", Weight = 120, Reps = 5, Date = DateTime.Today.AddDays(-5), IsNew = false },
            new() { ExerciseId = 3, ExerciseName = "Deadlift", Weight = 140, Reps = 3, Date = DateTime.Today.AddDays(-7), IsNew = false }
        };
    }

    private static WorkoutLog MapToWorkoutLog(WgerWorkoutSession session)
    {
        return new WorkoutLog
        {
            Id = session.Id,
            Date = session.Date,
            Description = session.Notes ?? "Workout Session",
            DurationMinutes = session.TimeEnd.HasValue && session.TimeStart.HasValue
                ? (int)(session.TimeEnd.Value - session.TimeStart.Value).TotalMinutes
                : 60,
            Impression = session.Impression switch
            {
                1 => "Bad",
                2 => "Neutral",
                3 => "Good",
                _ => "Unknown"
            }
        };
    }

    private static int CalculateStreak(List<WorkoutLog> workouts)
    {
        if (workouts.Count == 0) return 0;

        var streak = 0;
        var today = DateTime.Today;
        var orderedWorkouts = workouts.OrderByDescending(w => w.Date).ToList();

        foreach (var workout in orderedWorkouts)
        {
            var daysDiff = (today - workout.Date.Date).Days;
            if (daysDiff <= streak + 1)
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

    private static GymStatus GetFallbackGymStatus()
    {
        var workouts = GetFallbackWorkouts();
        return new GymStatus
        {
            CurrentStreak = 5,
            SleepQuality = 8.2,
            RecoveryPercentage = 92,
            Status = "Optimal",
            RecentWorkouts = workouts,
            TotalMinutesThisMonth = workouts.Sum(w => w.DurationMinutes),
            AverageSessionMinutes = Math.Round(workouts.Average(w => w.DurationMinutes), 1),
            RecentPRs = GetFallbackPRs()
        };
    }

    private static List<WorkoutLog> GetFallbackWorkouts()
    {
        var today = DateTime.Today;
        return new List<WorkoutLog>
        {
            new() { Id = 1, Date = today.AddDays(-1), Description = "Upper Body Strength", DurationMinutes = 65, Impression = "Good" },
            new() { Id = 2, Date = today.AddDays(-2), Description = "HIIT Cardio", DurationMinutes = 45, Impression = "Good" },
            new() { Id = 3, Date = today.AddDays(-4), Description = "Lower Body Strength", DurationMinutes = 70, Impression = "Good" },
            new() { Id = 4, Date = today.AddDays(-5), Description = "Full Body Circuit", DurationMinutes = 55, Impression = "Neutral" },
            new() { Id = 5, Date = today.AddDays(-7), Description = "Core & Flexibility", DurationMinutes = 40, Impression = "Good" }
        };
    }
}

#region Wger API Response Models

internal class WgerWorkoutSessionResponse
{
    public int Count { get; set; }
    public string? Next { get; set; }
    public string? Previous { get; set; }
    public List<WgerWorkoutSession> Results { get; set; } = new();
}

internal class WgerWorkoutSession
{
    public int Id { get; set; }
    public DateTime Date { get; set; }
    public string? Notes { get; set; }
    public int Impression { get; set; } // 1=bad, 2=neutral, 3=good
    public TimeSpan? TimeStart { get; set; }
    public TimeSpan? TimeEnd { get; set; }
}

internal class WgerWorkoutLogResponse
{
    public int Count { get; set; }
    public string? Next { get; set; }
    public string? Previous { get; set; }
    public List<WgerWorkoutLogItem> Results { get; set; } = new();
}

internal class WgerWorkoutLogItem
{
    public int Id { get; set; }
    public string? Date { get; set; }
    public int Exercise { get; set; }
    public int Reps { get; set; }
    public decimal Weight { get; set; }
}

#endregion
