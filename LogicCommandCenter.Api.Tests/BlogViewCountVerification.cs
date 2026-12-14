using System.Net;
using System.Reflection;
using System.Text.Json;
using LogicCommandCenter.Api.Authorization;
using LogicCommandCenter.Api.Controllers;
using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Models.Blog;
using LogicCommandCenter.Api.Services.Blog;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Npgsql;

internal static class BlogViewCountVerification
{
    public static async Task RunUnitAsync()
    {
        VerifyDtoDefaults();
        VerifyEndpointAttributes();
        VerifyCacheKeyPrivacy();
        VerifyModelSnapshotHasNoPendingChanges();
        await VerifyControllerDeduplicationAsync();

        Console.WriteLine("Blog view count unit verification passed.");
    }

    // TEST_BLOG_DATABASE_CONNECTION must point to local PostgreSQL. Uses and removes its own schema.
    public static async Task RunPostgresAsync()
    {
        var connection = new NpgsqlConnectionStringBuilder(
            Environment.GetEnvironmentVariable("TEST_BLOG_DATABASE_CONNECTION")
            ?? throw new InvalidOperationException("Set TEST_BLOG_DATABASE_CONNECTION to local PostgreSQL."));
        Assert(connection.Host is "localhost" or "127.0.0.1" or "::1", "This check must use local PostgreSQL.");

        var schema = "blog_views_verify_" + Guid.NewGuid().ToString("N");
        connection.SearchPath = schema;
        connection.Pooling = false;

        await using var sql = new NpgsqlConnection(connection.ConnectionString);
        await sql.OpenAsync();
        await using (var create = new NpgsqlCommand($"CREATE SCHEMA \"{schema}\"", sql))
            await create.ExecuteNonQueryAsync();

        try
        {
            var options = new DbContextOptionsBuilder<LogicCommandCenterContext>()
                .UseNpgsql(connection.ConnectionString, postgres => postgres.MigrationsHistoryTable("__EFMigrationsHistory", schema))
                .Options;

            await using var db = new LogicCommandCenterContext(options);
            await db.GetService<IMigrator>().MigrateAsync("20261013081629_AssistantKnowledgeSync");

            var author = new User
            {
                Id = Guid.NewGuid(),
                Name = "View count verification",
                Provider = "test",
                ProviderId = schema,
                Email = "views@example.test"
            };
            db.Users.Add(author);
            await db.SaveChangesAsync();

            var legacyId = Guid.NewGuid();
            var legacyUpdatedAt = new DateTime(2026, 1, 15, 10, 30, 0, DateTimeKind.Utc);
            var legacyPublishedAt = new DateTime(2026, 1, 10, 8, 0, 0, DateTimeKind.Utc);
            await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO "BlogPosts" ("Id", "Slug", "Title", "Excerpt", "ContentMarkdown", "ImageUrls", "Status", "IsPinned", "Tags", "ReadingTimeMinutes", "AuthorId", "CreatedAt", "UpdatedAt", "PublishedAt")
                VALUES ({legacyId}, 'legacy-view-article', 'Legacy article', 'Legacy excerpt', 'Legacy body', ARRAY[]::text[], 1, false, ARRAY[]::text[], 2, {author.Id}, {legacyPublishedAt}, {legacyUpdatedAt}, {legacyPublishedAt})
                """);

            await db.Database.MigrateAsync();
            Assert(!db.Database.HasPendingModelChanges(), "EF Core model snapshot must have zero pending model changes.");

            var migratedPost = await db.BlogPosts.AsNoTracking().SingleAsync(p => p.Id == legacyId);
            Assert(migratedPost.ViewCount == 0, "Legacy posts must default to ViewCount == 0 after migration.");

            var service = new BlogPostService(
                db,
                NullLogger<BlogPostService>.Instance,
                new ConfigurationBuilder().Build());

            var initialList = await service.ListAsync(null, null, false, null, default);
            Assert(initialList.Single(p => p.Id == legacyId).ViewCount == 0, "ListAsync must return ViewCount == 0 before views.");
            var initialDetail = await service.GetBySlugAsync("legacy-view-article", false, null, default);
            Assert(initialDetail is not null && initialDetail.ViewCount == 0, "GetBySlugAsync must return ViewCount == 0 before views.");

            // Published increment updates ViewCount atomically without mutating UpdatedAt
            var firstView = await service.RecordViewAsync(legacyId, shouldIncrement: true, default);
            Assert(firstView == new BlogPostViewCountDto(legacyId, 1, true), "First published view should increment to 1 with Counted=true.");

            db.ChangeTracker.Clear();
            var afterFirstView = await db.BlogPosts.AsNoTracking().SingleAsync(p => p.Id == legacyId);
            Assert(afterFirstView.ViewCount == 1, "Incremented ViewCount must persist in PostgreSQL.");
            Assert(afterFirstView.UpdatedAt == legacyUpdatedAt, "Recording a view must NOT mutate UpdatedAt.");

            var listAfterView = await service.ListAsync(null, null, false, null, default);
            Assert(listAfterView.Single(p => p.Id == legacyId).ViewCount == 1, "ListAsync must map updated ViewCount.");
            var detailAfterView = await service.GetByIdAsync(legacyId, null, default);
            Assert(detailAfterView is not null && detailAfterView.ViewCount == 1, "GetByIdAsync must map updated ViewCount.");

            // Dedup / no-increment read returns current count without mutating ViewCount or UpdatedAt
            var dedupRead = await service.RecordViewAsync(legacyId, shouldIncrement: false, default);
            Assert(dedupRead == new BlogPostViewCountDto(legacyId, 1, false), "No-increment read should return current ViewCount with Counted=false.");

            var afterDedup = await db.BlogPosts.AsNoTracking().SingleAsync(p => p.Id == legacyId);
            Assert(afterDedup.ViewCount == 1 && afterDedup.UpdatedAt == legacyUpdatedAt, "No-increment read must not mutate ViewCount or UpdatedAt.");

            // Draft post must return null for both increment and no-increment paths
            var draft = await service.CreateAsync(
                new CreateBlogPostRequest { Title = "Draft post", ContentMarkdown = "Unpublished content" },
                author.Id,
                default);
            Assert(await service.RecordViewAsync(draft.Id, shouldIncrement: true, default) is null, "Incrementing a draft view must return null.");
            Assert(await service.RecordViewAsync(draft.Id, shouldIncrement: false, default) is null, "Reading a draft view must return null.");
            Assert((await db.BlogPosts.AsNoTracking().SingleAsync(p => p.Id == draft.Id)).ViewCount == 0, "Draft ViewCount must stay 0.");

            // Non-existent post must return null
            Assert(await service.RecordViewAsync(Guid.NewGuid(), shouldIncrement: true, default) is null, "Unknown post must return null.");

            // End-to-end controller verification with real PostgreSQL service + MemoryCache
            using var cache = new MemoryCache(new MemoryCacheOptions());
            var controller = CreateController(service, cache, "198.51.100.10");

            var ok1 = (await controller.RecordView(legacyId, default)).Result as OkObjectResult;
            Assert(ok1?.Value is BlogPostViewCountDto { ViewCount: 2, Counted: true }, "Controller first view from IP 1 should increment to 2.");

            var ok2 = (await controller.RecordView(legacyId, default)).Result as OkObjectResult;
            Assert(ok2?.Value is BlogPostViewCountDto { ViewCount: 2, Counted: false }, "Controller repeat view from IP 1 within cooldown should deduplicate.");

            controller.ControllerContext.HttpContext.Connection.RemoteIpAddress = IPAddress.Parse("198.51.100.11");
            var ok3 = (await controller.RecordView(legacyId, default)).Result as OkObjectResult;
            Assert(ok3?.Value is BlogPostViewCountDto { ViewCount: 3, Counted: true }, "Controller view from IP 2 should increment to 3.");

            var draftResult = (await controller.RecordView(draft.Id, default)).Result as NotFoundObjectResult;
            Assert(draftResult is not null, "Controller must return 404 NotFound for drafts.");

            var finalRow = await db.BlogPosts.AsNoTracking().SingleAsync(p => p.Id == legacyId);
            Assert(finalRow.ViewCount == 3 && finalRow.UpdatedAt == legacyUpdatedAt, "Final ViewCount must be 3 and UpdatedAt must remain untouched.");

            Console.WriteLine("PostgreSQL blog view count verification passed: migration, default 0, atomic increment without UpdatedAt mutation, draft protection, dedup read, and controller integration.");
        }
        finally
        {
            await using var drop = new NpgsqlCommand($"DROP SCHEMA \"{schema}\" CASCADE", sql);
            await drop.ExecuteNonQueryAsync();
        }
    }

    private static void VerifyDtoDefaults()
    {
        var listDefault = new BlogPostListItemDto(
            Guid.NewGuid(), "slug", "title", "excerpt", [], BlogPostStatus.Published, [], 2, DateTime.UtcNow, 0, 0, []);
        Assert(listDefault.ViewCount == 0, "BlogPostListItemDto.ViewCount must default to 0.");

        var listWithCount = new BlogPostListItemDto(
            Guid.NewGuid(), "slug", "title", "excerpt", [], BlogPostStatus.Published, [], 2, DateTime.UtcNow, 0, 0, [], true, 42);
        Assert(listWithCount.ViewCount == 42, "BlogPostListItemDto.ViewCount must preserve provided value.");

        var detailDefault = new BlogPostDetailDto(
            Guid.NewGuid(), "slug", "title", "excerpt", "body", [], BlogPostStatus.Published, [], 2,
            DateTime.UtcNow, DateTime.UtcNow, DateTime.UtcNow,
            new BlogAuthorDto(Guid.NewGuid(), "Author", null),
            null, null, null, [], [], []);
        Assert(detailDefault.ViewCount == 0, "BlogPostDetailDto.ViewCount must default to 0.");

        var detailWithCount = detailDefault with { ViewCount = 99 };
        Assert(detailWithCount.ViewCount == 99, "BlogPostDetailDto.ViewCount must preserve provided value.");

        var postId = Guid.NewGuid();
        var viewDto = new BlogPostViewCountDto(postId, 7, true);
        Assert(viewDto.PostId == postId && viewDto.ViewCount == 7 && viewDto.Counted, "BlogPostViewCountDto fields must match contract.");
    }

    private static void VerifyEndpointAttributes()
    {
        var method = typeof(BlogPostsController).GetMethod(nameof(BlogPostsController.RecordView))
            ?? throw new InvalidOperationException("BlogPostsController.RecordView must exist.");

        var httpPost = method.GetCustomAttribute<HttpPostAttribute>();
        Assert(httpPost?.Template == "{id:guid}/views", "RecordView must have [HttpPost(\"{id:guid}/views\")].");
        Assert(method.GetCustomAttribute<AllowAnonymousAttribute>() is not null, "RecordView must have [AllowAnonymous].");
        Assert(method.GetCustomAttribute<AuthorizeAttribute>() is null, "RecordView must not require authentication.");
        Assert(method.GetCustomAttribute<AdminOnlyAttribute>() is null, "RecordView must not require admin role.");
    }

    private static void VerifyCacheKeyPrivacy()
    {
        var postA = Guid.NewGuid();
        var postB = Guid.NewGuid();
        const string ipA = "203.0.113.42";
        const string ipB = "203.0.113.99";

        var key1 = BlogPostsController.BuildViewDedupCacheKey(postA, ipA);
        var key2 = BlogPostsController.BuildViewDedupCacheKey(postA, ipA);
        var keyDiffIp = BlogPostsController.BuildViewDedupCacheKey(postA, ipB);
        var keyDiffPost = BlogPostsController.BuildViewDedupCacheKey(postB, ipA);

        Assert(!key1.Contains(ipA, StringComparison.Ordinal), "Dedup cache key must hash client IP rather than storing raw IP.");
        Assert(key1 == key2, "Dedup cache key must be deterministic for the same post and IP.");
        Assert(key1 != keyDiffIp, "Different client IPs must produce different dedup cache keys.");
        Assert(key1 != keyDiffPost, "Different posts must produce different dedup cache keys.");
    }

    private static void VerifyModelSnapshotHasNoPendingChanges()
    {
        var options = new DbContextOptionsBuilder<LogicCommandCenterContext>()
            .UseNpgsql("Host=localhost;Database=model_check_only")
            .Options;
        using var db = new LogicCommandCenterContext(options);
        Assert(!db.Database.HasPendingModelChanges(), "EF Core model must match LogicCommandCenterContextModelSnapshot with zero pending model changes.");
    }

    private static async Task VerifyControllerDeduplicationAsync()
    {
        var postA = Guid.NewGuid();
        var postB = Guid.NewGuid();
        var draftId = Guid.NewGuid();

        var fakeService = new FakeBlogPostService(new Dictionary<Guid, int>
        {
            [postA] = 0,
            [postB] = 10
        });
        using var cache = new MemoryCache(new MemoryCacheOptions());
        var controller = CreateController(fakeService, cache, "198.51.100.5");

        // First view for IP 1 -> counted
        var r1 = (await controller.RecordView(postA, default)).Result as OkObjectResult;
        Assert(r1?.Value is BlogPostViewCountDto { PostId: var id1, ViewCount: 1, Counted: true } && id1 == postA,
            "First request from an IP should increment and return Counted=true.");
        Assert(fakeService.LastShouldIncrement == true, "First request should pass shouldIncrement=true.");

        // Second view for same IP within 30m -> deduplicated
        var r2 = (await controller.RecordView(postA, default)).Result as OkObjectResult;
        Assert(r2?.Value is BlogPostViewCountDto { ViewCount: 1, Counted: false },
            "Second request from same IP within cooldown should return Counted=false without incrementing.");
        Assert(fakeService.LastShouldIncrement == false, "Deduplicated request should pass shouldIncrement=false.");

        // Same IP on a different post -> counted
        var rOtherPost = (await controller.RecordView(postB, default)).Result as OkObjectResult;
        Assert(rOtherPost?.Value is BlogPostViewCountDto { PostId: var idB, ViewCount: 11, Counted: true } && idB == postB,
            "Same IP viewing a different post should be counted.");

        // Different IP on postA -> counted
        controller.ControllerContext.HttpContext.Connection.RemoteIpAddress = IPAddress.Parse("198.51.100.6");
        var rDiffIp = (await controller.RecordView(postA, default)).Result as OkObjectResult;
        Assert(rDiffIp?.Value is BlogPostViewCountDto { ViewCount: 2, Counted: true },
            "Different IP viewing postA should increment.");

        // Missing/draft post -> 404 NotFound with expected message and NO cache entry stored
        var notFound = (await controller.RecordView(draftId, default)).Result as NotFoundObjectResult;
        Assert(notFound is not null, "Draft or missing post should return 404 NotFound.");
        var notFoundJson = JsonSerializer.SerializeToElement(notFound!.Value);
        Assert(notFoundJson.GetProperty("message").GetString() == "Blog post not found.",
            "404 payload should include expected message.");

        // Once published, the same IP should still be counted because the 404 did not set a cooldown entry
        fakeService.PublishedCounts[draftId] = 0;
        var afterPublish = (await controller.RecordView(draftId, default)).Result as OkObjectResult;
        Assert(afterPublish?.Value is BlogPostViewCountDto { ViewCount: 1, Counted: true },
            "Prior 404 must not poison cooldown cache after post is published.");

        // Null RemoteIpAddress falls back to "unknown" and deduplicates
        controller.ControllerContext.HttpContext.Connection.RemoteIpAddress = null;
        var unknown1 = (await controller.RecordView(postA, default)).Result as OkObjectResult;
        var unknown2 = (await controller.RecordView(postA, default)).Result as OkObjectResult;
        Assert(unknown1?.Value is BlogPostViewCountDto { ViewCount: 3, Counted: true },
            "Null RemoteIpAddress should fall back to 'unknown' and count first view.");
        Assert(unknown2?.Value is BlogPostViewCountDto { ViewCount: 3, Counted: false },
            "Null RemoteIpAddress should deduplicate subsequent views.");
    }

    private static BlogPostsController CreateController(IBlogPostService service, IMemoryCache cache, string ip)
    {
        var httpContext = new DefaultHttpContext();
        httpContext.Connection.RemoteIpAddress = IPAddress.Parse(ip);
        return new BlogPostsController(
            service,
            null!,
            new ConfigurationBuilder().Build(),
            null!,
            cache,
            NullLogger<BlogPostsController>.Instance)
        {
            ControllerContext = new ControllerContext { HttpContext = httpContext }
        };
    }

    private static void Assert(bool condition, string message)
    {
        if (!condition) throw new InvalidOperationException(message);
    }

    private sealed class FakeBlogPostService(Dictionary<Guid, int> publishedCounts) : IBlogPostService
    {
        public Dictionary<Guid, int> PublishedCounts { get; } = publishedCounts;
        public bool? LastShouldIncrement { get; private set; }

        public Task<BlogPostViewCountDto?> RecordViewAsync(Guid id, bool shouldIncrement, CancellationToken cancellationToken = default)
        {
            LastShouldIncrement = shouldIncrement;
            if (!PublishedCounts.TryGetValue(id, out var count))
            {
                return Task.FromResult<BlogPostViewCountDto?>(null);
            }

            if (shouldIncrement)
            {
                count++;
                PublishedCounts[id] = count;
            }

            return Task.FromResult<BlogPostViewCountDto?>(new BlogPostViewCountDto(id, count, shouldIncrement));
        }

        public Task<IReadOnlyList<BlogPostListItemDto>> ListAsync(string? search, string? tag, bool includeDrafts, Guid? viewerId, CancellationToken ct) =>
            throw new NotSupportedException();
        public Task<BlogPostDetailDto?> GetBySlugAsync(string slug, bool includeDrafts, Guid? viewerId, CancellationToken ct) =>
            throw new NotSupportedException();
        public Task<BlogPostDetailDto?> GetByIdAsync(Guid id, Guid? viewerId, CancellationToken ct) =>
            throw new NotSupportedException();
        public Task<BlogPostDetailDto> CreateAsync(CreateBlogPostRequest request, Guid authorId, CancellationToken ct) =>
            throw new NotSupportedException();
        public Task<BlogPostDetailDto> UpdateAsync(Guid id, UpdateBlogPostRequest request, CancellationToken ct) =>
            throw new NotSupportedException();
        public Task DeleteAsync(Guid id, CancellationToken ct) =>
            throw new NotSupportedException();
        public Task<BlogPostDetailDto> SetStatusAsync(Guid id, BlogPostStatus status, CancellationToken ct) =>
            throw new NotSupportedException();
        public Task<BlogPostDetailDto> SetPinnedAsync(Guid id, bool isPinned, CancellationToken ct) =>
            throw new NotSupportedException();
    }
}
