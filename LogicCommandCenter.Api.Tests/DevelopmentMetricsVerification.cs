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
                object Target(int id, string type, int iid) => new {
                    id, project_id = 1, created_at = now, action_name = "opened", target_type = type,
                    target_iid = iid, target_title = "secret title from token"
                };
                if (uri.Query.Contains("page=2"))
                {
                    var shortPage = Json(new[] { Event(100), Event(101), Target(102, "Issue", 77) });
                    shortPage.Headers.Add("Link", "<https://untrusted.invalid/page>; rel=\"next\"");
                    return shortPage;
                }
                if (uri.Query.Contains("page=3"))
                    return Json(new[] { Target(103, "MergeRequest", 42), Target(104, "MergeRequest", 42), Target(105, "MergeRequest", 43) });
                return Json(Enumerable.Range(1, 100).Select(i => Event(i, i == 1 ? 2 : 1, i == 2)).ToArray());
            }
            const string id = "gid://gitlab/Project/1";
            const string fullPath = "vinipux28/public-project";
            const string webUrl = "https://gitlab.com/vinipux28/public-project";
            if (uri.AbsolutePath == "/api/v4/users/vinipux28/projects")
            {
                Check(request.Headers.Contains("PRIVATE-TOKEN") && uri.Query.Contains("visibility=public"),
                    "Verify owned repository access in one authenticated public-project listing.");
                return Json(new[] {
                    new { id = 1, visibility = "public", path_with_namespace = fullPath, web_url = webUrl, repository_access_level = "enabled", default_branch = "main" },
                    new { id = 3, visibility = "public", path_with_namespace = "group/hidden", web_url = "https://gitlab.com/group/hidden", repository_access_level = "private", default_branch = "main" },
                    new { id = 4, visibility = "private", path_with_namespace = "group/private", web_url = "https://gitlab.com/group/private", repository_access_level = "enabled", default_branch = "main" }
                });
            }
            Check(!request.Headers.Contains("PRIVATE-TOKEN"), "Shared projects, targets and pipelines must be checked anonymously.");
            Check(uri.AbsolutePath == "/api/graphql", "Public lookups must be batched.");
            using var json = JsonDocument.Parse(request.Content!.ReadAsStringAsync().GetAwaiter().GetResult());
            var query = json.RootElement.GetProperty("query").GetString()!;
            var variables = json.RootElement.GetProperty("variables");
            if (query.Contains("PublicProjects"))
            {
                Check(variables.GetProperty("ids").EnumerateArray().All(i => i.GetString() != id),
                    "Do not repeat project checks for already verified public projects.");
                return Json(new { data = new { projects = new { nodes = new[] {
                    new { id = "gid://gitlab/Project/5", visibility = "public", fullPath = "other/project", webUrl = "https://gitlab.com/other/project", repository = new { rootRef = "main" } },
                    new { id = "gid://gitlab/Project/2", visibility = "private", fullPath = "secret", webUrl = "secret", repository = new { rootRef = "main" } }
                } } } });
            }
            if (query.Contains("ActivityTargets"))
            {
                Check(variables.GetProperty("path").GetString() == fullPath
                    && variables.GetProperty("issues").GetArrayLength() == 1
                    && variables.GetProperty("merges").EnumerateArray().Select(i => i.GetString()).SequenceEqual(["42", "43"]),
                    "Batch both kinds of targets and deduplicate IIDs.");
                return Json(new { data = new { project = new { id, visibility = "public",
                    issues = new { nodes = new[] { new { iid = "77", confidential = true, title = "secret issue", webUrl = webUrl + "/-/issues/77" } } },
                    mergeRequests = new { nodes = new[] { new { iid = "42", title = "Public merge request", webUrl = webUrl + "/-/merge_requests/42" } } }
                } } });
            }
            Check(query.Contains("LatestBuilds"), "Only public build metadata remains.");
            return Json(new { data = new { projects = new { nodes = new[] { new { fullPath, visibility = "public", pipelines = new { nodes = new[] {
                new { status = "SUCCESS", @ref = "main", updatedAt = now, path = "/" + fullPath + "/-/pipelines/1" }
            } } } } } } });
        });
        var client = new DevelopmentProviderClient(new HttpClient(handler), config);
        var data = await client.FetchAsync("gitlab", now, default);
        Check(data.CurrentCommits == 99, "Paginate, deduplicate events, exclude private projects and avoid inventing bulk commit counts.");
        Check(data.Incomplete && data.Activities.Count == 102 && data.Builds.Count == 1, "Keep public activity and pipelines while marking bulk data incomplete.");
        Check(data.Contributions.Sum(d => d.Count) == 102, "Bulk push still records an active day.");
        Check(!JsonSerializer.Serialize(data).Contains("secret"), "Confidential issue titles never enter the public DTO.");
        Check(requests.Count(r => r.RequestUri!.AbsolutePath == "/api/graphql") == 3, "One batch each for visibility, targets and pipelines.");

        Check(requests.Count == 7 && requests.All(r => r.RequestUri!.Host == "gitlab.com"), "Follow short pages, batch targets and reuse project metadata.");
        Check(data.Activities.Count(a => a.Title == "Public merge request") == 2, "Repeated events only use independently public titles.");
        var permissions = new FixtureHandler(request => request.RequestUri!.AbsolutePath.EndsWith("/events")
            ? Json(Enumerable.Range(1, 5).Select(id => new {
                id, project_id = id, created_at = now, action_name = "pushed to",
                push_data = new { commit_count = 1, commit_to = "abc", commit_title = id is 1 or 5 ? "Public work" : "secret" }
            }))
            : handler.Respond(request));
        var filtered = await new DevelopmentProviderClient(new HttpClient(permissions), config).FetchAsync("gitlab", now, default);
        Check(filtered.CurrentCommits == 2 && filtered.Activities.Any(a => a.Repository == "other/project")
            && !JsonSerializer.Serialize(filtered).Contains("secret"), "Only public repositories of public projects contribute, including shared projects.");

        foreach (var operation in new[] { "PublicProjects", "ActivityTargets", "LatestBuilds" })
        {
            var stopped = false;
            using var throttled = new HttpClient(new FixtureHandler(request =>
            {
                Check(!stopped, "No more HTTP calls after the first 429.");
                if (request.Content?.ReadAsStringAsync().GetAwaiter().GetResult().Contains(operation) == true)
                {
                    stopped = true;
                    var response = new HttpResponseMessage(HttpStatusCode.TooManyRequests);
                    response.Headers.RetryAfter = new System.Net.Http.Headers.RetryConditionHeaderValue(TimeSpan.FromMinutes(45));
                    return response;
                }
                return handler.Respond(request);
            }));
            var partial = await new DevelopmentProviderClient(throttled, config).FetchAsync("gitlab", now, default);
            Check(stopped && partial.Incomplete && partial.RetryAt > DateTimeOffset.UtcNow.AddMinutes(44),
                "The worker must receive a retry deadline even when optional data is throttled.");
            Check(partial.CurrentCommits == 99 && partial.Builds.Count == 0 &&
                partial.Activities.Count == (operation == "LatestBuilds" ? 102 : 100),
                "Keep verified public pushes when later project metadata is throttled.");
        }

        var deletion = new FixtureHandler(request => request.RequestUri!.AbsolutePath.EndsWith("/events")
            ? Json(new[] { new {
                id = 1, project_id = 1, created_at = now, action_name = "deleted branch",
                push_data = new { action = "removed", ref_count = (int?)null, commit_count = 0, commit_to = (string?)null }
            } })
            : handler.Respond(request));
        var removed = await new DevelopmentProviderClient(new HttpClient(deletion), config).FetchAsync("gitlab", now, default);
        Check(!removed.Incomplete && removed.CurrentCommits == 0 && removed.Activities.Count == 1, "A removed ref with no SHA is a valid event.");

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
        var reset = DateTimeOffset.UtcNow.AddMinutes(42).ToUnixTimeSeconds();
        var resetResponse = new HttpResponseMessage(HttpStatusCode.TooManyRequests);
        resetResponse.Headers.Add("RateLimit-Reset", reset.ToString());
        try
        {
            await new DevelopmentProviderClient(new HttpClient(new FixtureHandler(_ => resetResponse)), config).FetchAsync("gitlab", now, default);
            throw new InvalidOperationException("Expected provider rate limit.");
        }
        catch (DevelopmentRateLimitException ex) { Check(ex.RetryAt.ToUnixTimeSeconds() == reset, "Honor the provider reset time without Retry-After."); }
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
        public HttpResponseMessage Respond(HttpRequestMessage request) => respond(request);
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct) => Task.FromResult(Respond(request));
    }
}
