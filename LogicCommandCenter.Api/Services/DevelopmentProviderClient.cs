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

    private async Task<JsonElement> ReadAsync(string url, string token, CancellationToken ct, object? body = null, Action<HttpResponseHeaders>? readHeaders = null)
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
        {
            var headers = response.Headers;
            var now = DateTimeOffset.UtcNow;
            var retry = headers.RetryAfter?.Date ?? now.Add(headers.RetryAfter?.Delta ?? TimeSpan.FromMinutes(10));
            if (headers.RetryAfter == null && headers.TryGetValues("RateLimit-Reset", out var resets)
                && long.TryParse(resets.FirstOrDefault(), out var epoch) && epoch > now.ToUnixTimeSeconds() && epoch <= DateTimeOffset.MaxValue.ToUnixTimeSeconds())
                retry = DateTimeOffset.FromUnixTimeSeconds(epoch);
            throw new DevelopmentRateLimitException(retry);
        }
        response.EnsureSuccessStatusCode();
        readHeaders?.Invoke(response.Headers);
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

    private sealed record PublicProject(string Path, string Url, bool HasPublicRepository);
    private const string GitLabProjectPrefix = "gid://gitlab/Project/";

    private async Task ReadPublicProjectsAsync(string userPath, string token, HashSet<long> ids,
        Dictionary<long, PublicProject> projects, CancellationToken ct)
    {
        if (ids.Count == 0) return;

        // Project visibility and repository visibility are independent. Verify both
        // in one authenticated read, so an exhausted anonymous quota cannot hide
        // the user's public pushes. Never use mere membership as proof of access.
        var owned = await ReadAsync($"{userPath}/projects?visibility=public&per_page=100&order_by=id", token, ct);
        foreach (var project in owned.EnumerateArray())
        {
            var id = project.GetProperty("id").GetInt64();
            if (!ids.Remove(id) || Text(project, "visibility") != "public") continue;
            var path = Text(project, "path_with_namespace");
            var url = Text(project, "web_url");
            if (path.Length == 0 || url != "https://gitlab.com/" + path) continue;
            projects[id] = new PublicProject(path, url, Text(project, "repository_access_level") == "enabled"
                && !string.IsNullOrEmpty(Text(project, "default_branch")));
        }

        // Projects in another namespace or beyond the first page still require
        // independent proof of anonymous access. Never send the event token here.
        foreach (var batch in ids.Chunk(100))
        {
            var result = await PublicGitLabQueryAsync("""
                query PublicProjects($ids:[ID!]!) {
                  projects(ids:$ids, first:100) {
                    nodes { id visibility fullPath webUrl repository { rootRef } }
                  }
                }
                """, new { ids = batch.Select(id => GitLabProjectPrefix + id) }, ct);
            if (!result.TryGetProperty("projects", out var visible) || visible.ValueKind != JsonValueKind.Object)
                throw new JsonException("GitLab project visibility could not be verified.");
            foreach (var project in Nodes(result, "projects"))
            {
                var gid = Text(project, "id");
                if (Text(project, "visibility") != "public" || !gid.StartsWith(GitLabProjectPrefix, StringComparison.Ordinal)
                    || !long.TryParse(gid.AsSpan(GitLabProjectPrefix.Length), out var id) || !ids.Contains(id)) continue;
                var path = Text(project, "fullPath");
                var url = Text(project, "webUrl");
                if (path.Length == 0 || url != "https://gitlab.com/" + path) continue;
                projects[id] = new PublicProject(path, url, project.TryGetProperty("repository", out var repo)
                    && repo.ValueKind == JsonValueKind.Object && !string.IsNullOrEmpty(Text(repo, "rootRef")));
            }
        }
    }

    private async Task<DevelopmentProviderData> GitLabAsync(DateTime now, CancellationToken ct)
    {
        var username = configuration["GitLab:Username"] ?? "vinipux28";
        var token = configuration["GitLab:Token"];
        if (string.IsNullOrWhiteSpace(token)) throw new InvalidOperationException("GitLab is not configured.");
        var projects = new Dictionary<long, PublicProject>();
        var contributions = new Dictionary<DateTime, int>();
        var activities = new List<RecentActivity>();
        var builds = new List<BuildStatus>();
        var seen = new HashSet<long>();
        var current = 0;
        var previous = 0;
        var incomplete = false;
        var items = new List<JsonElement>();
        var userPath = $"https://gitlab.com/api/v4/users/{Uri.EscapeDataString(username)}";
        var eventUrl = $"{userPath}/events?after={now.Date.AddDays(-365):yyyy-MM-dd}&before={now.Date.AddDays(1):yyyy-MM-dd}&sort=desc";
        for (var page = 1; ; page++)
        {
            // GitLab filters events after pagination. A short (even empty) page can have a successor.
            // Build our own page URL so a Link header can never redirect the token to another host.
            bool? more = null;
            var events = await ReadAsync($"{eventUrl}&per_page=100&page={page}", token, ct, readHeaders: headers =>
            {
                if (headers.TryGetValues("Link", out var links))
                    more = links.Any(link => link.Contains("rel=\"next\"", StringComparison.OrdinalIgnoreCase));
                else if (headers.TryGetValues("X-Next-Page", out var pages))
                    more = pages.Any(value => !string.IsNullOrWhiteSpace(value));
            });
            foreach (var item in events.EnumerateArray())
            {
                if (!seen.Add(item.GetProperty("id").GetInt64()) || !item.TryGetProperty("project_id", out var projectId) || projectId.ValueKind != JsonValueKind.Number) continue;
                var timestamp = item.GetProperty("created_at").GetDateTime().ToUniversalTime();
                if (timestamp >= now.Date.AddDays(-364) && timestamp <= now) items.Add(item);
            }
            if (!(more ?? events.GetArrayLength() == 100)) break;
        }

        DateTimeOffset? retryAt = null;
        try
        {
            await ReadPublicProjectsAsync(userPath, token,
                items.Select(item => item.GetProperty("project_id").GetInt64()).ToHashSet(), projects, ct);
        }
        catch (DevelopmentRateLimitException limited) when (projects.Count > 0)
        {
            retryAt = limited.RetryAt;
        }

        foreach (var group in items.GroupBy(item => item.GetProperty("project_id").GetInt64()))
        {
            if (!projects.TryGetValue(group.Key, out var project)) continue;
            var (repository, projectUrl, readable) = project;

            void AddActivity(JsonElement item, string title, string url, string type)
            {
                var timestamp = item.GetProperty("created_at").GetDateTime().ToUniversalTime();
                contributions[timestamp.Date] = contributions.GetValueOrDefault(timestamp.Date) + 1;
                activities.Add(new RecentActivity {
                    Id = Text(item, "id"), Provider = "gitlab", Type = type, Repository = repository,
                    Title = string.IsNullOrWhiteSpace(title) ? Text(item, "action_name") : title.Split('\n')[0],
                    Url = url, Timestamp = timestamp
                });
            }

            foreach (var item in group)
            {
                if (!readable || !item.TryGetProperty("push_data", out var push) || push.ValueKind != JsonValueKind.Object) continue;
                var count = push.TryGetProperty("commit_count", out var n) && n.ValueKind == JsonValueKind.Number ? n.GetInt32() : 0;
                var sha = Text(push, "commit_to");
                // Ordinary branch deletions have null commit_to and ref_count. Bulk pushes
                // record the number of refs but omit individual commit counts and SHAs.
                incomplete |= count == 0 && sha.Length == 0 && Text(push, "action") != "removed"
                    && push.TryGetProperty("ref_count", out var refs) && refs.ValueKind == JsonValueKind.Number
                    && refs.TryGetInt32(out var refCount) && refCount > 0;
                var timestamp = item.GetProperty("created_at").GetDateTime().ToUniversalTime();
                if (timestamp >= now.AddDays(-14)) current += count;
                else if (timestamp >= now.AddDays(-28)) previous += count;
                var url = sha.Length > 0 ? projectUrl + "/-/commit/" + Uri.EscapeDataString(sha) : projectUrl;
                AddActivity(item, Text(push, "commit_title"), url, count > 0 ? "commit" : "activity");
            }

            // Several events can describe the same item. Query each public target only
            // once, including both issues and merge requests in a single bounded request.
            if (retryAt.HasValue) continue;
            var targets = group.Where(item => Text(item, "target_type") is "Issue" or "MergeRequest"
                    && long.TryParse(Text(item, "target_iid"), out var iid) && iid > 0)
                .ToLookup(item => (Type: Text(item, "target_type"), Iid: Text(item, "target_iid")));
            foreach (var batch in targets.Select(items => items.Key).Chunk(30))
            {
                var issues = batch.Where(item => item.Type == "Issue").Select(item => item.Iid).ToArray();
                var merges = batch.Where(item => item.Type == "MergeRequest").Select(item => item.Iid).ToArray();
                try
                {
                    var data = await PublicGitLabQueryAsync("""
                        query ActivityTargets($path:ID!, $issues:[String!]!, $merges:[String!]!, $hasIssues:Boolean!, $hasMerges:Boolean!) {
                          project(fullPath:$path) {
                            id visibility
                            issues(iids:$issues, first:30) @include(if:$hasIssues) {
                              nodes { iid confidential title webUrl }
                            }
                            mergeRequests(iids:$merges, first:30) @include(if:$hasMerges) {
                              nodes { iid title webUrl }
                            }
                          }
                        }
                        """, new { path = repository, issues, merges, hasIssues = issues.Length > 0, hasMerges = merges.Length > 0 }, ct);
                    if (!data.TryGetProperty("project", out var visible) || visible.ValueKind != JsonValueKind.Object
                        || Text(visible, "id") != GitLabProjectPrefix + group.Key || Text(visible, "visibility") != "public") continue;
                    foreach (var (type, key) in new[] { ("Issue", "issues"), ("MergeRequest", "mergeRequests") })
                    {
                        foreach (var target in Nodes(visible, key))
                        {
                            if (type == "Issue" && (!target.TryGetProperty("confidential", out var flag) || flag.ValueKind != JsonValueKind.False)) continue;
                            var url = Text(target, "webUrl");
                            if (!url.StartsWith(projectUrl + "/-/", StringComparison.Ordinal)) continue;
                            foreach (var item in targets[(type, Text(target, "iid"))])
                                AddActivity(item, Text(target, "title"), url, "activity");
                        }
                    }
                }
                catch (DevelopmentRateLimitException limited)
                {
                    // Finish counting already verified pushes without further HTTP calls.
                    retryAt = limited.RetryAt;
                    break;
                }
                catch (Exception ex) when (ex is HttpRequestException or JsonException)
                {
                    incomplete = true;
                }
            }
        }

        var repositories = configuration.GetSection("GitLab:Repositories").Get<string[]>()
            ?? ["vinipux28/personal-website", "vinipux28/motion", "vinipux28/autonomous-car"];
        foreach (var paths in repositories.Distinct(StringComparer.OrdinalIgnoreCase).Chunk(10))
        {
            if (retryAt.HasValue) break;
            try
            {
                var response = await PublicGitLabQueryAsync("""
                    query LatestBuilds($paths:[String!]!) {
                      projects(fullPaths:$paths, first:10) {
                        nodes {
                          visibility fullPath
                          pipelines(first:1) { nodes { status ref updatedAt path } }
                        }
                      }
                    }
                    """, new { paths }, ct);
                foreach (var project in Nodes(response, "projects"))
                {
                    if (Text(project, "visibility") != "public") continue;
                    foreach (var run in Nodes(project, "pipelines").Take(1))
                    {
                        var status = Text(run, "status").ToLowerInvariant();
                        builds.Add(new BuildStatus
                        {
                            Provider = "gitlab", Repository = Text(project, "fullPath"), WorkflowName = "GitLab CI",
                            Status = status == "failed" ? "failure" : status, Branch = Text(run, "ref"),
                            LastRun = run.GetProperty("updatedAt").GetDateTime().ToUniversalTime(),
                            Url = "https://gitlab.com/" + Text(run, "path").TrimStart('/')
                        });
                    }
                }
            }
            catch (DevelopmentRateLimitException limited)
            {
                retryAt = limited.RetryAt;
                break;
            }
            catch (Exception ex) when (ex is HttpRequestException or JsonException)
            {
                // Optional CI metadata must not turn a valid contribution history into a zero.
                incomplete = true;
            }
        }
        // A throttled refresh with no verified activity must retain the saved snapshot.
        if (retryAt.HasValue && activities.Count == 0) throw new DevelopmentRateLimitException(retryAt.Value);
        return new DevelopmentProviderData
        {
            Provider = "gitlab", LastSuccessAt = now, CurrentCommits = current, PreviousCommits = previous,
            Contributions = contributions.Select(d => new ContributionDay { Date = d.Key, Count = d.Value }).ToList(),
            Activities = activities, Builds = builds, Incomplete = incomplete || retryAt.HasValue, RetryAt = retryAt
        };
    }

    private async Task<JsonElement> PublicGitLabQueryAsync(string query, object variables, CancellationToken ct)
    {
        var result = await ReadAsync("https://gitlab.com/api/graphql", "", ct, new { query, variables });
        if (result.TryGetProperty("errors", out _) || !result.TryGetProperty("data", out var data) || data.ValueKind != JsonValueKind.Object)
            throw new JsonException("GitLab could not verify public data.");
        return data;
    }

    private static IEnumerable<JsonElement> Nodes(JsonElement parent, string key)
    {
        if (parent.TryGetProperty(key, out var connection) && connection.ValueKind == JsonValueKind.Object &&
            connection.TryGetProperty("nodes", out var nodeList) && nodeList.ValueKind == JsonValueKind.Array)
            foreach (var node in nodeList.EnumerateArray())
                if (node.ValueKind == JsonValueKind.Object) yield return node;
    }


    private static string Text(JsonElement item, string property) => item.TryGetProperty(property, out var value) && value.ValueKind != JsonValueKind.Null ? value.ToString() : "";
}
