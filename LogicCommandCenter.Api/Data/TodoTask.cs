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

    public List<DateTime>? CompletionHistory { get; set; } = new();
}
