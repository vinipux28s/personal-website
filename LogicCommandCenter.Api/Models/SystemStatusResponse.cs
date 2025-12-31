namespace LogicCommandCenter.Api.Models;

/// <summary>
/// Unified system status response for the health dashboard
/// </summary>
public record SystemStatusResponse
{
    public GtdMetrics Gtd { get; init; } = new();
    public GymStatus Gym { get; init; } = new();
    public SystemMetrics System { get; init; } = new();
    public DateTime Timestamp { get; init; } = DateTime.UtcNow;
}

/// <summary>
/// GTD (Getting Things Done) metrics from Notion integration
/// </summary>
public record GtdMetrics
{
    public int TasksCompleted { get; init; }
    public int TotalTasks { get; init; }
    public double VelocityPercentage => TotalTasks > 0 ? (double)TasksCompleted / TotalTasks * 100 : 0;
    public double AverageVelocity { get; init; }
    public string SyncStatus { get; init; } = "Active";
    public DateTime LastSync { get; init; } = DateTime.UtcNow;
    
    /// <summary>
    /// Tasks due today
    /// </summary>
    public int TasksDueToday { get; init; }
    
    /// <summary>
    /// Tasks currently in progress
    /// </summary>
    public int InProgressCount { get; init; }
}

/// <summary>
/// Gym and recovery metrics from Hevy integration
/// </summary>
public record GymStatus
{
    public int CurrentStreak { get; init; }
    public double SleepQuality { get; init; }
    public int RecoveryPercentage { get; init; }
    public string Status { get; init; } = "Optimal";
    public List<WorkoutLog> RecentWorkouts { get; init; } = new();
    public int TotalMinutesThisMonth { get; init; }
    public double AverageSessionMinutes { get; init; }
    public List<PersonalRecord> RecentPRs { get; init; } = new();
}

/// <summary>
/// Individual workout log entry from Hevy
/// </summary>
public record WorkoutLog
{
    public int Id { get; init; }
    public string WorkoutId { get; init; } = string.Empty;
    public DateTime Date { get; init; }
    public string Name { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public int DurationMinutes { get; init; }
    public string Impression { get; init; } = string.Empty;
    
    /// <summary>
    /// Sequential workout number from Hevy (nth_workout field)
    /// Used to validate ordering and detect missing workouts
    /// </summary>
    public int? NthWorkout { get; init; }
    
    /// <summary>
    /// Number of exercises in this workout
    /// </summary>
    public int ExerciseCount { get; init; }
    
    /// <summary>
    /// Total sets completed in this workout
    /// </summary>
    public int TotalSets { get; init; }
}

/// <summary>
/// Personal record for an exercise
/// </summary>
public record PersonalRecord
{
    public int ExerciseId { get; init; }
    public string ExerciseName { get; init; } = string.Empty;
    public decimal Weight { get; init; }
    public int Reps { get; init; }
    public DateTime Date { get; init; }
    public bool IsNew { get; init; }
}

/// <summary>
/// General system metrics
/// </summary>
public record SystemMetrics
{
    public int ActiveProjects { get; init; }
    public int CodeCommits { get; init; }
    public double UptimePercentage { get; init; }
    public string CommitTrend { get; init; } = "+0%";
    public string ProjectTrend { get; init; } = "+0 this month";
}

/// <summary>
/// Project metrics from local database.
/// Counts unique projects based on ProjectCreatedAt dates.
/// </summary>
public record ProjectMetrics
{
    /// <summary>
    /// Total count of unique active projects (distinct by ProjectCreatedAt date).
    /// </summary>
    public int ActiveProjects { get; init; }
    
    /// <summary>
    /// Number of unique projects created within the last 30 days.
    /// </summary>
    public int ProjectsCreatedLast30Days { get; init; }
    
    /// <summary>
    /// Display string for the monthly delta (e.g., "+5 this month").
    /// </summary>
    public string MonthlyDelta => $"+{ProjectsCreatedLast30Days} this month";
}
