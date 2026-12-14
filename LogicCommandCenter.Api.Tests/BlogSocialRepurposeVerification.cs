using System.Net;
using System.Text;
using System.Text.Json;
using LogicCommandCenter.Api.Controllers;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Models.Blog;
using LogicCommandCenter.Api.Services.Blog;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

internal static class BlogSocialRepurposeVerification
{
    public static async Task RunAsync()
    {
        const string linkedInCopy = "A cache invalidation bug left the dashboard stale.\n\nThe worker now clears the snapshot after sync, so readers see the new data.";
        using var handler = new RecordingHandler(linkedInCopy);
        using var client = new HttpClient(handler);
        var service = new GroqSocialRepurposeService(client, Options.Create(new AssistantOptions
        {
            Groq = new GroqOptions { ApiKey = "test-key", BaseUrl = "https://groq.test/openai/v1", Model = "test-model", FallbackModels = ["test-model", "groq/compound-mini"] }
        }), NullLogger<GroqSocialRepurposeService>.Instance);

        const string source = "## Cache invalidation\nThe worker clears its \"snapshot\" after sync.\n\nConclusion: fresh data.";
        var result = await service.RepurposeAsync("Cache \"snapshots\"", source, "https://images.test/cover.png", CancellationToken.None);
        Assert(result.LinkedInCopy == linkedInCopy, "JSON paragraph breaks must survive into editable LinkedIn copy.");
        Assert(result.SuggestedImageUrl == "https://images.test/cover.png", "Repurposing must retain the supplied cover image.");
        Assert(handler.UserPrompt.Contains(source, StringComparison.Ordinal), "Short Markdown must arrive intact, including quotes and paragraphs.");

        var longSource = "Opening finding.\n" + new string('a', 8000) + "\nFinal limitation: sync still takes two seconds.";
        await service.RepurposeAsync("Long article", longSource, null, CancellationToken.None);
        Assert(handler.UserPrompt.Contains("Opening finding.", StringComparison.Ordinal), "Long-source context must keep the opening.");
        Assert(handler.UserPrompt.Contains("Final limitation: sync still takes two seconds.", StringComparison.Ordinal), "Long-source context must keep conclusions and limitations.");
        Assert(handler.UserPrompt.Length < 6500, "Long-source context must remain bounded.");
        Assert(handler.UserPrompt.Contains("[Middle of article omitted for length.]", StringComparison.Ordinal), "Truncated context must disclose the omitted portion.");
        handler.LinkedInResponse = "## A clearer draft\n\n**Cache invalidation** keeps the dashboard fresh.";
        var cleaned = await service.RepurposeAsync("Article", source, null, CancellationToken.None);
        Assert(cleaned.LinkedInCopy == "A clearer draft\n\nCache invalidation keeps the dashboard fresh.", "Generated copy should remove Markdown headings and bold markers.");
        Assert(cleaned.SuggestedImageUrl is null, "Repurposing must not invent or append a stock-image URL when the author supplied no image.");
        handler.LinkedInResponse = "First line.\rSecond line.\r\r- Keep  two spaces\r\rFinal paragraph.";
        var normalized = await service.RepurposeAsync("Article", source, null, CancellationToken.None);
        Assert(normalized.LinkedInCopy == "First line.\nSecond line.\n\n- Keep  two spaces\n\nFinal paragraph.", "Generated copy must normalize line endings without flattening paragraphs or spacing.");
        handler.XResponse = new string('x', 100);
        try
        {
            await service.RepurposeAsync("Article", source, null, CancellationToken.None, 80);
            throw new Exception("Over-budget X copy should be rejected instead of truncated or saved.");
        }
        catch (InvalidOperationException ex) when (ex.Message.Contains("80 characters", StringComparison.Ordinal)) { }

        static string Completion(object? content, string finishReason = "stop") =>
            JsonSerializer.Serialize(new { choices = new[] { new { message = new { content }, finish_reason = finishReason } } });

        var goodJson = JsonSerializer.Serialize(new { linkedInCopy, xCopy = "A valid X observation." });
        var unusableResponses = new[]
        {
            "", "not JSON", "[]", "{}", "{\"choices\":[]}", "{\"choices\":[null]}", "{\"choices\":[{}]}",
            "{\"choices\":[{\"message\":{}}]}", Completion(null), Completion(""), Completion(" \r\n "),
            Completion(new { unexpected = "object" }), Completion("not JSON"), Completion("```json\n\n```"),
            Completion("[]"), Completion("null"), Completion("{}"),
            Completion("{\"linkedInCopy\":null,\"xCopy\":\"Text\"}"),
            Completion("{\"linkedInCopy\":\"Text\",\"xCopy\":123}"),
            Completion(goodJson, "length"),
            "{\"choices\":[{\"message\":{\"content\":null,\"reasoning\":\"Internal reasoning must not become a post\"},\"finish_reason\":\"length\"}]}"
        };
        foreach (var unusable in unusableResponses)
        {
            handler.Models.Clear();
            handler.Responses.Enqueue((HttpStatusCode.OK, unusable));
            var recovered = await service.RepurposeAsync("Article", source, null, CancellationToken.None);
            Assert(recovered.LinkedInCopy == BlogSocialText.Normalize(handler.LinkedInResponse), "Unusable provider output must fall back to real, validated social copy.");
            Assert(handler.Models.SequenceEqual(["test-model", "openai/gpt-oss-120b"]), "Empty, malformed, truncated, or reasoning-only responses must try the next distinct supported model.");
        }

        handler.Models.Clear();
        handler.Responses.Enqueue((HttpStatusCode.OK, Completion("```json\n" + goodJson + "\n```")));
        Assert((await service.RepurposeAsync("Article", source, null, default)).LinkedInCopy == linkedInCopy && handler.Models.Count == 1,
            "Valid fenced JSON must remain supported without an unnecessary retry.");

        handler.Models.Clear();
        handler.Responses.Enqueue((HttpStatusCode.BadRequest, "{\"error\":{\"code\":\"json_validate_failed\"}}"));
        await service.RepurposeAsync("Article", source, null, default);
        Assert(handler.Models.Count == 2, "Provider JSON-generation failures must try the next model.");

        handler.Models.Clear();
        handler.Responses.Enqueue((HttpStatusCode.Unauthorized, "{\"error\":{\"code\":\"invalid_api_key\"}}"));
        try { await service.RepurposeAsync("Article", source, null, default); throw new Exception("Authentication failure was ignored."); }
        catch (HttpRequestException) { }
        Assert(handler.Models.Count == 1, "Invalid credentials must not cause retries across every model.");

        handler.Models.Clear();
        for (var i = 0; i < 3; i++) handler.Responses.Enqueue((HttpStatusCode.OK, Completion("")));
        try { await service.RepurposeAsync("Article", source, null, default); throw new Exception("Empty output was accepted."); }
        catch (HttpRequestException ex) when (ex.Message.Contains("no usable social copy", StringComparison.Ordinal)) { }
        Assert(handler.Models.SequenceEqual(["test-model", "openai/gpt-oss-120b", "openai/gpt-oss-20b"]),
            "Retries must be bounded, deduplicated, and skip retired Compound models.");

        handler.Models.Clear();
        try { await service.RepurposeAsync("Article", source, null, new CancellationToken(true)); throw new Exception("Cancellation was ignored."); }
        catch (OperationCanceledException) { }
        Assert(handler.Models.Count == 0, "Cancellation must not become a provider fallback.");

        using var memoryCache = new MemoryCache(new MemoryCacheOptions());
        var controller = new BlogPostsController(null!, new FailingOrchestrator(), new ConfigurationBuilder().Build(), null!, memoryCache, NullLogger<BlogPostsController>.Instance);
        var failure = (await controller.Repurpose(Guid.NewGuid(), null, default)).Result as ObjectResult;
        Assert(failure?.StatusCode == 502, "Exhausted provider failures must produce 502 rather than an unhandled JSON/server error.");
        var failureJson = JsonSerializer.SerializeToElement(failure!.Value);
        Assert(failureJson.GetProperty("error").GetString() == "social_repurpose_failed" &&
            failureJson.GetProperty("message").GetString()!.Contains("saved draft was kept", StringComparison.Ordinal) &&
            !failureJson.ToString().Contains("private upstream diagnostic", StringComparison.Ordinal),
            "The endpoint must explain retry and draft preservation without exposing provider diagnostics.");
        Console.WriteLine("Blog social repurpose verification passed.");
    }

    private static void Assert(bool condition, string message)
    {
        if (!condition) throw new InvalidOperationException(message);
    }

    private sealed class RecordingHandler(string linkedInCopy) : HttpMessageHandler
    {
        public string UserPrompt { get; private set; } = "";
        public string LinkedInResponse { get; set; } = linkedInCopy;
        public string XResponse { get; set; } = "The sync worker now clears cached snapshots after a successful update.";
        public List<string> Models { get; } = [];
        public Queue<(HttpStatusCode Status, string Body)> Responses { get; } = new();

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Assert(request.RequestUri?.AbsolutePath == "/openai/v1/chat/completions", "Use the configured completion endpoint.");
            using var payload = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(cancellationToken));
            var input = payload.RootElement;
            var model = input.GetProperty("model").GetString()!;
            Models.Add(model);
            Assert(input.GetProperty("response_format").GetProperty("type").GetString() == "json_object", "Repurposing must request JSON output.");
            Assert(input.GetProperty("max_completion_tokens").GetInt32() == 4096 && !input.TryGetProperty("max_tokens", out _), "Allow output room for reasoning and the final JSON using the current token-budget field.");
            if (model is "openai/gpt-oss-120b" or "openai/gpt-oss-20b")
                Assert(input.GetProperty("reasoning_effort").GetString() == "low", "GPT-OSS should reserve more of its budget for the final social copy.");
            else
                Assert(!input.TryGetProperty("reasoning_effort", out _), "Do not send model-specific reasoning settings to other models.");
            UserPrompt = payload.RootElement.GetProperty("messages")[1].GetProperty("content").GetString()!;
            if (Responses.TryDequeue(out var response))
                return new HttpResponseMessage(response.Status) { Content = new StringContent(response.Body, Encoding.UTF8, "application/json") };
            var generated = JsonSerializer.Serialize(new
            {
                linkedInCopy = LinkedInResponse,
                xCopy = XResponse,
                imageKeywords = "cache dashboard sync",
                imageRationale = "A dashboard shows the affected workflow."
            });
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(JsonSerializer.Serialize(new
                {
                    choices = new[] { new { message = new { content = generated } } }
                }), Encoding.UTF8, "application/json")
            };
        }
    }

    private sealed class FailingOrchestrator : IBlogPublishOrchestrator
    {
        public Task<SocialRepurposeResultDto> RepurposeAsync(Guid postId, RepurposeSocialCopyRequest request, CancellationToken ct) =>
            Task.FromException<SocialRepurposeResultDto>(new HttpRequestException("private upstream diagnostic"));
        public Task<PublishBlogPostResultDto> PublishAsync(Guid postId, PublishBlogPostRequest request, string publicSiteBaseUrl, CancellationToken ct) =>
            throw new InvalidOperationException("Publishing must not run during repurposing.");
        public Task SyncMetricsForPublishedPostsAsync(CancellationToken ct, Guid? postId = null) =>
            throw new InvalidOperationException("Metrics must not run during repurposing.");
    }
}
