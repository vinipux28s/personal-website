using System.Threading.Channels;
using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Services;

/// <summary>
/// Interface for the internal event bus using System.Threading.Channels
/// </summary>
public interface IEventChannel
{
    /// <summary>
    /// Publish an event to all subscribers
    /// </summary>
    ValueTask PublishAsync(DashboardEvent @event, CancellationToken cancellationToken = default);
    
    /// <summary>
    /// Subscribe to receive events. Returns an IAsyncEnumerable for streaming.
    /// </summary>
    IAsyncEnumerable<DashboardEvent> SubscribeAsync(CancellationToken cancellationToken = default);
    
    /// <summary>
    /// Get the current subscriber count
    /// </summary>
    int SubscriberCount { get; }
}

/// <summary>
/// Thread-safe in-memory event channel using System.Threading.Channels.
/// Supports multiple publishers and multiple subscribers (broadcast pattern).
/// </summary>
public class EventChannel : IEventChannel
{
    private readonly ILogger<EventChannel> _logger;
    private readonly List<Channel<DashboardEvent>> _subscribers = new();
    private readonly object _lock = new();
    
    public EventChannel(ILogger<EventChannel> logger)
    {
        _logger = logger;
    }
    
    public int SubscriberCount
    {
        get
        {
            lock (_lock)
            {
                return _subscribers.Count;
            }
        }
    }

    /// <summary>
    /// Publish an event to all active subscribers
    /// </summary>
    public async ValueTask PublishAsync(DashboardEvent @event, CancellationToken cancellationToken = default)
    {
        List<Channel<DashboardEvent>> subscribersCopy;
        
        lock (_lock)
        {
            subscribersCopy = _subscribers.ToList();
        }
        
        if (subscribersCopy.Count == 0)
        {
            _logger.LogDebug("No subscribers for event {EventType}", @event.EventType);
            return;
        }
        
        _logger.LogInformation("Publishing {EventType} event to {Count} subscribers: {Message}", 
            @event.EventType, subscribersCopy.Count, @event.Message);
        
        var deadChannels = new List<Channel<DashboardEvent>>();
        
        foreach (var channel in subscribersCopy)
        {
            try
            {
                // TryWrite is non-blocking - if the channel is full, we drop the message
                // This prevents slow consumers from blocking producers
                if (!channel.Writer.TryWrite(@event))
                {
                    _logger.LogWarning("Failed to write to subscriber channel (full or closed)");
                    deadChannels.Add(channel);
                }
            }
            catch (ChannelClosedException)
            {
                deadChannels.Add(channel);
            }
        }
        
        // Clean up dead channels
        if (deadChannels.Count > 0)
        {
            lock (_lock)
            {
                foreach (var dead in deadChannels)
                {
                    _subscribers.Remove(dead);
                }
            }
            _logger.LogDebug("Removed {Count} dead subscriber channels", deadChannels.Count);
        }
    }

    /// <summary>
    /// Subscribe to receive events. Each subscriber gets their own channel.
    /// </summary>
    public async IAsyncEnumerable<DashboardEvent> SubscribeAsync(
        [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        // Create a bounded channel for this subscriber
        // Bounded to prevent memory issues if consumer is slow
        var channel = Channel.CreateBounded<DashboardEvent>(new BoundedChannelOptions(100)
        {
            FullMode = BoundedChannelFullMode.DropOldest,
            SingleReader = true,
            SingleWriter = false
        });
        
        lock (_lock)
        {
            _subscribers.Add(channel);
        }
        
        _logger.LogInformation("New subscriber connected. Total subscribers: {Count}", SubscriberCount);
        
        try
        {
            await foreach (var @event in channel.Reader.ReadAllAsync(cancellationToken))
            {
                yield return @event;
            }
        }
        finally
        {
            // Clean up when subscriber disconnects
            channel.Writer.TryComplete();
            
            lock (_lock)
            {
                _subscribers.Remove(channel);
            }
            
            _logger.LogInformation("Subscriber disconnected. Total subscribers: {Count}", SubscriberCount);
        }
    }
}
