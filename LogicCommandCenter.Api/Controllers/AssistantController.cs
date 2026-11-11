using System.Text;
using System.Text.Json;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;

namespace LogicCommandCenter.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class AssistantController : ControllerBase
{
    private const int MaxAttachmentCount = 2;
    private const long MaxAttachmentBytes = 100 * 1024;
    private static readonly HashSet<string> AllowedAttachmentExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".txt", ".md"
    };
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly IAssistantChatService _assistantChatService;
    private readonly AssistantOptions _options;
    private readonly ILogger<AssistantController> _logger;

    public AssistantController(
        IAssistantChatService assistantChatService,
        IOptions<AssistantOptions> options,
        ILogger<AssistantController> logger)
    {
        _assistantChatService = assistantChatService;
        _options = options.Value;
        _logger = logger;
    }

    [HttpPost("chat/stream")]
    [EnableRateLimiting("AssistantChatPolicy")]
    [Produces("text/event-stream")]
    public async Task StreamChat([FromBody] AssistantChatRequest request, CancellationToken cancellationToken)
    {
        await StreamChatCore(request, cancellationToken);
    }

    [HttpPost("chat/stream-with-files")]
    [EnableRateLimiting("AssistantChatPolicy")]
    [Produces("text/event-stream")]
    [RequestSizeLimit(256 * 1024)]
    public async Task StreamChatWithFiles(
        [FromForm] string message,
        [FromForm] string? conversationId,
        [FromForm] string? layoutLocale,
        [FromForm] List<IFormFile> files,
        CancellationToken cancellationToken)
    {
        if (files.Count > MaxAttachmentCount)
        {
            await WriteUploadErrorAsync("Attach no more than two files.", cancellationToken);
            return;
        }

        var attachments = new List<AssistantAttachment>(files.Count);
        foreach (var file in files)
        {
            var fileName = Path.GetFileName(file.FileName);
            var extension = Path.GetExtension(fileName);
            if (file.Length <= 0 ||
                file.Length > MaxAttachmentBytes ||
                !AllowedAttachmentExtensions.Contains(extension))
            {
                await WriteUploadErrorAsync("Only non-empty .txt and .md files up to 100 KB are supported.", cancellationToken);
                return;
            }

            try
            {
                await using var stream = file.OpenReadStream();
                using var reader = new StreamReader(
                    stream,
                    new UTF8Encoding(encoderShouldEmitUTF8Identifier: false, throwOnInvalidBytes: true),
                    detectEncodingFromByteOrderMarks: true);
                var content = await reader.ReadToEndAsync(cancellationToken);
                attachments.Add(new AssistantAttachment(fileName, content));
            }
            catch (DecoderFallbackException)
            {
                await WriteUploadErrorAsync("Attachments must contain UTF-8 text.", cancellationToken);
                return;
            }
        }

        await StreamChatCore(
            new AssistantChatRequest
            {
                Message = message,
                ConversationId = conversationId,
                LayoutLocale = layoutLocale,
                Attachments = attachments
            },
            cancellationToken);
    }

    private async Task StreamChatCore(AssistantChatRequest request, CancellationToken cancellationToken)
    {
        Response.ContentType = "text/event-stream";
        Response.Headers.Append("Cache-Control", "no-cache");
        Response.Headers.Append("Connection", "keep-alive");
        Response.Headers.Append("X-Accel-Buffering", "no");

        using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeoutCts.CancelAfter(TimeSpan.FromSeconds(Math.Max(1, _options.RequestTimeoutSeconds)));

        try
        {
            await foreach (var streamEvent in _assistantChatService.StreamResponseAsync(request, timeoutCts.Token))
            {
                switch (streamEvent)
                {
                    case AssistantTokenEvent token:
                        await SendEventAsync("token", new AssistantStreamToken { Text = token.Text }, cancellationToken);
                        break;

                    case AssistantDoneEvent done:
                        await SendEventAsync("done", new AssistantStreamDone { ConversationId = done.ConversationId }, cancellationToken);
                        break;

                    case AssistantErrorEvent error:
                        await SendEventAsync("error", new AssistantStreamError { Code = error.Code, Message = error.Message }, cancellationToken);
                        break;
                }
            }
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            await SendEventAsync(
                "error",
                new AssistantStreamError
                {
                    Code = "timeout",
                    Message = "The assistant timed out while thinking. Please try again."
                },
                cancellationToken);
        }
        catch (AssistantException ex)
        {
            Response.StatusCode = ex.StatusCode >= 500 ? StatusCodes.Status200OK : ex.StatusCode;
            await SendEventAsync(
                "error",
                new AssistantStreamError { Code = ex.Code, Message = ex.Message },
                cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Assistant stream failed");
            await SendEventAsync(
                "error",
                new AssistantStreamError
                {
                    Code = "server_error",
                    Message = "The assistant is unavailable right now. Please try again shortly."
                },
                cancellationToken);
        }
    }

    private async Task WriteUploadErrorAsync(string message, CancellationToken cancellationToken)
    {
        Response.StatusCode = StatusCodes.Status400BadRequest;
        await Response.WriteAsJsonAsync(new { message }, cancellationToken);
    }

    private async Task SendEventAsync<T>(string eventType, T data, CancellationToken cancellationToken)
    {
        var json = JsonSerializer.Serialize(data, JsonOptions);
        await Response.WriteAsync($"event: {eventType}\ndata: {json}\n\n", cancellationToken);
        await Response.Body.FlushAsync(cancellationToken);
    }
}
