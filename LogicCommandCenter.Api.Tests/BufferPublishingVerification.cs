using System.Net;
using System.Text;
using System.Text.Json;
using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Models.Blog;
using LogicCommandCenter.Api.Services.Blog;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Npgsql;

internal static class BufferPublishingVerification
{
    public static async Task RunAsync()
    {
        using var handler = new RecordingHandler();
        using var client = new HttpClient(handler);
        var service = new BufferPublishService(client, Options.Create(new BlogOptions
        {
            Buffer = new BufferOptions { AccessToken = "test-key", BaseUrl = "https://buffer.test", LinkedInChannelId = "linkedin-channel", XChannelId = "x-channel" }
        }), NullLogger<BufferPublishService>.Instance);
        var existing = new Dictionary<SocialPlatform, string>();
        const string articleUrl = "https://portfolio.test/blog/post";

        var media = BlogPublishingUrls.MediaUrls(["https://images.test/one.png", "https://images.test/two.png", "https://images.test/three.png", "http://localhost:5236/blog-images/fourth.png"], "https://api.portfolio.test");
        Assert(media.Count == 4 && media[3] == "https://api.portfolio.test/blog-images/fourth.png", "Uploaded images must be mapped to the configured public API without dropping the fourth image.");
        ExpectFailure(() => BlogPublishingUrls.MediaUrls(["https://images.test/one.png", "https://images.test/two.png", "https://images.test/three.png", "http://localhost:5236/blog-images/fourth.png"], null), "Image 4");
        Assert(BlogPublishingUrls.ArticleUrl("https://portfolio.test/", "article-slug") == "https://portfolio.test/blog/article-slug", "Production article links must use the configured public website.");
        foreach (var privateBase in new[] { "http://localhost:5173", "https://localhost:5173", "https://192.168.1.2", "https://[::1]", "https://[::ffff:127.0.0.1]", "https://api.internal" })
            Assert(BlogPublishingUrls.ArticleUrl(privateBase, "article").EndsWith("/blog/article", StringComparison.Ordinal), "Development posting must allow local article links.");
        ExpectFailure(() => BlogPublishingUrls.ArticleUrl("file:///article", "article"), "FrontendUrl");
        var created = await service.DispatchAsync("LinkedIn text", "X text", media, articleUrl, true, existing, CancellationToken.None);
        Assert(created.Attempted && created.Results.Count == 2 && created.Results.All(result => result.Success), "Immediate publishing should submit both configured channels.");
        Assert(created.Results.All(result => !string.IsNullOrWhiteSpace(result.ShareUrl)), "Publishing should retain platform publication URLs from Buffer.");
        foreach (var request in handler.Requests)
        {
            var input = request.GetProperty("variables").GetProperty("input");
            Assert(request.GetProperty("query").GetString()!.Contains("createPost", StringComparison.Ordinal), "New posts must use createPost.");
            Assert(input.GetProperty("mode").GetString() == "shareNow", "Publish now must select shareNow rather than addToQueue.");
            Assert(!input.GetProperty("saveToDraft").GetBoolean(), "Publishing must explicitly leave draft mode.");
            Assert(input.GetProperty("schedulingType").GetString() == "automatic", "Buffer should send the post without requiring manual publishing.");
            Assert(input.GetProperty("assets")[1].GetProperty("image").GetProperty("url").GetString() == "https://images.test/two.png", "Media order must be preserved.");
            Assert(input.GetProperty("assets").GetArrayLength() == 4 && input.GetProperty("assets")[3].GetProperty("image").GetProperty("url").GetString() == media[3], "All four images must reach both LinkedIn and X.");
            Assert(input.GetProperty("text").GetString()!.EndsWith(articleUrl, StringComparison.Ordinal), "Social posts must include the article link.");
        }

        handler.Requests.Clear();
        var localArticleUrl = BlogPublishingUrls.ArticleUrl("http://localhost:5173", "local-post");
        var localDispatch = await service.DispatchAsync("Local development post", "", [], localArticleUrl, true, existing, CancellationToken.None);
        Assert(localDispatch.Results.Single().Success && handler.Requests.Single().GetProperty("variables").GetProperty("input").GetProperty("text").GetString()!.EndsWith(localArticleUrl, StringComparison.Ordinal), "Posting from localhost must forward the development link to Buffer without a public-site restriction.");

        Assert(new PublishBlogPostRequest().IncludeArticleLink, "Existing clients must keep article links by default.");
        handler.Requests.Clear();
        await service.DispatchAsync("LinkedIn without a link", new string('x', 280), [], null, true, existing, CancellationToken.None);
        Assert(handler.Requests.Count == 2 && handler.Requests[0].GetProperty("variables").GetProperty("input").GetProperty("text").GetString() == "LinkedIn without a link", "Opting out must send text without an appended article URL.");
        Assert(handler.Requests[1].GetProperty("variables").GetProperty("input").GetProperty("text").GetString()!.Length == 280, "X's full limit must be available without the article link.");

        existing[SocialPlatform.LinkedIn] = "existing-buffer-post";
        handler.Requests.Clear();
        var queued = await service.DispatchAsync("Already linked\n\n" + articleUrl, "", [], articleUrl, false, existing, CancellationToken.None);
        Assert(queued.Results.Single().UpdateId == "existing-buffer-post", "Requeueing must preserve the existing Buffer post ID.");
        var edit = handler.Requests.Single();
        var editInput = edit.GetProperty("variables").GetProperty("input");
        Assert(edit.GetProperty("query").GetString()!.Contains("editPost", StringComparison.Ordinal), "Existing posts must be edited instead of duplicated.");
        Assert(editInput.GetProperty("mode").GetString() == "addToQueue", "Queue mode should retain the next-slot behavior.");
        Assert(!editInput.TryGetProperty("channelId", out _), "EditPostInput identifies the existing post by ID, not channelId.");
        Assert(editInput.GetProperty("assets").GetArrayLength() == 0, "Removing media must clear an existing post's assets.");
        Assert(editInput.GetProperty("text").GetString()!.Split(articleUrl).Length == 2, "Existing links must not be appended twice.");

        handler.Requests.Clear();
        await service.DispatchAsync("Publish queued post", "", [], articleUrl, true, existing, CancellationToken.None);
        Assert(handler.Requests.Single().GetProperty("variables").GetProperty("input").GetProperty("mode").GetString() == "shareNow", "Existing queued posts must support immediate publishing.");

        handler.Requests.Clear();
        handler.Reject = true;
        var rejected = await service.DispatchAsync("Try existing post", "", [], articleUrl, true, existing, CancellationToken.None);
        Assert(!rejected.Results.Single().Success && rejected.Results.Single().Error == "Post cannot be edited", "Buffer mutation failures must remain visible.");
        Assert(handler.Requests.Count == 1, "An edit failure must not retry by creating a duplicate social post.");

        handler.Reject = false;
        handler.Requests.Clear();
        var fallback = BlogSocialText.FromPost(new BlogPost { Title = "Article title", Excerpt = "First paragraph.\r\n\r\nSecond paragraph.", LinkedInCopy = null, XCopy = null });
        await service.DispatchAsync(fallback.LinkedIn, fallback.X, [], articleUrl, true, new Dictionary<SocialPlatform, string>(), CancellationToken.None);
        Assert(handler.Requests[0].GetProperty("variables").GetProperty("input").GetProperty("text").GetString() == "Article title\n\nFirst paragraph.\n\nSecond paragraph.\n\n" + articleUrl, "Legacy null LinkedIn copy must use the title and excerpt with paragraphs intact.");
        Assert(handler.Requests[1].GetProperty("variables").GetProperty("input").GetProperty("text").GetString() == "Article title\n\n" + articleUrl, "Legacy null X copy must use the title and article link.");

        handler.Requests.Clear();
        var cleared = BlogSocialText.FromPost(new BlogPost { Title = "Article title", Excerpt = "Excerpt", LinkedInCopy = "", XCopy = " \r\n " });
        var skipped = await service.DispatchAsync(cleared.LinkedIn, cleared.X, [], articleUrl, true, existing, CancellationToken.None);
        Assert(handler.Requests.Count == 0 && skipped.Results.Count == 0, "Cleared social drafts must not publish hidden title/excerpt fallbacks.");
        Assert(BlogSocialText.WithArticleUrl(cleared.X, articleUrl) == "", "A blank social draft must not become a link-only post.");

        handler.Requests.Clear();
        const string editedCopy = "  First line.\r\nSecond line.\r\n\r\n- Keep  two spaces\r- Second item\n\n  indented text  ";
        await service.DispatchAsync(editedCopy, "Already linked\r\n\r\n" + articleUrl, [], articleUrl, false, new Dictionary<SocialPlatform, string>(), CancellationToken.None);
        var normalized = handler.Requests[0].GetProperty("variables").GetProperty("input").GetProperty("text").GetString();
        Assert(normalized == "First line.\nSecond line.\n\n- Keep  two spaces\n- Second item\n\n  indented text\n\n" + articleUrl, "Manual copy must normalize CRLF/CR without flattening paragraphs, lists, or interior spacing.");
        Assert(handler.Requests[1].GetProperty("variables").GetProperty("input").GetProperty("text").GetString() == "Already linked\n\n" + articleUrl, "Normalization must not duplicate the article link.");

        handler.Requests.Clear();
        await service.DispatchAsync(new string('l', 3000 - articleUrl.Length - 2), new string('x', 280 - articleUrl.Length - 2), [], articleUrl, true, new Dictionary<SocialPlatform, string>(), CancellationToken.None);
        Assert(handler.Requests.Select(request => request.GetProperty("variables").GetProperty("input").GetProperty("text").GetString()!.Length).SequenceEqual([3000, 280]), "Exactly-at-limit outgoing posts must be accepted without truncation.");

        handler.Requests.Clear();
        var overLimit = await service.DispatchAsync(new string('l', 3001 - articleUrl.Length - 2), new string('x', 281 - articleUrl.Length - 2), [], articleUrl, true, existing, CancellationToken.None);
        Assert(handler.Requests.Count == 0 && overLimit.Results.All(result => !result.Success && result.Error!.Contains("including the article link")), "Over-limit new and existing posts must fail before any Buffer request.");
        var partial = await service.DispatchAsync("Short LinkedIn copy", new string('x', 280), [], articleUrl, false, new Dictionary<SocialPlatform, string>(), CancellationToken.None);
        Assert(handler.Requests.Count == 1 && partial.Results.Single(result => result.Platform == SocialPlatform.LinkedIn).Success && !partial.Results.Single(result => result.Platform == SocialPlatform.X).Success, "A long X post must not prevent a valid LinkedIn post from being queued.");

        handler.Requests.Clear();
        var tooMany = await service.DispatchAsync("LinkedIn images", "X images", [..media, "https://images.test/five.png"], articleUrl, true, new Dictionary<SocialPlatform, string>(), CancellationToken.None);
        Assert(tooMany.Results.Single(result => result.Platform == SocialPlatform.X).Success == false && handler.Requests.Count == 1, "X's four-image limit must be reported rather than silently truncating the gallery.");
        using var metadata = JsonDocument.Parse("""
            {"externalLink":"https://x.com/test/status/1","metricsUpdatedAt":"2026-10-07T09:00:00+03:00","metrics":[
              {"type":"reactions","name":"Reactions","value":7.0},{"type":"likes","name":"Likes","value":7},
              {"type":"comments","name":"Comments","value":0.0},{"type":"reposts","name":"Reposts","value":2.0}]}
            """);
        handler.Metadata = metadata.RootElement.Clone();
        var stats = await service.GetUpdateStatsAsync("existing-buffer-post", CancellationToken.None);
        Assert(stats?.Likes == 7 && stats.Comments == 0 && stats.Shares == 2, "Normalized decimal counts must parse without double-counting aliases.");
        Assert(stats!.ServiceUrl == "https://x.com/test/status/1" && stats.MetricsUpdatedAt?.Kind == DateTimeKind.Utc && stats.MetricsUpdatedAt.Value.Hour == 6, "Links and provider freshness must survive metadata refresh in UTC.");
        using var pending = JsonDocument.Parse("""{"externalLink":"https://www.linkedin.com/posts/test","metrics":null,"metricsUpdatedAt":null}""");
        handler.Metadata = pending.RootElement.Clone();
        var unavailable = await service.GetUpdateStatsAsync("existing-buffer-post", CancellationToken.None);
        Assert(unavailable?.ServiceUrl == "https://www.linkedin.com/posts/test" && unavailable.Likes is null && unavailable.Comments is null && unavailable.Shares is null, "Missing metrics must not become fabricated zero counts or hide an available publication link.");

        // Timeout on one platform must not crash DispatchAsync or drop the other platform's result.
        handler.Requests.Clear();
        handler.TimeoutPlatformChannel = "x-channel";
        var timedOut = await service.DispatchAsync("LinkedIn survives timeout", "X times out", [], articleUrl, true, new Dictionary<SocialPlatform, string>(), CancellationToken.None);
        handler.TimeoutPlatformChannel = null;
        Assert(timedOut.Attempted && timedOut.Results.Count == 2, "Timeout on one channel must return results for both channels.");
        Assert(timedOut.Results.Single(r => r.Platform == SocialPlatform.LinkedIn).Success, "LinkedIn must succeed even when X times out.");
        var timedOutX = timedOut.Results.Single(r => r.Platform == SocialPlatform.X);
        Assert(!timedOutX.Success && timedOutX.Error!.Contains("timed out", StringComparison.OrdinalIgnoreCase), "X timeout must be reported clearly.");

        // Caller cancellation must still propagate rather than masquerading as a Buffer error.
        using var callerCts = new CancellationTokenSource();
        callerCts.Cancel();
        try
        {
            await service.DispatchAsync("Cancelled", "", [], articleUrl, true, new Dictionary<SocialPlatform, string>(), callerCts.Token);
            throw new Exception("Caller cancellation should have propagated.");
        }
        catch (OperationCanceledException) { }

        // DispatchAsync must run LinkedIn and X requests concurrently instead of blocking sequentially.
        handler.Requests.Clear();
        handler.RequireConcurrentPair = true;
        var concurrent = await service.DispatchAsync("Concurrent LinkedIn", "Concurrent X", [], articleUrl, true, new Dictionary<SocialPlatform, string>(), CancellationToken.None);
        handler.RequireConcurrentPair = false;
        Assert(concurrent.Results.Count == 2 && concurrent.Results.All(r => r.Success), "LinkedIn and X must be dispatched concurrently.");

        Console.WriteLine("Buffer publishing verification passed.");
    }

    // TEST_BLOG_DATABASE_CONNECTION must point to local PostgreSQL. Uses and removes its own schema.
    public static async Task RunPostgresAsync()
    {
        var connection = new NpgsqlConnectionStringBuilder(
            Environment.GetEnvironmentVariable("TEST_BLOG_DATABASE_CONNECTION")
            ?? throw new InvalidOperationException("Set TEST_BLOG_DATABASE_CONNECTION to local PostgreSQL."));
        Assert(connection.Host is "localhost" or "127.0.0.1" or "::1", "This check must use local PostgreSQL.");

        var schema = "buffer_publish_verify_" + Guid.NewGuid().ToString("N");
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
            await db.Database.MigrateAsync();

            var author = new User
            {
                Id = Guid.NewGuid(),
                Name = "Buffer publish verification",
                Provider = "test",
                ProviderId = schema,
                Email = "buffer-verify@example.test"
            };
            db.Users.Add(author);
            await db.SaveChangesAsync();

            var blogOptions = Options.Create(new BlogOptions
            {
                PublicSiteBaseUrl = "https://portfolio.test",
                Buffer = new BufferOptions
                {
                    AccessToken = "test-key",
                    BaseUrl = "https://buffer.test",
                    LinkedInChannelId = "linkedin-channel",
                    XChannelId = "x-channel"
                }
            });

            using var handler = new RecordingHandler();
            using var client = new HttpClient(handler);
            var buffer = new BufferPublishService(client, blogOptions, NullLogger<BufferPublishService>.Instance);
            var posts = new BlogPostService(db, NullLogger<BlogPostService>.Instance, new ConfigurationBuilder().Build());
            var orchestrator = new BlogPublishOrchestrator(
                db,
                posts,
                null!,
                buffer,
                null!,
                blogOptions,
                NullLogger<BlogPublishOrchestrator>.Instance);

            // 1. Draft created with empty strings -> edited -> published without social copy: must explain why Buffer was skipped.
            var draft = await posts.CreateAsync(new CreateBlogPostRequest
            {
                Title = "Draft post",
                ContentMarkdown = "Initial body",
                LinkedInCopy = "",
                XCopy = ""
            }, author.Id, CancellationToken.None);

            await posts.UpdateAsync(draft.Id, new UpdateBlogPostRequest
            {
                Title = "Edited draft post",
                ContentMarkdown = "Updated body",
                LinkedInCopy = "",
                XCopy = ""
            }, CancellationToken.None);

            var skippedResult = await orchestrator.PublishAsync(
                draft.Id,
                new PublishBlogPostRequest { DispatchToBuffer = true },
                "https://portfolio.test",
                CancellationToken.None);
            Assert(!skippedResult.BufferDispatched && handler.Requests.Count == 0, "Empty social drafts must not send Buffer requests.");
            Assert(skippedResult.Message!.Contains("social copy are empty", StringComparison.OrdinalIgnoreCase), "Publishing with empty social copy must explain why Buffer was skipped.");

            // 2. Disconnect mid-Buffer-dispatch must not abort the second platform or drop persisted social metrics.
            using var clientDisconnectCts = new CancellationTokenSource();
            handler.OnSend = () => clientDisconnectCts.Cancel();
            var disconnectResult = await orchestrator.PublishAsync(
                draft.Id,
                new PublishBlogPostRequest
                {
                    DispatchToBuffer = true,
                    BufferPublishNow = true,
                    LinkedInCopyOverride = "Edited LinkedIn post",
                    XCopyOverride = "Edited X post"
                },
                "https://portfolio.test",
                clientDisconnectCts.Token);
            handler.OnSend = null;

            Assert(disconnectResult.BufferDispatched && handler.Requests.Count == 2, "Client disconnect after publish starts must still dispatch both LinkedIn and X.");
            Assert(disconnectResult.Post.SocialMetrics.Count == 2, "Both LinkedIn and X social metrics must be persisted even if the HTTP client disconnects mid-dispatch.");

            Console.WriteLine("Buffer publishing Postgres verification passed.");
        }
        finally
        {
            await using var drop = new NpgsqlCommand($"DROP SCHEMA IF EXISTS \"{schema}\" CASCADE", sql);
            await drop.ExecuteNonQueryAsync();
        }
    }

    private static void Assert(bool condition, string message)
    {
        if (!condition) throw new InvalidOperationException(message);
    }

    private static void ExpectFailure(Action action, string expected)
    {
        try { action(); }
        catch (InvalidOperationException ex) when (ex.Message.Contains(expected, StringComparison.Ordinal)) { return; }
        throw new InvalidOperationException($"Expected publishing validation: {expected}");
    }

    private sealed class RecordingHandler : HttpMessageHandler
    {
        public List<JsonElement> Requests { get; } = [];
        public bool Reject { get; set; }
        public JsonElement? Metadata { get; set; }
        public string? TimeoutPlatformChannel { get; set; }
        public bool RequireConcurrentPair { get; set; }
        public Action? OnSend { get; set; }
        private TaskCompletionSource? _firstEntered;
        private TaskCompletionSource? _secondEntered;

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            cancellationToken.ThrowIfCancellationRequested();
            OnSend?.Invoke();
            using var payload = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(cancellationToken));
            lock (Requests) Requests.Add(payload.RootElement.Clone());
            if (payload.RootElement.GetProperty("query").GetString()!.Contains("GetPostMetrics", StringComparison.Ordinal))
            {
                Assert(payload.RootElement.GetProperty("query").GetString()!.Contains("$id: PostId!", StringComparison.Ordinal), "Metadata lookup must use Buffer's PostId scalar.");
                return new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(JsonSerializer.Serialize(new { data = new { post = Metadata } }), Encoding.UTF8, "application/json") };
            }
            var input = payload.RootElement.GetProperty("variables").GetProperty("input");
            var channel = input.TryGetProperty("channelId", out var channelProp) ? channelProp.GetString() : null;
            if (RequireConcurrentPair)
            {
                var first = Interlocked.CompareExchange(ref _firstEntered, new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously), null);
                if (first is null)
                {
                    _secondEntered = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
                    _firstEntered!.TrySetResult();
                    using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(5));
                    await _secondEntered.Task.WaitAsync(timeout.Token);
                }
                else
                {
                    await first.Task;
                    _secondEntered!.TrySetResult();
                }
            }
            if (!string.IsNullOrEmpty(TimeoutPlatformChannel) && channel == TimeoutPlatformChannel)
            {
                throw new TaskCanceledException("Simulated HttpClient timeout.");
            }
            var id = input.TryGetProperty("id", out var existingId) ? existingId.GetString() : channel + "-post";
            object result = Reject ? new { message = "Post cannot be edited" } : new { post = new { id, externalLink = "https://x.com/test/status/1" } };
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(JsonSerializer.Serialize(new { data = new { result } }), Encoding.UTF8, "application/json")
            };
        }
    }
}
