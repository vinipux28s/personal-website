using LogicCommandCenter.Api.Controllers;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.FileProviders;
using SkiaSharp;

internal static class BlogMediaVerification
{
    public static async Task RunAsync()
    {
        var root = Path.Combine(Path.GetTempPath(), "blog-media-check-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(Path.Combine(root, "blog-images"));
        try
        {
            const string name = "20261101120000000-0123456789abcdef0123456789abcdef.png";
            using (var bitmap = new SKBitmap(1600, 900))
            {
                bitmap.Erase(SKColors.CornflowerBlue);
                using var image = SKImage.FromBitmap(bitmap);
                using var data = image.Encode(SKEncodedImageFormat.Png, 100);
                await File.WriteAllBytesAsync(Path.Combine(root, "blog-images", name), data.ToArray());
            }
            var controller = new BlogMediaController(new TestEnvironment { WebRootPath = root })
            {
                ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() }
            };
            foreach (var width in new[] { 400, 800, 1200 })
            {
                var result = await controller.Cover(name, width) as PhysicalFileResult
                    ?? throw new Exception("A valid upload must produce a cover.");
                using var decoded = SKBitmap.Decode(result.FileName);
                if (result.ContentType != "image/webp" || decoded.Width != width || decoded.Height != width * 9 / 16)
                    throw new Exception("Cover format, size or aspect ratio changed.");
                var written = File.GetLastWriteTimeUtc(result.FileName);
                await controller.Cover(name, width);
                if (File.GetLastWriteTimeUtc(result.FileName) != written) throw new Exception("Cache hit regenerated the image.");
                if (!controller.Response.Headers.CacheControl.ToString().Contains("immutable")) throw new Exception("Cover must be cacheable.");
            }
            if (await controller.Cover(name, 999) is not BadRequestResult ||
                await controller.Cover("../" + name, 800) is not BadRequestResult ||
                await controller.Cover(name.Replace("20261101", "20261102"), 800) is not NotFoundResult)
                throw new Exception("Invalid size, path or missing source was accepted.");
            var corrupt = Path.Combine(root, "blog-images", name.Replace("20261101", "20261103"));
            await File.WriteAllTextAsync(corrupt, "Not an image");
            if (await controller.Cover(Path.GetFileName(corrupt), 800) is not StatusCodeResult { StatusCode: 415 })
                throw new Exception("Invalid image should allow the client to fall back.");
            Console.WriteLine("Blog media: WebP sizes, aspect ratio, disk-cache reuse, cache headers, path/size validation and corrupt-file fallback passed.");
        }
        finally { Directory.Delete(root, recursive: true); }
    }

    private sealed class TestEnvironment : IWebHostEnvironment
    {
        public string WebRootPath { get; set; } = "";
        public IFileProvider WebRootFileProvider { get; set; } = new NullFileProvider();
        public string ApplicationName { get; set; } = "BlogMediaVerification";
        public string EnvironmentName { get; set; } = "Development";
        public string ContentRootPath { get; set; } = "";
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }
}
