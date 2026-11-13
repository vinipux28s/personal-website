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
    private const int MaxAttachmentCount = 3;
    private const int MaxUserImageCount = 3;
    private const long MaxTextAttachmentBytes = 100 * 1024;
    private const long MaxTotalMediaBytes = 14 * 1024 * 1024;
    private const int MaxPdfPages = 30;
    private const int MaxExtractedPdfCharacters = 100_000;
    private static readonly HashSet<string> AllowedTextExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".txt", ".md"
    };
    private static readonly HashSet<string> AllowedDocumentExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".pdf"
    };
    private static readonly IReadOnlyDictionary<string, string> AllowedImageTypes =
        new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            [".jpg"] = "image/jpeg",
            [".jpeg"] = "image/jpeg",
            [".png"] = "image/png",
            [".webp"] = "image/webp"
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
    [RequestSizeLimit(15 * 1024 * 1024)]
    public async Task StreamChatWithFiles(
        [FromForm] string message,
        [FromForm] string? conversationId,
        [FromForm] string? layoutLocale,
        [FromForm] List<IFormFile> files,
        CancellationToken cancellationToken)
    {
        if (files.Count > MaxAttachmentCount)
        {
            await WriteUploadErrorAsync("Attach no more than three files.", cancellationToken);
            return;
        }

        var attachments = new List<AssistantAttachment>(files.Count);
        var imageAttachments = new List<AssistantImageAttachment>(files.Count);
        long totalMediaBytes = 0;
        foreach (var file in files)
        {
            var fileName = Path.GetFileName(file.FileName);
            var extension = Path.GetExtension(fileName);
            if (file.Length <= 0)
            {
                await WriteUploadErrorAsync("Attachments cannot be empty.", cancellationToken);
                return;
            }

            if (AllowedTextExtensions.Contains(extension))
            {
                if (file.Length > MaxTextAttachmentBytes)
                {
                    await WriteUploadErrorAsync("Text attachments must be 100 KB or smaller.", cancellationToken);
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
                    await WriteUploadErrorAsync("Text attachments must contain UTF-8 text.", cancellationToken);
                    return;
                }

                continue;
            }

            if (AllowedDocumentExtensions.Contains(extension))
            {
                if (!string.Equals(file.ContentType, "application/pdf", StringComparison.OrdinalIgnoreCase) ||
                    file.Length > MaxTotalMediaBytes)
                {
                    await WriteUploadErrorAsync("PDF attachments must be valid PDFs no larger than 14 MB.", cancellationToken);
                    return;
                }

                totalMediaBytes += file.Length;
                if (totalMediaBytes > MaxTotalMediaBytes)
                {
                    await WriteUploadErrorAsync("Images and PDFs must total 14 MB or less.", cancellationToken);
                    return;
                }

                await using var pdfStream = new MemoryStream((int)file.Length);
                await file.CopyToAsync(pdfStream, cancellationToken);
                var pdfBytes = pdfStream.ToArray();
                if (!HasPdfSignature(pdfBytes))
                {
                    await WriteUploadErrorAsync("The selected PDF file is invalid.", cancellationToken);
                    return;
                }

                try
                {
                    using var document = UglyToad.PdfPig.PdfDocument.Open(new MemoryStream(pdfBytes));
                    if (document.NumberOfPages > MaxPdfPages)
                    {
                        await WriteUploadErrorAsync($"PDF attachments must have no more than {MaxPdfPages} pages.", cancellationToken);
                        return;
                    }

                    var content = string.Join("\n\n", document.GetPages().Select(page => page.Text)).Trim();
                    if (content.Length == 0)
                    {
                        await WriteUploadErrorAsync("This PDF has no selectable text. Scanned PDFs are not supported yet.", cancellationToken);
                        return;
                    }

                    if (content.Length > MaxExtractedPdfCharacters)
                        content = content[..MaxExtractedPdfCharacters];
                    attachments.Add(new AssistantAttachment(fileName, content));
                }
                catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
                {
                    throw;
                }
                catch (Exception)
                {
                    await WriteUploadErrorAsync("The selected PDF could not be read.", cancellationToken);
                    return;
                }

                continue;
            }

            if (!AllowedImageTypes.TryGetValue(extension, out var mediaType) ||
                !string.Equals(file.ContentType, mediaType, StringComparison.OrdinalIgnoreCase))
            {
                await WriteUploadErrorAsync("Only .txt, .md, PDF, JPEG, PNG, and WebP files are supported.", cancellationToken);
                return;
            }

            if (imageAttachments.Count >= MaxUserImageCount)
            {
                await WriteUploadErrorAsync("Attach no more than three images per message.", cancellationToken);
                return;
            }

            totalMediaBytes += file.Length;
            if (totalMediaBytes > MaxTotalMediaBytes)
            {
                await WriteUploadErrorAsync("Images and PDFs must total 14 MB or less.", cancellationToken);
                return;
            }

            await using var imageStream = new MemoryStream((int)file.Length);
            await file.CopyToAsync(imageStream, cancellationToken);
            var bytes = imageStream.ToArray();
            if (!HasExpectedImageSignature(bytes, mediaType))
            {
                await WriteUploadErrorAsync("The selected image file is invalid.", cancellationToken);
                return;
            }

            imageAttachments.Add(new AssistantImageAttachment(fileName, mediaType, Convert.ToBase64String(bytes)));
        }

        await StreamChatCore(
            new AssistantChatRequest
            {
                Message = message,
                ConversationId = conversationId,
                LayoutLocale = layoutLocale,
                Attachments = attachments,
                ImageAttachments = imageAttachments
            },
            cancellationToken);
    }

    private static bool HasExpectedImageSignature(byte[] bytes, string mediaType)
    {
        return mediaType switch
        {
            "image/jpeg" => bytes.Length >= 3 && bytes[0] == 0xff && bytes[1] == 0xd8 && bytes[2] == 0xff,
            "image/png" => bytes.Length >= 8 &&
                bytes[0] == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4e && bytes[3] == 0x47 &&
                bytes[4] == 0x0d && bytes[5] == 0x0a && bytes[6] == 0x1a && bytes[7] == 0x0a,
            "image/webp" => bytes.Length >= 12 &&
                bytes.AsSpan(0, 4).SequenceEqual("RIFF"u8) &&
                bytes.AsSpan(8, 4).SequenceEqual("WEBP"u8),
            _ => false
        };
    }

    private static bool HasPdfSignature(byte[] bytes) =>
        bytes.Length >= 5 && bytes.AsSpan(0, 5).SequenceEqual("%PDF-"u8);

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
