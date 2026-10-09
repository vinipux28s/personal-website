using System.Net;
using System.Text;
using System.Text.Json;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Services.Blog;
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
            Groq = new GroqOptions { ApiKey = "test-key", BaseUrl = "https://groq.test/openai/v1", Model = "test-model" }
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
        handler.XResponse = new string('x', 100);
        try
        {
            await service.RepurposeAsync("Article", source, null, CancellationToken.None, 80);
            throw new Exception("Over-budget X copy should be rejected instead of truncated or saved.");
        }
        catch (InvalidOperationException ex) when (ex.Message.Contains("80 characters", StringComparison.Ordinal)) { }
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

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Assert(request.RequestUri?.AbsolutePath == "/openai/v1/chat/completions", "Use the configured completion endpoint.");
            using var payload = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(cancellationToken));
            UserPrompt = payload.RootElement.GetProperty("messages")[1].GetProperty("content").GetString()!;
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
}
