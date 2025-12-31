using System.Text.Json.Serialization;

namespace LogicCommandCenter.Api.Models;

/// <summary>
/// Base class for all dashboard events that can be streamed via SSE
/// </summary>
public abstract record DashboardEvent
{
    public string Id { get; init; } = Guid.NewGuid().ToString();
    public DateTime Timestamp { get; init; } = DateTime.UtcNow;
    
    [JsonPropertyName("type")]
    public abstract string EventType { get; }
    
    /// <summary>
    /// Human-readable message for UI display
    /// </summary>
    public abstract string Message { get; }
}

/// <summary>
/// Event fired when a new personal record is achieved in Hevy
/// </summary>
public record WorkoutPREvent : DashboardEvent
{
    public override string EventType => "workout_pr";
    
    public string ExerciseName { get; init; } = string.Empty;
    public decimal Weight { get; init; }
    public int Reps { get; init; }
    public string? PreviousBest { get; init; }
    
    /// <summary>
    /// Target element ID for scroll-to behavior (e.g., "widget-hevy-pr-bench-press")
    /// </summary>
    public string TargetElementId => $"widget-hevy-pr-{SanitizeForId(ExerciseName)}";
    
    /// <summary>
    /// Section of sidebar to highlight
    /// </summary>
    public string TargetSection => "gym";
    
    public override string Message => 
        $"🏆 New PR on {ExerciseName}! {Weight}kg × {Reps} reps";
    
    private static string SanitizeForId(string name) => 
        name.ToLowerInvariant().Replace(" ", "-").Replace("(", "").Replace(")", "");
}

/// <summary>
/// Event fired when a new workout is logged in Hevy
/// </summary>
public record NewWorkoutEvent : DashboardEvent
{
    public override string EventType => "new_workout";
    
    public string WorkoutId { get; init; } = string.Empty;
    public string WorkoutName { get; init; } = string.Empty;
    public int DurationMinutes { get; init; }
    public int ExerciseCount { get; init; }
    public int TotalSets { get; init; }
    
    /// <summary>
    /// Target element ID for scroll-to behavior
    /// </summary>
    public string TargetElementId => $"widget-hevy-workout-{WorkoutId}";
    
    /// <summary>
    /// Section of sidebar to highlight
    /// </summary>
    public string TargetSection => "gym";
    
    public override string Message => 
        $"💪 Completed workout: {WorkoutName} ({DurationMinutes}min, {ExerciseCount} exercises)";
}

/// <summary>
/// Event fired when a new GitHub commit is detected
/// </summary>
public record GitHubCommitEvent : DashboardEvent
{
    public override string EventType => "github_commit";
    
    public string Repository { get; init; } = string.Empty;
    public string CommitSha { get; init; } = string.Empty;
    public string CommitMessage { get; init; } = string.Empty;
    public string Branch { get; init; } = string.Empty;
    public string Author { get; init; } = string.Empty;
    
    /// <summary>
    /// Target element ID for scroll-to behavior
    /// </summary>
    public string TargetElementId => $"widget-github-commit-{CommitSha[..7]}";
    
    /// <summary>
    /// Section of sidebar to highlight
    /// </summary>
    public string TargetSection => "github";
    
    public override string Message => 
        $"📝 Pushed to {Repository}: {TruncateMessage(CommitMessage, 50)}";
    
    private static string TruncateMessage(string message, int maxLength)
    {
        var firstLine = message.Split('\n')[0];
        return firstLine.Length <= maxLength 
            ? firstLine 
            : firstLine[..(maxLength - 3)] + "...";
    }
}

/// <summary>
/// Event fired when a Notion task is updated
/// </summary>
public record NotionTaskEvent : DashboardEvent
{
    public override string EventType => "notion_task";
    
    public string TaskId { get; init; } = string.Empty;
    public string TaskTitle { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public string? ProjectName { get; init; }
    public NotionTaskAction Action { get; init; }
    
    public override string Message => Action switch
    {
        NotionTaskAction.Completed => $"✅ Completed: {TaskTitle}",
        NotionTaskAction.Created => $"📋 New task: {TaskTitle}",
        NotionTaskAction.Updated => $"🔄 Updated: {TaskTitle}",
        _ => $"📋 Task: {TaskTitle}"
    };
}

public enum NotionTaskAction
{
    Created,
    Updated,
    Completed,
    Deleted
}

/// <summary>
/// Event fired for system status updates (connection state, errors, etc.)
/// </summary>
public record SystemStatusEvent : DashboardEvent
{
    public override string EventType => "system_status";
    
    public string Source { get; init; } = string.Empty;
    public SystemStatusType StatusType { get; init; }
    public string? Details { get; init; }
    
    public override string Message => StatusType switch
    {
        SystemStatusType.Connected => $"🟢 {Source} connected",
        SystemStatusType.Disconnected => $"🔴 {Source} disconnected",
        SystemStatusType.Error => $"⚠️ {Source}: {Details}",
        SystemStatusType.RateLimited => $"⏳ {Source} rate limited, retrying...",
        _ => $"ℹ️ {Source}: {Details}"
    };
}

public enum SystemStatusType
{
    Connected,
    Disconnected,
    Error,
    RateLimited,
    Info
}

/// <summary>
/// Event fired when project metrics are updated (recalculated from Notion data).
/// Contains the latest active project count and monthly delta for UI display.
/// </summary>
public record ProjectMetricsUpdatedEvent : DashboardEvent
{
    public override string EventType => "project_metrics_updated";
    
    /// <summary>
    /// Total count of unique active projects
    /// </summary>
    public int ActiveProjects { get; init; }
    
    /// <summary>
    /// Number of unique projects created in the last 30 days
    /// </summary>
    public int ProjectsCreatedLast30Days { get; init; }
    
    /// <summary>
    /// Display string for the monthly delta (e.g., "+5 this month")
    /// </summary>
    public string MonthlyDelta { get; init; } = string.Empty;
    
    public override string Message => 
        $"📊 Projects: {ActiveProjects} active ({MonthlyDelta})";
}

/// <summary>
/// Event fired when a manual sync completes (triggered by refresh button).
/// Used by UI to reset button state and show "Updated" confirmation.
/// </summary>
public record SyncCompletedEvent : DashboardEvent
{
    public override string EventType => "sync_completed";
    
    /// <summary>
    /// Which data sources were synced (e.g., "hevy", "github", "all")
    /// </summary>
    public string[] Sources { get; init; } = Array.Empty<string>();
    
    /// <summary>
    /// Whether the sync found new data
    /// </summary>
    public bool HasNewData { get; init; }
    
    /// <summary>
    /// How long the sync took in milliseconds
    /// </summary>
    public long DurationMs { get; init; }
    
    /// <summary>
    /// Whether this was triggered manually vs scheduled
    /// </summary>
    public bool WasManualTrigger { get; init; }
    
    /// <summary>
    /// Last sync timestamp for "Last synced: X ago" display
    /// </summary>
    public DateTime LastSyncTime { get; init; } = DateTime.UtcNow;
    
    public override string Message => HasNewData 
        ? $"🔄 Synced {string.Join(", ", Sources)} - new data found ({DurationMs}ms)"
        : $"✅ {string.Join(", ", Sources)} already up to date ({DurationMs}ms)";
}

/// <summary>
/// Event fired when a sync fails (API error, timeout, etc.)
/// UI should revert button state and show error toast.
/// </summary>
public record SyncErrorEvent : DashboardEvent
{
    public override string EventType => "sync_error";
    
    /// <summary>
    /// Which data source failed
    /// </summary>
    public string Source { get; init; } = string.Empty;
    
    /// <summary>
    /// Error description
    /// </summary>
    public string Error { get; init; } = string.Empty;
    
    /// <summary>
    /// Whether this was a manual trigger
    /// </summary>
    public bool WasManualTrigger { get; init; }
    
    /// <summary>
    /// Suggested retry delay in seconds
    /// </summary>
    public int RetryAfterSeconds { get; init; } = 300;
    
    public override string Message => 
        $"⚠️ Sync failed for {Source}: {Error}. Try again in {RetryAfterSeconds / 60} minutes.";
}

/// <summary>
/// High-priority notification event for toast display.
/// Includes target element ID for scroll-to-element and highlight behavior.
/// </summary>
public record NotificationEvent : DashboardEvent
{
    public override string EventType => "notification";
    
    /// <summary>
    /// Notification type for categorization and icon display
    /// </summary>
    [JsonPropertyName("notificationType")]
    public NotificationType NotificationKind { get; init; }
    
    /// <summary>
    /// Optional target element ID for "View" button scroll-to behavior
    /// Format: "widget-{source}-{identifier}" (e.g., "widget-hevy-bench-press")
    /// </summary>
    public string? TargetElementId { get; init; }
    
    /// <summary>
    /// Section of the sidebar to highlight (gym, github, gtd)
    /// </summary>
    public string? TargetSection { get; init; }
    
    /// <summary>
    /// Notification priority for ordering (higher = more important)
    /// </summary>
    public NotificationPriority Priority { get; init; } = NotificationPriority.Normal;
    
    /// <summary>
    /// Custom message for the notification
    /// </summary>
    public string NotificationMessage { get; init; } = string.Empty;
    
    /// <summary>
    /// Whether the notification should auto-dismiss
    /// </summary>
    public bool AutoDismiss { get; init; } = true;
    
    /// <summary>
    /// Auto-dismiss delay in milliseconds (default: 5000)
    /// </summary>
    public int DismissAfterMs { get; init; } = 5000;
    
    public override string Message => NotificationMessage;
}

/// <summary>
/// Notification types for toast categorization
/// </summary>
public enum NotificationType
{
    /// <summary>New personal record achieved</summary>
    PR_HIT,
    
    /// <summary>Workout completed</summary>
    WORKOUT_COMPLETE,
    
    /// <summary>New commit pushed</summary>
    COMMIT_PUSHED,
    
    /// <summary>Pull request opened/merged</summary>
    PR_ACTIVITY,
    
    /// <summary>Task completed</summary>
    TASK_COMPLETE,
    
    /// <summary>Sync completed successfully</summary>
    SYNC_SUCCESS,
    
    /// <summary>Sync or operation failed</summary>
    ERROR,
    
    /// <summary>General information</summary>
    INFO
}

/// <summary>
/// Notification priority levels
/// </summary>
public enum NotificationPriority
{
    Low = 0,
    Normal = 1,
    High = 2,
    Critical = 3
}

