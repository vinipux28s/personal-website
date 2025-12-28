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

    public DateTime? LastCompleted { get; set; }

    public DateTime LastEdited { get; set; }

    public DateTime? DueDate { get; set; }

    public List<DateTime>? CompletionHistory { get; set; } = new();
}
