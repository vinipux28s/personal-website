using System.ComponentModel.DataAnnotations;

namespace LogicCommandCenter.Api.Data;

public class TodoTask
{
    [Key]
    public int Id { get; set; }

    [Required]
    public string NotionId { get; set; } = string.Empty;

    public string Title { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    public string ProjectName { get; set; } = string.Empty;

    /// <summary>
    /// The creation date of the associated project (from Site_Project_Created_At).
    /// Used to count unique active projects.
    /// </summary>
    public DateTime? ProjectCreatedAt { get; set; }

    public DateTime LastEdited { get; set; }

    public DateTime? DueDate { get; set; }

    /// <summary>
    /// Number of times this task was assigned in the last 30 days (from Site_Assignment_Count).
    /// </summary>
    public int AssignmentCount { get; set; }

    /// <summary>
    /// Number of times this task was completed in the last 30 days (from Site_Completed_Count).
    /// Supports habit/recurring tasks.
    /// </summary>
    public int CompletedCount { get; set; }

    /// <summary>
    /// Whether this task should be shown/tracked (from show formula property).
    /// </summary>
    public bool Show { get; set; }

    [Obsolete("Use AssignmentCount and CompletedCount instead")]
    public List<DateTime>? CompletionHistory { get; set; } = new();
}
