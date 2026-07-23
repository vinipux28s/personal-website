using System.Net;
using System.Text.Json;

namespace LogicCommandCenter.Api.Middleware;

/// <summary>
/// Catches unhandled exceptions and returns a consistent JSON problem response
/// without leaking stack traces to clients.
/// </summary>
public sealed class GlobalExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionMiddleware> _logger;
    private readonly IHostEnvironment _environment;

    public GlobalExceptionMiddleware(
        RequestDelegate next,
        ILogger<GlobalExceptionMiddleware> logger,
        IHostEnvironment environment)
    {
        _next = next;
        _logger = logger;
        _environment = environment;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            await WriteErrorAsync(context, ex);
        }
    }

    private async Task WriteErrorAsync(HttpContext context, Exception exception)
    {
        var (status, code, message) = MapException(exception);

        _logger.LogError(
            exception,
            "Unhandled exception on {Method} {Path}: {ErrorCode}",
            context.Request.Method,
            context.Request.Path,
            code);

        if (context.Response.HasStarted)
        {
            throw exception;
        }

        context.Response.Clear();
        context.Response.StatusCode = status;
        context.Response.ContentType = "application/json";

        var payload = new Dictionary<string, object?>
        {
            ["error"] = code,
            ["message"] = message,
            ["traceId"] = context.TraceIdentifier
        };

        if (_environment.IsDevelopment())
        {
            payload["detail"] = exception.Message;
        }

        await context.Response.WriteAsync(JsonSerializer.Serialize(payload));
    }

    private static (int Status, string Code, string Message) MapException(Exception exception) =>
        exception switch
        {
            KeyNotFoundException => (StatusCodes.Status404NotFound, "not_found", exception.Message),
            UnauthorizedAccessException => (StatusCodes.Status403Forbidden, "forbidden", exception.Message),
            ArgumentException => (StatusCodes.Status400BadRequest, "bad_request", exception.Message),
            InvalidOperationException => (StatusCodes.Status409Conflict, "conflict", exception.Message),
            HttpRequestException => (StatusCodes.Status502BadGateway, "upstream_error", "An upstream service failed. Local blog features are unaffected."),
            _ => (StatusCodes.Status500InternalServerError, "server_error", "An unexpected error occurred.")
        };
}
