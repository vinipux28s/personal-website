using System.Net.Http.Headers;
using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Services;

public interface IGitHubService
{
    Task<CommitStats> GetCommitStatsAsync();
    Task<GitHubDashboard> GetDashboardAsync();
    Task<CodingStreak> GetCodingStreakAsync();
    Task<List<BuildStatus>> GetBuildStatusesAsync();
    Task<List<RecentActivity>> GetRecentActivitiesAsync();
}

public class GitHubService : IGitHubService
{
    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;
    private readonly ILogger<GitHubService> _logger;

    public GitHubService(HttpClient httpClient, IConfiguration configuration, ILogger<GitHubService> logger)
    {
        _httpClient = httpClient;
        _configuration = configuration;
        _logger = logger;

        _httpClient.BaseAddress = new Uri("https://api.github.com/graphql");
        _httpClient.DefaultRequestHeaders.UserAgent.Add(new ProductInfoHeaderValue("LogicCommandCenter", "1.0"));
    }

    public async Task<CommitStats> GetCommitStatsAsync()
    {
        var accounts = _configuration.GetSection("GitHub:Accounts").Get<GitHubAccountConfig[]>();
        if (accounts == null || accounts.Length == 0)
        {
            _logger.LogWarning("No GitHub accounts configured.");
            return new CommitStats { TotalCommits = 0, Trend = "0%" };
        }

        var currentYearCommits = 0;
        var previousYearCommits = 0;

        // Calculate dates for Period-Over-Period comparison
        // Current period: Last 2 weeks
        var now = DateTime.UtcNow;
        var currentPeriodStart = now.AddDays(-14);
        var previousPeriodStart = currentPeriodStart.AddDays(-14);

        foreach (var account in accounts)
        {
            if (string.IsNullOrEmpty(account.Username)) continue;
            
            // Fetch current period
            currentYearCommits += await GetUserCommitsAsync(account.Username, account.Token, currentPeriodStart, now);
            
            // Fetch previous period
            previousYearCommits += await GetUserCommitsAsync(account.Username, account.Token, previousPeriodStart, currentPeriodStart);
        }

        // Calculate trend percentage
        string trend;
        if (previousYearCommits == 0)
        {
            trend = currentYearCommits > 0 ? "+100%" : "0%";
        }
        else
        {
            var percentageChange = ((double)(currentYearCommits - previousYearCommits) / previousYearCommits) * 100;
            trend = $"{(percentageChange >= 0 ? "+" : "")}{percentageChange:F0}%";
        }

        return new CommitStats
        {
            TotalCommits = currentYearCommits,
            Trend = trend
        };
    }

    private async Task<int> GetUserCommitsAsync(string username, string token, DateTime from, DateTime to)
    {
        try
        {
            var query = new
            {
                query = @"
                query($login: String!, $from: DateTime!, $to: DateTime!) {
                  user(login: $login) {
                    contributionsCollection(from: $from, to: $to) {
                      totalCommitContributions
                    }
                  }
                }",
                variables = new { 
                    login = username,
                    from = from.ToString("yyyy-MM-ddTHH:mm:ssZ"),
                    to = to.ToString("yyyy-MM-ddTHH:mm:ssZ")
                }
            };

            var request = new HttpRequestMessage(HttpMethod.Post, "");
            request.Content = JsonContent.Create(query);

            if (!string.IsNullOrEmpty(token))
            {
                request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            }

            var response = await _httpClient.SendAsync(request);
            
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("GitHub API error for user {Username}: {StatusCode}", username, response.StatusCode);
                return 0;
            }

            var result = await response.Content.ReadFromJsonAsync<GitHubGraphQLResponse>();
            return result?.Data?.User?.ContributionsCollection?.TotalCommitContributions ?? 0;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching GitHub commits for {Username}", username);
            return 0;
        }
    }

    public async Task<GitHubDashboard> GetDashboardAsync()
    {
        var commitStats = await GetCommitStatsAsync();
        var codingStreak = await GetCodingStreakAsync();
        var buildStatuses = await GetBuildStatusesAsync();
        var recentActivities = await GetRecentActivitiesAsync();

        return new GitHubDashboard
        {
            CommitStats = commitStats,
            CodingStreak = codingStreak,
            BuildStatuses = buildStatuses,
            RecentActivities = recentActivities
        };
    }

    public async Task<CodingStreak> GetCodingStreakAsync()
    {
        var accounts = _configuration.GetSection("GitHub:Accounts").Get<GitHubAccountConfig[]>();
        if (accounts == null || accounts.Length == 0)
        {
            return new CodingStreak();
        }

        var allContributions = new Dictionary<DateTime, int>();

        foreach (var account in accounts)
        {
            if (string.IsNullOrEmpty(account.Username)) continue;

            try
            {
                var query = new
                {
                    query = @"
                    query($login: String!) {
                      user(login: $login) {
                        contributionsCollection {
                          contributionCalendar {
                            weeks {
                              contributionDays {
                                date
                                contributionCount
                              }
                            }
                          }
                        }
                      }
                    }",
                    variables = new { login = account.Username }
                };

                var request = new HttpRequestMessage(HttpMethod.Post, "");
                request.Content = JsonContent.Create(query);

                if (!string.IsNullOrEmpty(account.Token))
                {
                    request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", account.Token);
                }

                var response = await _httpClient.SendAsync(request);
                if (!response.IsSuccessStatusCode) continue;

                var result = await response.Content.ReadFromJsonAsync<ContributionCalendarResponse>();
                var weeks = result?.Data?.User?.ContributionsCollection?.ContributionCalendar?.Weeks;

                if (weeks != null)
                {
                    foreach (var week in weeks)
                    {
                        if (week.ContributionDays == null) continue;
                        foreach (var day in week.ContributionDays)
                        {
                            if (DateTime.TryParse(day.Date, out var date))
                            {
                                if (!allContributions.ContainsKey(date))
                                    allContributions[date] = 0;
                                allContributions[date] += day.ContributionCount;
                            }
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Error fetching contribution calendar for {Username}", account.Username);
            }
        }

        // Calculate streaks
        var sortedDays = allContributions.OrderByDescending(x => x.Key).ToList();
        var currentStreak = 0;
        var longestStreak = 0;
        var tempStreak = 0;
        var today = DateTime.UtcNow.Date;

        // Current streak: count from today backwards
        foreach (var day in sortedDays)
        {
            var expectedDate = today.AddDays(-currentStreak);
            if (day.Key.Date == expectedDate && day.Value > 0)
            {
                currentStreak++;
            }
            else if (day.Key.Date < expectedDate)
            {
                break;
            }
        }

        // Longest streak: scan all days
        var orderedDays = allContributions.OrderBy(x => x.Key).ToList();
        for (int i = 0; i < orderedDays.Count; i++)
        {
            if (orderedDays[i].Value > 0)
            {
                tempStreak++;
                if (i + 1 < orderedDays.Count)
                {
                    var nextExpected = orderedDays[i].Key.AddDays(1);
                    if (orderedDays[i + 1].Key.Date != nextExpected)
                    {
                        longestStreak = Math.Max(longestStreak, tempStreak);
                        tempStreak = 0;
                    }
                }
            }
            else
            {
                longestStreak = Math.Max(longestStreak, tempStreak);
                tempStreak = 0;
            }
        }
        longestStreak = Math.Max(longestStreak, tempStreak);

        // Get last 30 days of contributions
        var recentContributions = allContributions
            .Where(x => x.Key >= today.AddDays(-30))
            .OrderBy(x => x.Key)
            .Select(x => new ContributionDay { Date = x.Key, Count = x.Value })
            .ToList();

        return new CodingStreak
        {
            CurrentStreak = currentStreak,
            LongestStreak = longestStreak,
            RecentContributions = recentContributions
        };
    }

    public async Task<List<BuildStatus>> GetBuildStatusesAsync()
    {
        var accounts = _configuration.GetSection("GitHub:Accounts").Get<GitHubAccountConfig[]>();
        var repos = _configuration.GetSection("GitHub:Repositories").Get<string[]>();
        
        if (accounts == null || accounts.Length == 0 || repos == null || repos.Length == 0)
        {
            return new List<BuildStatus>();
        }

        var buildStatuses = new List<BuildStatus>();
        var mainAccount = accounts.FirstOrDefault(a => !string.IsNullOrEmpty(a.Token));
        
        if (mainAccount == null) return buildStatuses;

        using var restClient = new HttpClient();
        restClient.BaseAddress = new Uri("https://api.github.com/");
        restClient.DefaultRequestHeaders.UserAgent.Add(new ProductInfoHeaderValue("LogicCommandCenter", "1.0"));
        restClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", mainAccount.Token);

        foreach (var repo in repos)
        {
            try
            {
                var response = await restClient.GetAsync($"repos/{repo}/actions/runs?per_page=1");
                if (!response.IsSuccessStatusCode) continue;

                var result = await response.Content.ReadFromJsonAsync<GitHubActionsResponse>();
                var run = result?.WorkflowRuns?.FirstOrDefault();
                
                if (run != null)
                {
                    buildStatuses.Add(new BuildStatus
                    {
                        Repository = repo.Split('/').LastOrDefault() ?? repo,
                        WorkflowName = run.Name,
                        Status = run.Conclusion ?? run.Status,
                        Branch = run.HeadBranch,
                        LastRun = run.CreatedAt,
                        Url = run.HtmlUrl
                    });
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Error fetching build status for {Repo}", repo);
            }
        }

        return buildStatuses;
    }

    public async Task<List<RecentActivity>> GetRecentActivitiesAsync()
    {
        var accounts = _configuration.GetSection("GitHub:Accounts").Get<GitHubAccountConfig[]>();
        if (accounts == null || accounts.Length == 0)
        {
            return new List<RecentActivity>();
        }

        var activities = new List<RecentActivity>();

        foreach (var account in accounts)
        {
            if (string.IsNullOrEmpty(account.Username)) continue;

            try
            {
                // Create a new client per account to avoid header conflicts
                using var restClient = new HttpClient();
                restClient.BaseAddress = new Uri("https://api.github.com/");
                restClient.DefaultRequestHeaders.UserAgent.Add(new ProductInfoHeaderValue("LogicCommandCenter", "1.0"));
                
                // Use authenticated endpoint for private events when token is available
                string eventsUrl;
                if (!string.IsNullOrEmpty(account.Token))
                {
                    restClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", account.Token);
                    // Use received_events endpoint which includes private repo activity for authenticated users
                    eventsUrl = $"users/{account.Username}/events?per_page=30";
                }
                else
                {
                    eventsUrl = $"users/{account.Username}/events/public?per_page=30";
                }

                var response = await restClient.GetAsync(eventsUrl);
                if (!response.IsSuccessStatusCode)
                {
                    _logger.LogWarning("GitHub events API returned {StatusCode} for {Username}", response.StatusCode, account.Username);
                    continue;
                }

                var events = await response.Content.ReadFromJsonAsync<List<GitHubEvent>>();
                if (events == null) continue;

                foreach (var evt in events.Take(10))
                {
                    var activity = MapEventToActivity(evt);
                    if (activity != null)
                    {
                        activities.Add(activity);
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Error fetching recent activities for {Username}", account.Username);
            }
        }

        return activities
            .OrderByDescending(a => a.Timestamp)
            .Take(10)
            .ToList();
    }

    private static RecentActivity? MapEventToActivity(GitHubEvent evt)
    {
        var repoName = evt.Repo?.Name?.Split('/').LastOrDefault() ?? "unknown";
        
        return evt.Type switch
        {
            "PushEvent" => new RecentActivity
            {
                Type = "commit",
                Repository = repoName,
                Title = evt.Payload?.Commits?.FirstOrDefault()?.Message ?? "Push",
                Url = $"https://github.com/{evt.Repo?.Name}",
                Timestamp = evt.CreatedAt
            },
            "PullRequestEvent" when evt.Payload?.Action == "opened" => new RecentActivity
            {
                Type = "pr_opened",
                Repository = repoName,
                Title = evt.Payload?.PullRequest?.Title ?? "PR Opened",
                Url = evt.Payload?.PullRequest?.HtmlUrl ?? "",
                Timestamp = evt.CreatedAt
            },
            "PullRequestEvent" when evt.Payload?.Action == "closed" => new RecentActivity
            {
                Type = "pr_merged",
                Repository = repoName,
                Title = evt.Payload?.PullRequest?.Title ?? "PR Merged",
                Url = evt.Payload?.PullRequest?.HtmlUrl ?? "",
                Timestamp = evt.CreatedAt
            },
            "IssuesEvent" when evt.Payload?.Action == "opened" => new RecentActivity
            {
                Type = "issue_opened",
                Repository = repoName,
                Title = evt.Payload?.Issue?.Title ?? "Issue Opened",
                Url = evt.Payload?.Issue?.HtmlUrl ?? "",
                Timestamp = evt.CreatedAt
            },
            "IssuesEvent" when evt.Payload?.Action == "closed" => new RecentActivity
            {
                Type = "issue_closed",
                Repository = repoName,
                Title = evt.Payload?.Issue?.Title ?? "Issue Closed",
                Url = evt.Payload?.Issue?.HtmlUrl ?? "",
                Timestamp = evt.CreatedAt
            },
            _ => null
        };
    }
}
