namespace LogicCommandCenter.Api.Models;

/// <summary>
/// Achievement record for the bento-grid ledger
/// </summary>
public record Achievement
{
    public int Id { get; init; }
    public string Title { get; init; } = string.Empty;
    public AchievementCategory Category { get; init; }
    public string Year { get; init; } = string.Empty;
    public string? Context { get; init; }
    public string? Impact { get; init; }
    public bool Featured { get; init; }
}

/// <summary>
/// Categories for achievements
/// </summary>
public enum AchievementCategory
{
    Academic,
    Tech,
    Olympiads
}

/// <summary>
/// Response wrapper for achievements endpoint
/// </summary>
public record AchievementsResponse
{
    public List<Achievement> Achievements { get; init; } = new();
    public int TotalCount => Achievements.Count;
    public int FeaturedCount => Achievements.Count(a => a.Featured);
}
