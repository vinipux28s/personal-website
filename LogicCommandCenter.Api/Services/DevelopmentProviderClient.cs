using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Services;

public sealed class DevelopmentRateLimitException(DateTimeOffset retryAt)
    : HttpRequestException("Development provider rate limit.", null, HttpStatusCode.TooManyRequests)
{
    public DateTimeOffset RetryAt { get; } = retryAt;
}

/// <summary>Token-backed reads; only public project metadata leaves this boundary.</summary>
public class DevelopmentProviderClient(HttpClient http, IConfiguration configuration)
{
    public Task<DevelopmentProviderData> FetchAsync(string provider, DateTime now, CancellationToken cancellationToken) =>
        provider == "gitlab" ? GitLabAsync(now, cancellationToken) : GitHubAsync(now, cancellationToken);

    private async Task<JsonElement> ReadAsync(string url, string token, CancellationToken ct, object? body = null)
    {
        using var request = new HttpRequestMessage(body == null ? HttpMethod.Get : HttpMethod.Post, url);
        request.Headers.UserAgent.ParseAdd("LogicCommandCenter/1.0");
        if (!string.IsNullOrEmpty(token))
        {
            if (request.RequestUri!.Host == "gitlab.com") request.Headers.Add("PRIVATE-TOKEN", token);
            else request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        }
        if (body != null) request.Content = JsonContent.Create(body);
        using var response = await http.SendAsync(request, ct);
        if (response.StatusCode == HttpStatusCode.TooManyRequests)
            throw new DevelopmentRateLimitException(response.Headers.RetryAfter?.Date ??
                DateTimeOffset.UtcNow.Add(response.Headers.RetryAfter?.Delta ?? TimeSpan.FromMinutes(10)));
        response.EnsureSuccessStatusCode();
        using var json = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync(ct), cancellationToken: ct);
        return json.RootElement.Clone();
    }

    private async Task<DevelopmentProviderData> GitHubAsync(DateTime now, CancellationToken ct)
    {
        var accounts = configuration.GetSection("GitHub:Accounts").Get<GitHubAccountConfig[]>() ?? [];
        accounts = accounts.Where(a => !string.IsNullOrWhiteSpace(a.Username)).DistinctBy(a => a.Username, StringComparer.OrdinalIgnoreCase).ToArray();
        if (accounts.Length == 0) throw new InvalidOperationException("GitHub is not configured.");
        var current = 0;
        var previous = 0;
        var contributions = new List<ContributionDay>();
        var activities = new List<RecentActivity>();
        var builds = new List<BuildStatus>();
        var incomplete = false;
        foreach (var account in accounts)
        {
            var response = await ReadAsync("https://api.github.com/graphql", account.Token, ct, new
            {
                query = """
                query($login:String!,$start:DateTime!,$middle:DateTime!,$end:DateTime!,$year:DateTime!) {
                  user(login:$login) {
                    current:contributionsCollection(from:$middle,to:$end) { totalCommitContributions }
                    previous:contributionsCollection(from:$start,to:$middle) { totalCommitContributions }
                    calendar:contributionsCollection(from:$year,to:$end) {
                      contributionCalendar { weeks { contributionDays { date contributionCount } } }
                    }
                  }
                }
                """,
                variables = new { login = account.Username, start = now.AddDays(-28), middle = now.AddDays(-14), end = now, year = now.Date.AddDays(-364) }
            });
            if (response.TryGetProperty("errors", out _) || !response.TryGetProperty("data", out var data)
                || !data.TryGetProperty("user", out var user) || user.ValueKind == JsonValueKind.Null)
                throw new InvalidOperationException("GitHub contribution data is unavailable.");
            current += user.GetProperty("current").GetProperty("totalCommitContributions").GetInt32();
            previous += user.GetProperty("previous").GetProperty("totalCommitContributions").GetInt32();
            foreach (var week in user.GetProperty("calendar").GetProperty("contributionCalendar").GetProperty("weeks").EnumerateArray())
                foreach (var day in week.GetProperty("contributionDays").EnumerateArray())
                    contributions.Add(new ContributionDay { Date = DateTime.Parse(Text(day, "date"), CultureInfo.InvariantCulture), Count = day.GetProperty("contributionCount").GetInt32() });
            try
            {
                var events = await ReadAsync($"https://api.github.com/users/{Uri.EscapeDataString(account.Username)}/events/public?per_page=100", account.Token, ct);
                foreach (var item in events.EnumerateArray())
                {
                    var repo = Text(item.GetProperty("repo"), "name");
                    var payload = item.GetProperty("payload");
                    var type = Text(item, "type");
                    var title = type;
                    var url = $"https://github.com/{repo}";
                    if (payload.TryGetProperty("commits", out var commits) && commits.GetArrayLength() > 0)
                    {
                        title = Text(commits[0], "message").Split('\n')[0];
                        url += "/commit/" + Text(commits[0], "sha");
                    }
                    else if (payload.TryGetProperty("pull_request", out var pr)) { title = Text(pr, "title"); url = Text(pr, "html_url"); }
                    else if (payload.TryGetProperty("issue", out var issue)) { title = Text(issue, "title"); url = Text(issue, "html_url"); }
                    activities.Add(new RecentActivity { Id = Text(item, "id"), Provider = "github", Type = type == "PushEvent" ? "commit" : "activity", Repository = repo, Title = title, Url = url, Timestamp = item.GetProperty("created_at").GetDateTime().ToUniversalTime() });
                }
            }
            catch (Exception ex) when (ex is not DevelopmentRateLimitException && (ex is HttpRequestException or JsonException)) { incomplete = true; }
        }
        var token = accounts.FirstOrDefault(a => !string.IsNullOrEmpty(a.Token))?.Token ?? "";
        foreach (var repo in configuration.GetSection("GitHub:Repositories").Get<string[]>() ?? [])
        {
            try
            {
                var path = string.Join('/', repo.Split('/').Select(Uri.EscapeDataString));
                var metadata = await ReadAsync($"https://api.github.com/repos/{path}", token, ct);
                if (!metadata.TryGetProperty("private", out var isPrivate) || isPrivate.GetBoolean()) continue;
                var runs = await ReadAsync($"https://api.github.com/repos/{path}/actions/runs?per_page=1", token, ct);
                foreach (var run in runs.GetProperty("workflow_runs").EnumerateArray().Take(1))
                    builds.Add(new BuildStatus { Provider = "github", Repository = repo, WorkflowName = Text(run, "name"), Status = Text(run, "conclusion") is { Length: > 0 } conclusion ? conclusion : Text(run, "status"), Branch = Text(run, "head_branch"), LastRun = run.GetProperty("created_at").GetDateTime(), Url = Text(run, "html_url") });
            }
            catch (Exception ex) when (ex is not DevelopmentRateLimitException && (ex is HttpRequestException or JsonException)) { incomplete = true; }
        }
        return new DevelopmentProviderData { Provider = "github", LastSuccessAt = now, CurrentCommits = current, PreviousCommits = previous, Contributions = contributions, Activities = activities, Builds = builds, Incomplete = incomplete };
    }

    private async Task<DevelopmentProviderData> GitLabAsync(DateTime now, CancellationToken ct)
    {
        var username = configuration["GitLab:Username"] ?? "vinipux28";
        var token = configuration["GitLab:Token"];
        if (string.IsNullOrWhiteSpace(token)) throw new InvalidOperationException("GitLab is not configured.");
        var projects = new Dictionary<long, JsonElement>();
        var contributions = new Dictionary<DateTime, int>();
        var activities = new List<RecentActivity>();
        var builds = new List<BuildStatus>();
        var seen = new HashSet<long>();
        var current = 0;
        var previous = 0;
        var incomplete = false;
        // An unauthenticated read proves the project is publicly visible even when the sync token has private access.
        async Task<JsonElement?> PublicProject(long id)
        {
            if (!projects.TryGetValue(id, out var project))
            {
                try { project = await ReadAsync($"https://gitlab.com/api/v4/projects/{id}", "", ct); }
                catch (HttpRequestException ex) when (ex.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Forbidden) { project = default; }
                projects[id] = project;
            }
            return project.ValueKind == JsonValueKind.Object && Text(project, "visibility") == "public" ? project : null;
        }
        for (var page = 1; ; page++)
        {
            var events = await ReadAsync($"https://gitlab.com/api/v4/users/{Uri.EscapeDataString(username)}/events?after={now.Date.AddDays(-365):yyyy-MM-dd}&before={now.Date.AddDays(1):yyyy-MM-dd}&sort=desc&per_page=100&page={page}", token, ct);
            foreach (var item in events.EnumerateArray())
            {
                if (!seen.Add(item.GetProperty("id").GetInt64()) || !item.TryGetProperty("project_id", out var projectId) || projectId.ValueKind != JsonValueKind.Number) continue;
                var project = await PublicProject(projectId.GetInt64());
                if (project == null) continue;
                var timestamp = item.GetProperty("created_at").GetDateTime().ToUniversalTime();
                if (timestamp < now.Date.AddDays(-364) || timestamp > now) continue;
                var action = Text(item, "action_name");
                var title = Text(item, "target_title");
                var url = Text(project.Value, "web_url");
                var isPush = item.TryGetProperty("push_data", out var push) && push.ValueKind == JsonValueKind.Object;
                if (!isPush)
                {
                    // A public repository may contain confidential issues or restricted discussions.
                    // Read the target anonymously before publishing any token-visible title.
                    var resource = Text(item, "target_type") switch { "Issue" => "issues", "MergeRequest" => "merge_requests", _ => "" };
                    var iid = Text(item, "target_iid");
                    if (resource.Length == 0 || !long.TryParse(iid, out var targetIid)) continue;
                    JsonElement target;
                    try { target = await ReadAsync($"https://gitlab.com/api/v4/projects/{projectId.GetInt64()}/{resource}/{targetIid}", "", ct); }
                    catch (HttpRequestException ex) when (ex.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Forbidden) { continue; }
                    if (target.TryGetProperty("confidential", out var confidential) && confidential.GetBoolean()) continue;
                    title = Text(target, "title");
                    url = Text(target, "web_url");
                }
                if (isPush)
                {
                    var count = push.TryGetProperty("commit_count", out var commitCount) ? commitCount.GetInt32() : 0;
                    var bulk = push.TryGetProperty("ref_count", out _) && string.IsNullOrEmpty(Text(push, "commit_to"));
                    incomplete |= bulk;
                    if (timestamp >= now.AddDays(-14)) current += count;
                    else if (timestamp >= now.AddDays(-28)) previous += count;
                    title = Text(push, "commit_title");
                    if (Text(push, "commit_to") is { Length: > 0 } sha) url += "/-/commit/" + Uri.EscapeDataString(sha);
                }
                contributions[timestamp.Date] = contributions.GetValueOrDefault(timestamp.Date) + 1;
                activities.Add(new RecentActivity { Id = item.GetProperty("id").ToString(), Provider = "gitlab", Type = isPush ? "commit" : "activity", Repository = Text(project.Value, "path_with_namespace"), Title = string.IsNullOrEmpty(title) ? action : title.Split('\n')[0], Url = url, Timestamp = timestamp });
            }
            if (events.GetArrayLength() < 100) break;
        }
        foreach (var repo in configuration.GetSection("GitLab:Repositories").Get<string[]>() ?? ["vinipux28/personal-website", "vinipux28/motion", "vinipux28/autonomous-car"])
        {
            try
            {
                var path = Uri.EscapeDataString(repo);
                JsonElement project;
                try { project = await ReadAsync($"https://gitlab.com/api/v4/projects/{path}", "", ct); }
                catch (HttpRequestException ex) when (ex.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Forbidden) { continue; }
                if (Text(project, "visibility") != "public") continue;
                var runs = await ReadAsync($"https://gitlab.com/api/v4/projects/{path}/pipelines?per_page=1&order_by=id&sort=desc", token, ct);
                foreach (var run in runs.EnumerateArray().Take(1))
                    builds.Add(new BuildStatus { Provider = "gitlab", Repository = repo, WorkflowName = "GitLab CI", Status = Text(run, "status") == "failed" ? "failure" : Text(run, "status"), Branch = Text(run, "ref"), LastRun = run.GetProperty("updated_at").GetDateTime(), Url = Text(run, "web_url") });
            }
            catch (Exception ex) when (ex is not DevelopmentRateLimitException && (ex is HttpRequestException or JsonException)) { incomplete = true; }
        }
        return new DevelopmentProviderData { Provider = "gitlab", LastSuccessAt = now, CurrentCommits = current, PreviousCommits = previous, Contributions = contributions.Select(d => new ContributionDay { Date = d.Key, Count = d.Value }).ToList(), Activities = activities, Builds = builds, Incomplete = incomplete };
    }

    private static string Text(JsonElement item, string property) => item.TryGetProperty(property, out var value) && value.ValueKind != JsonValueKind.Null ? value.ToString() : "";
}
