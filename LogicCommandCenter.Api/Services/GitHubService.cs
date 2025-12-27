using System.Net.Http.Headers;
using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Services;

public interface IGitHubService
{
    Task<CommitStats> GetCommitStatsAsync();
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
        // Current period: Last 3 months
        var now = DateTime.UtcNow;
        var currentPeriodStart = now.AddMonths(-3);
        var previousPeriodStart = currentPeriodStart.AddMonths(-3);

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
}
