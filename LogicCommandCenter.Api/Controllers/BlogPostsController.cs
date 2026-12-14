using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using LogicCommandCenter.Api.Authorization;
using LogicCommandCenter.Api.Models.Blog;
using LogicCommandCenter.Api.Services.Blog;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Caching.Memory;

namespace LogicCommandCenter.Api.Controllers;

/// <summary>
/// Public and admin endpoints for the blog command center.
/// </summary>
[ApiController]
[Route("api/blog/posts")]
[Produces("application/json")]
public class BlogPostsController : ControllerBase
{
    private static readonly HashSet<string> AllowedImageContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/gif",
        "image/jpeg",
        "image/png",
        "image/webp"
    };

    private static readonly HashSet<string> AllowedImageExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".gif",
        ".jpg",
        ".jpeg",
        ".png",
        ".webp"
    };

    private static readonly TimeSpan ViewDeduplicationWindow = TimeSpan.FromMinutes(30);

    private readonly IBlogPostService _posts;
    private readonly IBlogPublishOrchestrator _publish;
    private readonly IConfiguration _configuration;
    private readonly IWebHostEnvironment _environment;
    private readonly IMemoryCache _memoryCache;
    private readonly ILogger<BlogPostsController> _logger;

    public BlogPostsController(
        IBlogPostService posts,
        IBlogPublishOrchestrator publish,
        IConfiguration configuration,
        IWebHostEnvironment environment,
        IMemoryCache memoryCache,
        ILogger<BlogPostsController> logger)
    {
        _posts = posts;
        _publish = publish;
        _configuration = configuration;
        _environment = environment;
        _memoryCache = memoryCache;
        _logger = logger;
    }

    /// <summary>List published posts (admins may include drafts).</summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<BlogPostListItemDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<BlogPostListItemDto>>> List(
        [FromQuery] string? search,
        [FromQuery] string? tag,
        [FromQuery] bool includeDrafts = false,
        CancellationToken ct = default)
    {
        var isAdmin = IsAdmin();
        var items = await _posts.ListAsync(search, tag, includeDrafts && isAdmin, TryGetUserId(), ct);
        return Ok(items);
    }

    /// <summary>Get a post by slug. Drafts require admin.</summary>
    [HttpGet("by-slug/{slug}")]
    [ProducesResponseType(typeof(BlogPostDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<BlogPostDetailDto>> GetBySlug(string slug, CancellationToken ct)
    {
        var post = await _posts.GetBySlugAsync(slug, includeDrafts: IsAdmin(), TryGetUserId(), ct);
        return post is null ? NotFound() : Ok(post);
    }

    /// <summary>Record a public view for a published post with per-IP cooldown deduplication.</summary>
    [HttpPost("{id:guid}/views")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(BlogPostViewCountDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<BlogPostViewCountDto>> RecordView(Guid id, CancellationToken cancellationToken)
    {
        var clientIp = HttpContext?.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var cacheKey = BuildViewDedupCacheKey(id, clientIp);
        var recentlyViewed = _memoryCache.TryGetValue(cacheKey, out _);

        var result = await _posts.RecordViewAsync(id, shouldIncrement: !recentlyViewed, cancellationToken);
        if (result is null)
        {
            return NotFound(new { message = "Blog post not found." });
        }

        if (result.Counted)
        {
            var entryOptions = new MemoryCacheEntryOptions()
                .SetAbsoluteExpiration(ViewDeduplicationWindow);
            _memoryCache.Set(cacheKey, true, entryOptions);
        }

        return Ok(result);
    }

    /// <summary>Get a post by id (admin).</summary>
    [HttpGet("{id:guid}")]
    [Authorize]
    [AdminOnly]
    [ProducesResponseType(typeof(BlogPostDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<BlogPostDetailDto>> GetById(Guid id, CancellationToken ct)
    {
        var post = await _posts.GetByIdAsync(id, TryGetUserId(), ct);
        return post is null ? NotFound() : Ok(post);
    }

    /// <summary>Create a draft post (admin).</summary>
    [HttpPost]
    [Authorize]
    [AdminOnly]
    [ProducesResponseType(typeof(BlogPostDetailDto), StatusCodes.Status201Created)]
    public async Task<ActionResult<BlogPostDetailDto>> Create([FromBody] CreateBlogPostRequest request, CancellationToken ct)
    {
        var userId = RequireUserId();
        var post = await _posts.CreateAsync(request, userId, ct);
        return CreatedAtAction(nameof(GetById), new { id = post.Id }, post);
    }

    /// <summary>Update a post (admin).</summary>
    [HttpPut("{id:guid}")]
    [Authorize]
    [AdminOnly]
    [ProducesResponseType(typeof(BlogPostDetailDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<BlogPostDetailDto>> Update(Guid id, [FromBody] UpdateBlogPostRequest request, CancellationToken ct)
    {
        var post = await _posts.UpdateAsync(id, request, ct);
        return Ok(post);
    }

    /// <summary>Pin or unpin a post in the blog list (admin).</summary>
    [HttpPut("{id:guid}/pin")]
    [Authorize]
    [AdminOnly]
    [ProducesResponseType(typeof(BlogPostDetailDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<BlogPostDetailDto>> SetPin(Guid id, [FromBody] SetBlogPostPinRequest request, CancellationToken ct)
    {
        return Ok(await _posts.SetPinnedAsync(id, request.IsPinned, ct));
    }

    /// <summary>Upload post images and return direct URLs for ordered image assets.</summary>
    [HttpPost("media")]
    [Authorize]
    [AdminOnly]
    [RequestSizeLimit(200_000_000)]
    [ProducesResponseType(typeof(BlogImageUploadResultDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<BlogImageUploadResultDto>> UploadMedia(CancellationToken ct)
    {
        if (!Request.HasFormContentType)
        {
            return BadRequest(new { message = "Expected multipart/form-data." });
        }

        var form = await Request.ReadFormAsync(ct);
        var files = form.Files;
        if (files.Count == 0)
        {
            return BadRequest(new { message = "Select at least one image." });
        }

        var uploadRoot = Path.Combine(_environment.WebRootPath ?? Path.Combine(_environment.ContentRootPath, "wwwroot"), "blog-images");
        Directory.CreateDirectory(uploadRoot);

        var uploaded = new List<BlogImageUploadDto>();
        foreach (var file in files)
        {
            ct.ThrowIfCancellationRequested();
            var extension = Path.GetExtension(file.FileName);
            if (file.Length == 0 ||
                !AllowedImageContentTypes.Contains(file.ContentType) ||
                !AllowedImageExtensions.Contains(extension))
            {
                return BadRequest(new { message = $"Unsupported image file: {file.FileName}" });
            }

            var storedName = $"{DateTime.UtcNow:yyyyMMddHHmmssfff}-{Guid.NewGuid():N}{extension.ToLowerInvariant()}";
            var storedPath = Path.Combine(uploadRoot, storedName);
            await using (var stream = System.IO.File.Create(storedPath))
            {
                await file.CopyToAsync(stream, ct);
            }

            uploaded.Add(new BlogImageUploadDto(
                BuildPublicMediaUrl(storedName),
                file.FileName,
                file.Length));
        }

        return Ok(new BlogImageUploadResultDto(uploaded));
    }

    /// <summary>Delete a post (admin).</summary>
    [HttpDelete("{id:guid}")]
    [Authorize]
    [AdminOnly]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await _posts.DeleteAsync(id, ct);
        return NoContent();
    }

    /// <summary>Generate LinkedIn/X copy + social image suggestion via Groq (admin).</summary>
    [HttpPost("{id:guid}/repurpose")]
    [Authorize]
    [AdminOnly]
    [ProducesResponseType(typeof(SocialRepurposeResultDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status502BadGateway)]
    public async Task<ActionResult<SocialRepurposeResultDto>> Repurpose(
        Guid id,
        [FromBody] RepurposeSocialCopyRequest? request,
        CancellationToken ct)
    {
        try
        {
            var result = await _publish.RepurposeAsync(id, request ?? new RepurposeSocialCopyRequest(), ct);
            return Ok(result);
        }
        catch (HttpRequestException)
        {
            _logger.LogWarning("Social repurposing provider failed for post {PostId}", id);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                error = "social_repurpose_failed",
                message = "Social copy could not be generated. Try again; your saved draft was kept."
            });
        }
    }

    /// <summary>
    /// Publish locally and optionally dispatch to Buffer (LinkedIn/X) and DEV.to (admin).
    /// External failures do not roll back local publish.
    /// </summary>
    [HttpPost("{id:guid}/publish")]
    [Authorize]
    [AdminOnly]
    [ProducesResponseType(typeof(PublishBlogPostResultDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<PublishBlogPostResultDto>> Publish(
        Guid id,
        [FromBody] PublishBlogPostRequest? request,
        CancellationToken ct)
    {
        var siteUrl = _configuration["FrontendUrl"] ?? string.Empty;
        var result = await _publish.PublishAsync(id, request ?? new PublishBlogPostRequest(), siteUrl, ct);
        _logger.LogInformation(
            "Publish endpoint completed post={PostId} buffer={Buffer} devto={DevTo}",
            id, result.BufferDispatched, result.DevToDispatched);
        return Ok(result);
    }

    /// <summary>Refresh publication links and engagement from Buffer (admin).</summary>
    [HttpPost("{id:guid}/social-metrics/refresh")]
    [Authorize]
    [AdminOnly]
    public async Task<ActionResult<BlogPostDetailDto>> RefreshSocialMetrics(Guid id, CancellationToken ct)
    {
        await _publish.SyncMetricsForPublishedPostsAsync(ct, id);
        var post = await _posts.GetByIdAsync(id, TryGetUserId(), ct);
        return post is null ? NotFound() : Ok(post);
    }

    /// <summary>Revert a post to draft (admin).</summary>
    [HttpPost("{id:guid}/unpublish")]
    [Authorize]
    [AdminOnly]
    [ProducesResponseType(typeof(BlogPostDetailDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<BlogPostDetailDto>> Unpublish(Guid id, CancellationToken ct)
    {
        var post = await _posts.SetStatusAsync(id, BlogPostStatus.Draft, ct);
        return Ok(post);
    }

    private Guid? TryGetUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return Guid.TryParse(claim, out var id) ? id : null;
    }

    private Guid RequireUserId() =>
        TryGetUserId() ?? throw new UnauthorizedAccessException("Authenticated user id missing.");

    private bool IsAdmin() => User.FindFirst("IsAdmin")?.Value == "True";

    internal static string BuildViewDedupCacheKey(Guid postId, string clientIp)
    {
        var ipHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(clientIp)));
        return $"blog:view:{postId:N}:{ipHash}";
    }

    private string BuildPublicMediaUrl(string storedName)
    {
        var configuredBaseUrl = _configuration["Blog:MediaPublicBaseUrl"];
        var baseUrl = string.IsNullOrWhiteSpace(configuredBaseUrl)
            ? $"{Request.Scheme}://{Request.Host}"
            : configuredBaseUrl.TrimEnd('/');

        return $"{baseUrl}/blog-images/{Uri.EscapeDataString(storedName)}";
    }
}
