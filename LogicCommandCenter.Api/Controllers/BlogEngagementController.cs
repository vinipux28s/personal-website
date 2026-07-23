using System.Security.Claims;
using LogicCommandCenter.Api.Authorization;
using LogicCommandCenter.Api.Models.Blog;
using LogicCommandCenter.Api.Services.Blog;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LogicCommandCenter.Api.Controllers;

/// <summary>Native blog comments and reactions.</summary>
[ApiController]
[Route("api/blog")]
[Produces("application/json")]
public class BlogEngagementController : ControllerBase
{
    private readonly IBlogEngagementService _engagement;

    public BlogEngagementController(IBlogEngagementService engagement)
    {
        _engagement = engagement;
    }

    /// <summary>Add a comment or reply on a published post.</summary>
    [HttpPost("posts/{postId:guid}/comments")]
    [Authorize]
    [ProducesResponseType(typeof(BlogCommentDto), StatusCodes.Status201Created)]
    public async Task<ActionResult<BlogCommentDto>> AddComment(
        Guid postId,
        [FromBody] CreateBlogCommentRequest request,
        CancellationToken ct)
    {
        var comment = await _engagement.AddCommentAsync(postId, RequireUserId(), request, ct);
        return Created($"/api/blog/posts/{postId}/comments/{comment.Id}", comment);
    }

    /// <summary>Soft-delete a comment (author or admin).</summary>
    [HttpDelete("comments/{commentId:guid}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteComment(Guid commentId, CancellationToken ct)
    {
        await _engagement.DeleteCommentAsync(commentId, RequireUserId(), IsAdmin(), ct);
        return NoContent();
    }

    /// <summary>Toggle a reaction on a post or comment.</summary>
    [HttpPost("reactions")]
    [Authorize]
    [ProducesResponseType(typeof(IReadOnlyList<BlogReactionSummaryDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<BlogReactionSummaryDto>>> ToggleReaction(
        [FromBody] ToggleBlogReactionRequest request,
        CancellationToken ct)
    {
        var summary = await _engagement.ToggleReactionAsync(RequireUserId(), request, ct);
        return Ok(summary);
    }

    /// <summary>List registered users who reacted (for reaction insight modal).</summary>
    [HttpGet("reactions/users")]
    [ProducesResponseType(typeof(IReadOnlyList<BlogReactionUserDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<BlogReactionUserDto>>> ReactionUsers(
        [FromQuery] Guid? postId,
        [FromQuery] Guid? commentId,
        [FromQuery] BlogReactionKind? kind,
        CancellationToken ct)
    {
        var users = await _engagement.GetReactionUsersAsync(postId, commentId, kind, ct);
        return Ok(users);
    }

    /// <summary>Admin moderation delete for any comment.</summary>
    [HttpDelete("admin/comments/{commentId:guid}")]
    [Authorize]
    [AdminOnly]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> AdminDeleteComment(Guid commentId, CancellationToken ct)
    {
        await _engagement.DeleteCommentAsync(commentId, RequireUserId(), isAdmin: true, ct);
        return NoContent();
    }

    private Guid RequireUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!Guid.TryParse(claim, out var id))
        {
            throw new UnauthorizedAccessException("Authenticated user id missing.");
        }

        return id;
    }

    private bool IsAdmin() => User.FindFirst("IsAdmin")?.Value == "True";
}
