using System.Net.Http.Headers;
using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Services;

public interface IGitHubService
{
    Task<int> GetTotalCommitsAsync();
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
        
        var token = _configuration["GitHub:ApiToken"];
        if (!string.IsNullOrEmpty(token))
        {
            _httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        }
    }

    public async Task<int> GetTotalCommitsAsync()
    {
        var usernames = _configuration.GetSection("GitHub:Usernames").Get<string[]>();
        if (usernames == null || usernames.Length == 0)
        {
            _logger.LogWarning("No GitHub usernames configured.");
            return 0;
        }

        var totalCommits = 0;

        foreach (var username in usernames)
        {
            totalCommits += await GetUserCommitsAsync(username);
        }

        return totalCommits;
    }

    private async Task<int> GetUserCommitsAsync(string username)
    {
        try
        {
            var query = new
            {
                query = @"
                query($login: String!) {
                  user(login: $login) {
                    contributionsCollection {
                      totalCommitContributions
                    }
                  }
                }",
                variables = new { login = username }
            };

            var response = await _httpClient.PostAsJsonAsync("", query);
            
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
