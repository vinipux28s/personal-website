using System.Reflection;
using LogicCommandCenter.Api.Authorization;
using LogicCommandCenter.Api.Controllers;
using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Models.Blog;
using LogicCommandCenter.Api.Services.Blog;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.Logging.Abstractions;
using Npgsql;

// TEST_BLOG_DATABASE_CONNECTION must point to local PostgreSQL. Uses and removes its own schema.
internal static class BlogPinningVerification
{
    public static async Task RunAsync()
    {
        var connection = new NpgsqlConnectionStringBuilder(
            Environment.GetEnvironmentVariable("TEST_BLOG_DATABASE_CONNECTION")
            ?? throw new InvalidOperationException("Set TEST_BLOG_DATABASE_CONNECTION to local PostgreSQL."));
        Assert(connection.Host is "localhost" or "127.0.0.1" or "::1", "This check must use local PostgreSQL.");
        var schema = "blog_pin_verify_" + Guid.NewGuid().ToString("N");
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
            await db.GetService<IMigrator>().MigrateAsync("20261007083015_NullableBlogSocialMetrics");
            var author = new User { Id = Guid.NewGuid(), Name = "Pin verification", Provider = "test", ProviderId = schema, Email = "viniwell2807@gmail.com", IsAdmin = true };
            db.Users.Add(author);
            await db.SaveChangesAsync();
            var legacyId = Guid.NewGuid();
            await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO "BlogPosts" ("Id", "Slug", "Title", "Excerpt", "ContentMarkdown", "ImageUrls", "Status", "Tags", "ReadingTimeMinutes", "AuthorId", "CreatedAt", "UpdatedAt", "PublishedAt")
                VALUES ({legacyId}, 'older-published', 'Older article', 'Older excerpt', 'Original content', ARRAY[]::text[], 1, ARRAY[]::text[], 1, {author.Id}, {DateTime.UtcNow.AddDays(-1)}, {DateTime.UtcNow.AddDays(-1)}, {DateTime.UtcNow.AddDays(-1)})
                """);
            await db.Database.MigrateAsync();
            Assert(!(await db.BlogPosts.SingleAsync(post => post.Id == legacyId)).IsPinned, "Existing posts must remain unpinned after migration.");
            var service = new BlogPostService(db, NullLogger<BlogPostService>.Instance, new Microsoft.Extensions.Configuration.ConfigurationBuilder().Build());
            var newer = await service.CreateAsync(new CreateBlogPostRequest { Title = "Newer article", ContentMarkdown = "Newer content" }, author.Id, default);
            await service.SetStatusAsync(newer.Id, BlogPostStatus.Published, default);
            await service.SetPinnedAsync(legacyId, true, default);
            await service.SetPinnedAsync(legacyId, true, default);
            var draft = await service.CreateAsync(new CreateBlogPostRequest { Title = "Private draft", ContentMarkdown = "Private" }, author.Id, default);
            await service.SetPinnedAsync(draft.Id, true, default);
            db.ChangeTracker.Clear();
            Assert((await service.GetByIdAsync(legacyId, null, default))!.IsPinned, "Pin state must persist and appear in detail responses.");
            var visible = await service.ListAsync(null, null, false, null, default);
            var imported = visible.Single(post => post.Slug == "autocar-opencv-second-lap");
            Assert((await db.BlogPosts.SingleAsync(post => post.Id == imported.Id)).AuthorId == author.Id
                && await db.Users.CountAsync() == 1, "The existing site owner is the author on an initialized installation.");
            Assert(visible.Count == 3 && visible[0].Id == legacyId && visible[0].IsPinned, "Pinned published posts must sort first while pinned drafts stay private.");
            Assert((await service.ListAsync("Newer", null, false, null, default)).Single().Id == newer.Id, "Pinning must preserve search filtering.");
            await service.UpdateAsync(legacyId, new UpdateBlogPostRequest { Title = "Older article", ContentMarkdown = "Edited content" }, default);
            Assert((await service.GetByIdAsync(legacyId, null, default))!.IsPinned, "Editing must preserve a post's pin.");
            const string unicode = "Non\u2011breaking hyphen; Български; Українська; café; 🧠";
            await service.UpdateAsync(legacyId, new UpdateBlogPostRequest
            {
                Title = "Older article", ContentMarkdown = unicode, LinkedInCopy = unicode, XCopy = unicode
            }, default);
            db.ChangeTracker.Clear();
            var restoredText = (await service.GetByIdAsync(legacyId, null, default))!;
            Assert(restoredText.LinkedInCopy == unicode && restoredText.XCopy == unicode && restoredText.ContentMarkdown == unicode,
                "PostgreSQL must round-trip generated punctuation, multilingual text, and emoji without replacement or truncation.");
            await service.SetPinnedAsync(legacyId, false, default);
            visible = await service.ListAsync(null, null, false, null, default);
            Assert(visible[0].Id == newer.Id && !visible.Single(post => post.Id == legacyId).IsPinned, "Unpinning must restore publication-date ordering.");
            try { await service.SetPinnedAsync(Guid.NewGuid(), true, default); throw new Exception("Missing post was accepted."); }
            catch (KeyNotFoundException) { }
            var endpoint = typeof(BlogPostsController).GetMethod(nameof(BlogPostsController.SetPin))!;
            Assert(endpoint.GetCustomAttribute<AdminOnlyAttribute>() is not null && endpoint.GetCustomAttribute<AuthorizeAttribute>() is not null,
                "Pin updates must require an authenticated admin.");
            Console.WriteLine("PostgreSQL pinning verification passed: migration, persistence, idempotency, ordering, draft privacy, search, edits, unpinning, and admin protection.");
        }
        finally
        {
            await using var drop = new NpgsqlCommand($"DROP SCHEMA \"{schema}\" CASCADE", sql);
            await drop.ExecuteNonQueryAsync();
        }
    }

    private static void Assert(bool condition, string message)
    {
        if (!condition) throw new InvalidOperationException(message);
    }
}
