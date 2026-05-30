namespace LogicCommandCenter.Api.Models;

public class IssueTimelineEvent
{
    public int Id { get; set; }
    public int IssueId { get; set; }
    public Comment Issue { get; set; } = null!;

    public int? CommentId { get; set; }
    public int? ReactionId { get; set; }
    public Guid? ActorUserId { get; set; }

    public string? ActorName { get; set; }
    public string? ActorAvatarUrl { get; set; }
    public string Type { get; set; } = string.Empty;
    public string? FromStatus { get; set; }
    public string? ToStatus { get; set; }
    public bool? Pinned { get; set; }
    public Guid? FromAssigneeId { get; set; }
    public string? FromAssigneeName { get; set; }
    public Guid? ToAssigneeId { get; set; }
    public string? ToAssigneeName { get; set; }
    public List<string> AddedLabels { get; set; } = new();
    public List<string> RemovedLabels { get; set; } = new();
    public List<string> AddedProjects { get; set; } = new();
    public List<string> RemovedProjects { get; set; } = new();
    public string? Emoji { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
