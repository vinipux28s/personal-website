using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Models.Blog;
using Microsoft.EntityFrameworkCore;

namespace LogicCommandCenter.Api.Services.Blog;

public interface IBlogEngagementService
{
    Task<BlogCommentDto> AddCommentAsync(Guid postId, Guid userId, CreateBlogCommentRequest request, CancellationToken ct);
    Task DeleteCommentAsync(Guid commentId, Guid userId, bool isAdmin, CancellationToken ct);
    Task<IReadOnlyList<BlogReactionSummaryDto>> ToggleReactionAsync(Guid userId, ToggleBlogReactionRequest request, CancellationToken ct);
    Task<IReadOnlyList<BlogReactionUserDto>> GetReactionUsersAsync(Guid? postId, Guid? commentId, BlogReactionKind? kind, CancellationToken ct);
}

public sealed class BlogEngagementService : IBlogEngagementService
{
    private readonly LogicCommandCenterContext _db;
    private readonly ILogger<BlogEngagementService> _logger;

    public BlogEngagementService(LogicCommandCenterContext db, ILogger<BlogEngagementService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task<BlogCommentDto> AddCommentAsync(
        Guid postId,
        Guid userId,
        CreateBlogCommentRequest request,
        CancellationToken ct)
    {
        var post = await _db.BlogPosts.AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == postId && p.Status == BlogPostStatus.Published, ct)
            ?? throw new KeyNotFoundException("Published post not found.");

        if (request.ParentId.HasValue)
        {
            var parent = await _db.BlogComments.AsNoTracking()
                .FirstOrDefaultAsync(c => c.Id == request.ParentId && c.PostId == postId && !c.IsDeleted, ct)
                ?? throw new ArgumentException("Parent comment not found on this post.");
        }

        var comment = new BlogComment
        {
            Id = Guid.NewGuid(),
            PostId = post.Id,
            UserId = userId,
            ParentId = request.ParentId,
            Content = request.Content.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        _db.BlogComments.Add(comment);
        await _db.SaveChangesAsync(ct);

        _logger.LogInformation(
            "Blog comment {CommentId} on post {PostId} by user {UserId}",
            comment.Id, postId, userId);

        var loaded = await _db.BlogComments
            .AsNoTracking()
            .Include(c => c.User)
            .Include(c => c.Reactions).ThenInclude(r => r.User)
            .Include(c => c.Replies).ThenInclude(r => r.User)
            .Include(c => c.Replies).ThenInclude(r => r.Reactions).ThenInclude(rr => rr.User)
            .FirstAsync(c => c.Id == comment.Id, ct);

        return BlogPostService.MapComment(loaded, userId);
    }

    public async Task DeleteCommentAsync(Guid commentId, Guid userId, bool isAdmin, CancellationToken ct)
    {
        var comment = await _db.BlogComments.FirstOrDefaultAsync(c => c.Id == commentId, ct)
            ?? throw new KeyNotFoundException("Comment not found.");

        if (!isAdmin && comment.UserId != userId)
        {
            throw new UnauthorizedAccessException("You can only delete your own comments.");
        }

        comment.IsDeleted = true;
        comment.Content = string.Empty;
        comment.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        _logger.LogInformation(
            "Soft-deleted blog comment {CommentId} by actor {UserId} admin={IsAdmin}",
            commentId, userId, isAdmin);
    }

    public async Task<IReadOnlyList<BlogReactionSummaryDto>> ToggleReactionAsync(
        Guid userId,
        ToggleBlogReactionRequest request,
        CancellationToken ct)
    {
        if (request.PostId.HasValue == request.CommentId.HasValue)
        {
            throw new ArgumentException("Provide exactly one of PostId or CommentId.");
        }

        if (request.PostId.HasValue)
        {
            var exists = await _db.BlogPosts.AnyAsync(
                p => p.Id == request.PostId && p.Status == BlogPostStatus.Published, ct);
            if (!exists)
            {
                throw new KeyNotFoundException("Published post not found.");
            }
        }
        else
        {
            var exists = await _db.BlogComments.AnyAsync(
                c => c.Id == request.CommentId && !c.IsDeleted, ct);
            if (!exists)
            {
                throw new KeyNotFoundException("Comment not found.");
            }
        }

        var existing = await _db.BlogReactions.FirstOrDefaultAsync(r =>
            r.UserId == userId &&
            r.Kind == request.Kind &&
            r.PostId == request.PostId &&
            r.CommentId == request.CommentId, ct);

        if (existing is not null)
        {
            _db.BlogReactions.Remove(existing);
            await _db.SaveChangesAsync(ct);
            _logger.LogInformation(
                "Removed reaction {Kind} by {UserId} post={PostId} comment={CommentId}",
                request.Kind, userId, request.PostId, request.CommentId);
        }
        else
        {
            _db.BlogReactions.Add(new BlogReaction
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                Kind = request.Kind,
                PostId = request.PostId,
                CommentId = request.CommentId,
                CreatedAt = DateTime.UtcNow
            });
            await _db.SaveChangesAsync(ct);
            _logger.LogInformation(
                "Added reaction {Kind} by {UserId} post={PostId} comment={CommentId}",
                request.Kind, userId, request.PostId, request.CommentId);
        }

        var reactions = await _db.BlogReactions
            .AsNoTracking()
            .Where(r => r.PostId == request.PostId && r.CommentId == request.CommentId)
            .ToListAsync(ct);

        return BlogPostService.SummarizeReactions(reactions, userId);
    }

    public async Task<IReadOnlyList<BlogReactionUserDto>> GetReactionUsersAsync(
        Guid? postId,
        Guid? commentId,
        BlogReactionKind? kind,
        CancellationToken ct)
    {
        if (postId.HasValue == commentId.HasValue)
        {
            throw new ArgumentException("Provide exactly one of postId or commentId.");
        }

        var query = _db.BlogReactions
            .AsNoTracking()
            .Include(r => r.User)
            .Where(r => r.PostId == postId && r.CommentId == commentId);

        if (kind.HasValue)
        {
            query = query.Where(r => r.Kind == kind);
        }

        var rows = await query.OrderByDescending(r => r.CreatedAt).ToListAsync(ct);
        return rows
            .Select(r => new BlogReactionUserDto(
                r.UserId,
                r.User?.Name ?? "User",
                r.User?.AvatarUrl,
                r.Kind))
            .ToList();
    }
}
