using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc;
using SkiaSharp;

namespace LogicCommandCenter.Api.Controllers;

[ApiController]
[Route("api/blog/media")]
public sealed class BlogMediaController(IWebHostEnvironment environment) : ControllerBase
{
    // ponytail: serialize cold image conversions; cached files bypass the gate.
    private static readonly SemaphoreSlim ConversionGate = new(1);

    [HttpGet("{fileName}")]
    public async Task<IActionResult> Cover(string fileName, [FromQuery] int width = 800, CancellationToken ct = default)
    {
        // Only immutable, admin-uploaded local files, and three bounded variants.
        if (width is not (400 or 800 or 1200) ||
            !Regex.IsMatch(fileName, @"^\d{17}-[a-f0-9]{32}\.(png|jpe?g|webp|gif)$", RegexOptions.IgnoreCase))
            return BadRequest();

        var root = Path.Combine(environment.WebRootPath ?? Path.Combine(environment.ContentRootPath, "wwwroot"), "blog-images");
        var source = Path.Combine(root, fileName);
        if (!System.IO.File.Exists(source)) return NotFound();
        var target = Path.Combine(root, "thumbnails", $"{fileName}-{width}-v1.webp");
        if (!System.IO.File.Exists(target))
        {
            await ConversionGate.WaitAsync(ct);
            try
            {
                if (!System.IO.File.Exists(target))
                {
                    using var codec = SKCodec.Create(source);
                    if (codec is null || (long)codec.Info.Width * codec.Info.Height > 40_000_000 ||
                        codec.EncodedOrigin != SKEncodedOrigin.TopLeft) return StatusCode(415);
                    using var bitmap = SKBitmap.Decode(codec);
                    if (bitmap is null) return StatusCode(415);
                    var targetWidth = width;
                    var targetHeight = Math.Max(1, (int)Math.Round((double)bitmap.Height * targetWidth / bitmap.Width));
                    using var resized = bitmap.Resize(new SKImageInfo(targetWidth, targetHeight),
                        new SKSamplingOptions(SKFilterMode.Linear, SKMipmapMode.Linear));
                    if (resized is null) return StatusCode(415);
                    using var image = SKImage.FromBitmap(resized);
                    using var output = image.Encode(SKEncodedImageFormat.Webp, 78);
                    if (output is null) return StatusCode(415);
                    Directory.CreateDirectory(Path.GetDirectoryName(target)!);
                    // Encode completely before publishing the cache entry.
                    var temporary = target + "." + Guid.NewGuid().ToString("N") + ".tmp";
                    try
                    {
                        await System.IO.File.WriteAllBytesAsync(temporary, output.ToArray(), ct);
                        System.IO.File.Move(temporary, target, overwrite: true);
                    }
                    finally { if (System.IO.File.Exists(temporary)) System.IO.File.Delete(temporary); }
                }
            }
            finally { ConversionGate.Release(); }
        }
        Response.Headers.CacheControl = "public, max-age=31536000, immutable";
        return PhysicalFile(target, "image/webp", enableRangeProcessing: true);
    }
}
