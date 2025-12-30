using System.Net;
using Polly;
using Polly.Extensions.Http;

namespace LogicCommandCenter.Api.Services;

/// <summary>
/// Static factory for creating Polly resilience policies for HTTP clients
/// </summary>
public static class ResiliencePolicies
{
    /// <summary>
    /// Creates a retry policy with exponential backoff for transient HTTP errors and rate limits (429)
    /// </summary>
    public static IAsyncPolicy<HttpResponseMessage> GetRetryPolicy(ILogger? logger = null)
    {
        return HttpPolicyExtensions
            .HandleTransientHttpError()
            .OrResult(response => response.StatusCode == HttpStatusCode.TooManyRequests)
            .WaitAndRetryAsync(
                retryCount: 3,
                sleepDurationProvider: (retryAttempt, response, context) =>
                {
                    // Check for Retry-After header (common with rate limits)
                    if (response.Result?.Headers.RetryAfter?.Delta is TimeSpan retryAfter)
                    {
                        return retryAfter;
                    }
                    
                    // Exponential backoff: 2s, 4s, 8s
                    return TimeSpan.FromSeconds(Math.Pow(2, retryAttempt));
                },
                onRetryAsync: (outcome, timespan, retryAttempt, context) =>
                {
                    var statusCode = outcome.Result?.StatusCode;
                    logger?.LogWarning(
                        "HTTP request failed with {StatusCode}. Retry {RetryAttempt} after {Delay}s",
                        statusCode, retryAttempt, timespan.TotalSeconds);
                    
                    return Task.CompletedTask;
                });
    }
    
    /// <summary>
    /// Creates a circuit breaker policy to prevent hammering failing services
    /// </summary>
    public static IAsyncPolicy<HttpResponseMessage> GetCircuitBreakerPolicy(ILogger? logger = null)
    {
        return HttpPolicyExtensions
            .HandleTransientHttpError()
            .OrResult(response => response.StatusCode == HttpStatusCode.TooManyRequests)
            .CircuitBreakerAsync(
                handledEventsAllowedBeforeBreaking: 5,
                durationOfBreak: TimeSpan.FromMinutes(1),
                onBreak: (outcome, breakDuration) =>
                {
                    logger?.LogWarning(
                        "Circuit breaker opened for {Duration}s due to {StatusCode}",
                        breakDuration.TotalSeconds, outcome.Result?.StatusCode);
                },
                onReset: () =>
                {
                    logger?.LogInformation("Circuit breaker reset - service recovered");
                },
                onHalfOpen: () =>
                {
                    logger?.LogInformation("Circuit breaker half-open - testing service");
                });
    }
    
    /// <summary>
    /// Combines retry and circuit breaker policies (retry wraps circuit breaker)
    /// </summary>
    public static IAsyncPolicy<HttpResponseMessage> GetCombinedPolicy(ILogger? logger = null)
    {
        var retryPolicy = GetRetryPolicy(logger);
        var circuitBreakerPolicy = GetCircuitBreakerPolicy(logger);
        
        // Retry wraps circuit breaker: retries first, then circuit breaker tracks failures
        return Policy.WrapAsync(retryPolicy, circuitBreakerPolicy);
    }
}

/// <summary>
/// Extension methods for adding resilience policies to IHttpClientBuilder
/// </summary>
public static class HttpClientBuilderExtensions
{
    /// <summary>
    /// Adds resilience policies (retry + circuit breaker) to an HTTP client
    /// </summary>
    public static IHttpClientBuilder AddResiliencePolicies(
        this IHttpClientBuilder builder, 
        IServiceProvider? serviceProvider = null)
    {
        return builder
            .AddPolicyHandler((services, request) =>
            {
                var logger = services.GetService<ILoggerFactory>()
                    ?.CreateLogger("ResiliencePolicy");
                return ResiliencePolicies.GetCombinedPolicy(logger);
            });
    }
    
    /// <summary>
    /// Adds retry policy only (for services where circuit breaker is not desired)
    /// </summary>
    public static IHttpClientBuilder AddRetryPolicy(this IHttpClientBuilder builder)
    {
        return builder
            .AddPolicyHandler((services, request) =>
            {
                var logger = services.GetService<ILoggerFactory>()
                    ?.CreateLogger("RetryPolicy");
                return ResiliencePolicies.GetRetryPolicy(logger);
            });
    }
}
