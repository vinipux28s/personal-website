using Microsoft.AspNetCore.SignalR;
using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Hubs;

/// <summary>
/// SignalR Hub for the peer review guestbook
/// Enables real-time comment and reaction updates
/// </summary>
public class GuestbookHub : Hub
{
    private readonly ILogger<GuestbookHub> _logger;
    private static int _connectionCount = 0;

    public GuestbookHub(ILogger<GuestbookHub> logger)
    {
        _logger = logger;
    }

    public override async Task OnConnectedAsync()
    {
        Interlocked.Increment(ref _connectionCount);
        _logger.LogInformation("Client connected to GuestbookHub: {ConnectionId}. Total connections: {Count}", 
            Context.ConnectionId, _connectionCount);

        await Clients.All.SendAsync("ConnectionUpdate", new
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
        _logger.LogInformation("Client disconnected from GuestbookHub: {ConnectionId}. Total connections: {Count}", 
            Context.ConnectionId, _connectionCount);

        await Clients.All.SendAsync("ConnectionUpdate", new
        {
            ConnectionId = Context.ConnectionId,
            Action = "disconnected",
            ActiveConnections = _connectionCount,
            Timestamp = DateTime.UtcNow
        });

        await base.OnDisconnectedAsync(exception);
    }

    /// <summary>
    /// Broadcast a new comment to all connected clients
    /// </summary>
    public async Task BroadcastComment(Comment comment)
    {
        _logger.LogInformation("Broadcasting new comment {CommentId} from {Author}", 
            comment.Id, comment.AuthorName);

        await Clients.All.SendAsync("CommentAdded", new CommentMessage
        {
            Action = "add",
            Comment = comment,
            Timestamp = DateTime.UtcNow
        });
    }

    /// <summary>
    /// Broadcast a new reaction to all connected clients
    /// </summary>
    public async Task BroadcastReaction(int commentId, Reaction reaction)
    {
        _logger.LogInformation("Broadcasting new reaction to comment {CommentId}", commentId);

        await Clients.All.SendAsync("ReactionAdded", new ReactionMessage
        {
            Action = "add",
            CommentId = commentId,
            Reaction = reaction,
            Timestamp = DateTime.UtcNow
        });
    }

    /// <summary>
    /// Get active connection count
    /// </summary>
    public Task<int> GetActiveConnections()
    {
        return Task.FromResult(_connectionCount);
    }
}
