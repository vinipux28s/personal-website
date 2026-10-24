using System.Net;
using System.Text.Json;
using LogicCommandCenter.Api.Controllers;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;

internal static class DevelopmentMetricsVerification
{
    public static async Task RunAsync()
    {
        var now = new DateTime(2026, 10, 24, 12, 0, 0, DateTimeKind.Utc);
        var github = new DevelopmentProviderData { Provider = "github", LastSuccessAt = now, CurrentCommits = 10, PreviousCommits = 10,
            Contributions = [new() { Date = now.Date, Count = 2 }, new() { Date = now.Date.AddDays(-1), Count = 1 }] };
        var gitlab = new DevelopmentProviderData { Provider = "gitlab", LastSuccessAt = now, CurrentCommits = 5, PreviousCommits = 20,
            Contributions = [new() { Date = now.Date.AddDays(-1), Count = 4 }, new() { Date = now.Date.AddDays(-2), Count = 1 }] };
        var combined = DevelopmentMetrics.Merge([github, gitlab], now);
        Check(combined.CommitStats.TotalCommits == 15 && combined.CommitStats.Trend == "-50%", "Recompute trend from combined periods.");
        Check(combined.CodingStreak.CurrentStreak == 3 && combined.CodingStreak.LongestStreak == 3, "Union active dates rather than adding streak lengths.");
        Check(combined.CodingStreak.RecentContributions.Single(d => d.Date == now.Date.AddDays(-1)).Count == 5, "Combine same-day contribution counts.");
        Check(DevelopmentMetrics.Merge([gitlab], now.AddDays(1)).CodingStreak.CurrentStreak == 0, "A completed inactive day breaks the streak.");
        Check(DevelopmentMetrics.Merge([github with { Contributions = [new() { Date = now.Date.AddDays(-1), Count = 1 }] }], now).CodingStreak.CurrentStreak == 1, "An unfinished today preserves yesterday's streak.");
        Check(DevelopmentMetrics.Merge([github with { Failed = true }, gitlab], now).CommitStats.TotalCommits == 15, "Provider failure preserves saved counts.");
        Check(DevelopmentMetrics.Merge([github with { Failed = true }], now).Providers[0].Status == "stale", "Failure with cache is stale.");
        Check(DevelopmentMetrics.Merge([new() { Provider = "gitlab", Failed = true }], now).Providers[0].Status == "unavailable", "Failure without cache is unavailable.");
        Check(DevelopmentMetrics.Merge([new() { Provider = "gitlab", LastSuccessAt = now }], now).Providers[0].Status == "ready", "Successful empty history is a real zero.");
        Check(DevelopmentMetrics.Merge([gitlab with { Incomplete = true }], now).Providers[0].Status == "incomplete", "Incomplete data remains distinguishable.");

        var requests = new List<HttpRequestMessage>();
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> {
            ["GitLab:Username"] = "vinipux28", ["GitLab:Token"] = "fixture-token", ["GitLab:Repositories:0"] = "vinipux28/public-project"
        }).Build();
        var handler = new FixtureHandler(request =>
        {
            requests.Add(request);
            var uri = request.RequestUri!;
            if (uri.AbsolutePath.Contains("/events"))
            {
                Check(request.Headers.Contains("PRIVATE-TOKEN"), "Only server-side contribution reads use the token.");
                object Event(int id, long project = 1, bool bulk = false) => new {
                    id, project_id = project, created_at = now.AddHours(-1), action_name = "pushed to", target_title = (string?)null,
                    push_data = bulk ? (object)new { commit_count = 0, ref_count = 2, commit_to = (string?)null, commit_title = (string?)null }
                        : new { commit_count = 1, commit_to = "abc123", commit_title = "Public work" }
                };
                return Json(uri.Query.Contains("page=2")
                    ? new[] { Event(100), Event(101), new { id = 102, project_id = 1, created_at = now, action_name = "opened", target_type = "Issue", target_iid = 77, target_title = "secret confidential issue" } }
                    : Enumerable.Range(1, 100).Select(i => Event(i, i == 1 ? 2 : 1, i == 2)).ToArray());
            }
            if (uri.AbsolutePath == "/api/v4/projects/2")
            {
                Check(!request.Headers.Contains("PRIVATE-TOKEN"), "Visibility checks never use a privileged token.");
                return new HttpResponseMessage(HttpStatusCode.NotFound);
            }
            if (uri.AbsolutePath.EndsWith("/issues/77"))
            {
                Check(!request.Headers.Contains("PRIVATE-TOKEN"), "Confidential issue visibility is verified anonymously.");
                return new HttpResponseMessage(HttpStatusCode.NotFound);
            }
            if (uri.AbsolutePath.EndsWith("/pipelines")) return Json(new[] { new { status = "success", @ref = "main", updated_at = now, web_url = "https://gitlab.com/vinipux28/public-project/-/pipelines/1" } });
            Check(!request.Headers.Contains("PRIVATE-TOKEN"), "Project metadata is independently public.");
            return Json(new { id = 1, visibility = "public", path_with_namespace = "vinipux28/public-project", web_url = "https://gitlab.com/vinipux28/public-project" });
        });
        var client = new DevelopmentProviderClient(new HttpClient(handler), config);
        var data = await client.FetchAsync("gitlab", now, default);
        Check(data.CurrentCommits == 99, "Paginate, deduplicate events, exclude private projects and avoid inventing bulk commit counts.");
        Check(data.Incomplete && data.Activities.Count == 100 && data.Builds.Count == 1, "Keep public activity and pipelines while marking bulk data incomplete.");
        Check(data.Contributions.Sum(d => d.Count) == 100, "Bulk push still records an active day.");
        Check(!JsonSerializer.Serialize(data).Contains("secret"), "Confidential issue titles never enter the public DTO.");
        Check(requests.Count(r => r.RequestUri!.AbsolutePath == "/api/v4/projects/2") == 1, "Cache visibility checks within a sync cycle.");

        var unavailable = new DevelopmentProviderClient(new HttpClient(new FixtureHandler(_ => new(HttpStatusCode.TooManyRequests))), config);
        await MustFail(() => unavailable.FetchAsync("gitlab", now, default), "Rate limits fail without replacing data with zero.");
        var limitedResponse = new HttpResponseMessage(HttpStatusCode.TooManyRequests);
        limitedResponse.Headers.RetryAfter = new System.Net.Http.Headers.RetryConditionHeaderValue(TimeSpan.FromMinutes(30));
        try
        {
            await new DevelopmentProviderClient(new HttpClient(new FixtureHandler(_ => limitedResponse)), config).FetchAsync("gitlab", now, default);
            throw new InvalidOperationException("Expected provider rate limit.");
        }
        catch (DevelopmentRateLimitException ex) { Check(ex.RetryAt > DateTimeOffset.UtcNow.AddMinutes(29), "Honor the provider Retry-After window."); }
        await MustFail(() => new DevelopmentProviderClient(new HttpClient(handler), new ConfigurationBuilder().Build()).FetchAsync("gitlab", now, default), "Missing token is unavailable, not a genuine zero.");
        var brokenGithub = new DevelopmentProviderClient(new HttpClient(new FixtureHandler(_ => Json(new { errors = new[] { new { message = "Account unavailable" } } }))),
            new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["GitHub:Accounts:0:Username"] = "fixture" }).Build());
        await MustFail(() => brokenGithub.FetchAsync("github", now, default), "GraphQL errors must not masquerade as successful zero activity.");

        var cache = new DashboardCache(NullLogger<DashboardCache>.Instance);
        cache.UpdateDevelopmentProvider(data);
        cache.UpdateDevelopmentProvider(data with { Failed = true });
        Check(cache.DevelopmentData.CommitStats.TotalCommits == 99, "Cached endpoint retains good provider data after failure.");
        var controller = new SystemStatusController(cache, NullLogger<SystemStatusController>.Instance);
        Check(controller.GetDevelopmentDashboard().Result is Microsoft.AspNetCore.Mvc.OkObjectResult, "Development endpoint serves cached data.");

        var triggers = new SyncTriggerService(new EventChannel(NullLogger<EventChannel>.Instance), cache, NullLogger<SyncTriggerService>.Instance);
        var hevy = triggers.GetTriggerChannel("hevy", "hevy");
        var development = triggers.GetTriggerChannel("development", "github", "gitlab");
        Check(triggers.TriggerSync(["hevy", "github", "gitlab"]).WasTriggered, "Manual refresh starts.");
        Check(hevy.TryRead(out var first) && development.TryRead(out var second) && first.RequestId == second.RequestId, "Every requested worker receives the same refresh.");
        Check(!triggers.TriggerSync(["github"]).WasTriggered, "Concurrent refreshes do not duplicate work.");
        triggers.ReportSyncCompleted("github", false);
        triggers.ReportSyncCompleted("gitlab", false);
        Check(triggers.IsSyncInProgress, "Wait for all requested sources.");
        triggers.ReportSyncCompleted("hevy", false);
        Check(!triggers.IsSyncInProgress, "Release refresh state after every worker completes.");
        var repeated = new RecentActivity { Id = "1", Provider = "gitlab", Timestamp = now, Title = "one" };
        Check(DevelopmentMetrics.Merge([gitlab with { Activities = [repeated, repeated] }], now).RecentActivities.Count == 1, "Repeated events do not duplicate activity rows.");
        Console.WriteLine("Development metrics verification passed: aggregation, stale/zero states, pagination, privacy, bulk pushes, rate limits, refresh fan-out and deduplication.");
    }

    private static HttpResponseMessage Json(object value) => new(HttpStatusCode.OK) { Content = new StringContent(JsonSerializer.Serialize(value), System.Text.Encoding.UTF8, "application/json") };
    private static void Check(bool condition, string message) { if (!condition) throw new InvalidOperationException(message); }
    private static async Task MustFail(Func<Task<DevelopmentProviderData>> action, string message)
    {
        try { await action(); } catch (Exception ex) when (ex is HttpRequestException or InvalidOperationException) { return; }
        throw new InvalidOperationException(message);
    }
    private sealed class FixtureHandler(Func<HttpRequestMessage, HttpResponseMessage> respond) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct) => Task.FromResult(respond(request));
    }
}
