namespace LogicCommandCenter.Api.Models;

/// <summary>
/// Node representation for the interactive Logic Stream mesh
/// </summary>
public record LogicNode
{
    public int Id { get; init; }
    public double X { get; init; }
    public double Y { get; init; }
    public double Vx { get; init; }
    public double Vy { get; init; }
    public List<int> Connections { get; init; } = new();
    public string? Label { get; init; }
    public NodeType Type { get; init; } = NodeType.Default;
}

/// <summary>
/// Types of nodes in the Logic Stream
/// </summary>
public enum NodeType
{
    Default,
    Project,
    Skill,
    Achievement,
    Connection
}

/// <summary>
/// Message sent via SignalR for node updates
/// </summary>
public record NodeUpdateMessage
{
    public string Action { get; init; } = "update";
    public LogicNode Node { get; init; } = new();
    public DateTime Timestamp { get; init; } = DateTime.UtcNow;
}

/// <summary>
/// Message for client connection events
/// </summary>
public record ConnectionMessage
{
    public string ConnectionId { get; init; } = string.Empty;
    public string Action { get; init; } = "connected";
    public int ActiveConnections { get; init; }
    public DateTime Timestamp { get; init; } = DateTime.UtcNow;
}
