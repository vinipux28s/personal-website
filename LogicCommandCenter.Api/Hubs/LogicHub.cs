using Microsoft.AspNetCore.SignalR;
using LogicCommandCenter.Api.Models;
using System.Collections.Concurrent;

namespace LogicCommandCenter.Api.Hubs;

/// <summary>
/// SignalR Hub for the interactive Logic Stream node mesh
/// Enables real-time synchronization of node positions and interactions
/// </summary>
public class LogicHub : Hub
{
    private readonly ILogger<LogicHub> _logger;
    private static readonly ConcurrentDictionary<string, LogicNode> _nodes = new();
    private static int _connectionCount = 0;

    public LogicHub(ILogger<LogicHub> logger)
    {
        _logger = logger;
        InitializeDefaultNodes();
    }

    private static void InitializeDefaultNodes()
    {
        if (_nodes.IsEmpty)
        {
            var defaultNodes = new[]
            {
                new LogicNode { Id = 0, X = 200, Y = 150, Vx = 0.3, Vy = 0.2, Label = ".NET", Type = NodeType.Skill, Connections = new List<int> { 1, 2, 3 } },
                new LogicNode { Id = 1, X = 350, Y = 200, Vx = -0.2, Vy = 0.3, Label = "React", Type = NodeType.Skill, Connections = new List<int> { 0, 2, 4 } },
                new LogicNode { Id = 2, X = 280, Y = 320, Vx = 0.1, Vy = -0.2, Label = "Azure", Type = NodeType.Skill, Connections = new List<int> { 0, 1, 5 } },
                new LogicNode { Id = 3, X = 450, Y = 100, Vx = -0.3, Vy = 0.1, Label = "Synthi", Type = NodeType.Project, Connections = new List<int> { 0, 4, 6 } },
                new LogicNode { Id = 4, X = 500, Y = 280, Vx = 0.2, Vy = -0.1, Label = "AI/ML", Type = NodeType.Skill, Connections = new List<int> { 1, 3, 7 } },
                new LogicNode { Id = 5, X = 150, Y = 350, Vx = -0.1, Vy = -0.3, Label = "Clean Arch", Type = NodeType.Skill, Connections = new List<int> { 2, 6, 8 } },
                new LogicNode { Id = 6, X = 380, Y = 400, Vx = 0.2, Vy = 0.2, Label = "Physics Olympiad", Type = NodeType.Achievement, Connections = new List<int> { 3, 5, 9 } },
                new LogicNode { Id = 7, X = 550, Y = 180, Vx = -0.2, Vy = 0.2, Label = "SignalR", Type = NodeType.Skill, Connections = new List<int> { 4, 8 } },
                new LogicNode { Id = 8, X = 250, Y = 450, Vx = 0.1, Vy = -0.1, Label = "Logic Center", Type = NodeType.Project, Connections = new List<int> { 5, 7, 9 } },
                new LogicNode { Id = 9, X = 450, Y = 350, Vx = -0.1, Vy = 0.1, Label = "Innovation", Type = NodeType.Connection, Connections = new List<int> { 6, 8 } }
            };

            foreach (var node in defaultNodes)
            {
                _nodes.TryAdd(node.Id.ToString(), node);
            }
        }
    }

    public override async Task OnConnectedAsync()
    {
        Interlocked.Increment(ref _connectionCount);
        _logger.LogInformation("Client connected: {ConnectionId}. Total connections: {Count}", 
            Context.ConnectionId, _connectionCount);

        // Send current state to new connection
        await Clients.Caller.SendAsync("InitializeNodes", _nodes.Values.ToList());
        
        // Notify all clients of new connection
        await Clients.All.SendAsync("ConnectionUpdate", new ConnectionMessage
        {
            ConnectionId = Context.ConnectionId,
            Action = "connected",
            ActiveConnections = _connectionCount,
            Timestamp = DateTime.UtcNow
        });

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        Interlocked.Decrement(ref _connectionCount);
        _logger.LogInformation("Client disconnected: {ConnectionId}. Total connections: {Count}", 
            Context.ConnectionId, _connectionCount);

        await Clients.All.SendAsync("ConnectionUpdate", new ConnectionMessage
        {
            ConnectionId = Context.ConnectionId,
            Action = "disconnected",
            ActiveConnections = _connectionCount,
            Timestamp = DateTime.UtcNow
        });

        await base.OnDisconnectedAsync(exception);
    }

    /// <summary>
    /// Update a node's position from client interaction
    /// </summary>
    public async Task UpdateNodePosition(int nodeId, double x, double y, double vx, double vy)
    {
        var key = nodeId.ToString();
        
        if (_nodes.TryGetValue(key, out var existingNode))
        {
            var updatedNode = existingNode with { X = x, Y = y, Vx = vx, Vy = vy };
            _nodes.TryUpdate(key, updatedNode, existingNode);

            // Broadcast to all other clients
            await Clients.Others.SendAsync("NodeUpdated", new NodeUpdateMessage
            {
                Action = "update",
                Node = updatedNode,
                Timestamp = DateTime.UtcNow
            });
        }
    }

    /// <summary>
    /// Add a new node to the mesh (client interaction)
    /// </summary>
    public async Task AddNode(double x, double y, string? label, string? nodeType)
    {
        var newId = _nodes.Count;
        var type = Enum.TryParse<NodeType>(nodeType, out var parsedType) ? parsedType : NodeType.Default;
        
        // Find nearby nodes to connect
        var connections = _nodes.Values
            .Where(n => Math.Sqrt(Math.Pow(n.X - x, 2) + Math.Pow(n.Y - y, 2)) < 150)
            .Select(n => n.Id)
            .Take(3)
            .ToList();

        var newNode = new LogicNode
        {
            Id = newId,
            X = x,
            Y = y,
            Vx = (Random.Shared.NextDouble() - 0.5) * 0.8,
            Vy = (Random.Shared.NextDouble() - 0.5) * 0.8,
            Label = label,
            Type = type,
            Connections = connections
        };

        _nodes.TryAdd(newId.ToString(), newNode);

        // Broadcast to all clients including sender
        await Clients.All.SendAsync("NodeAdded", new NodeUpdateMessage
        {
            Action = "add",
            Node = newNode,
            Timestamp = DateTime.UtcNow
        });

        _logger.LogInformation("Node added: {NodeId} at ({X}, {Y}) by {ConnectionId}", 
            newId, x, y, Context.ConnectionId);
    }

    /// <summary>
    /// Remove a node from the mesh
    /// </summary>
    public async Task RemoveNode(int nodeId)
    {
        var key = nodeId.ToString();
        
        if (_nodes.TryRemove(key, out var removedNode))
        {
            // Remove connections to this node from other nodes
            foreach (var node in _nodes.Values)
            {
                if (node.Connections.Contains(nodeId))
                {
                    var updatedConnections = node.Connections.Where(c => c != nodeId).ToList();
                    var updatedNode = node with { Connections = updatedConnections };
                    _nodes.TryUpdate(node.Id.ToString(), updatedNode, node);
                }
            }

            await Clients.All.SendAsync("NodeRemoved", new NodeUpdateMessage
            {
                Action = "remove",
                Node = removedNode,
                Timestamp = DateTime.UtcNow
            });

            _logger.LogInformation("Node removed: {NodeId} by {ConnectionId}", nodeId, Context.ConnectionId);
        }
    }

    /// <summary>
    /// Get current mesh state
    /// </summary>
    public Task<List<LogicNode>> GetNodes()
    {
        return Task.FromResult(_nodes.Values.ToList());
    }

    /// <summary>
    /// Get active connection count
    /// </summary>
    public Task<int> GetActiveConnections()
    {
        return Task.FromResult(_connectionCount);
    }

    /// <summary>
    /// Ping to keep connection alive
    /// </summary>
    public Task Ping()
    {
        return Clients.Caller.SendAsync("Pong", DateTime.UtcNow);
    }
}
