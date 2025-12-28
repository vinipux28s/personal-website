using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Services;

public interface INotionService
{
    Task<NotionPage> GetPageAsync(string pageId);
    Task<List<NotionPage>> GetDatabaseTasksAsync(string databaseId);
    Task<double> CalculateGtdVelocityAsync();
}

public class NotionService : INotionService
{
    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;
    private readonly ILogger<NotionService> _logger;

    public NotionService(HttpClient httpClient, IConfiguration configuration, ILogger<NotionService> logger)
    {
        _httpClient = httpClient;
        _configuration = configuration;
        _logger = logger;
        
        _httpClient.BaseAddress = new Uri("https://api.notion.com/v1/");
        _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {_configuration["Notion:ApiToken"]}");
        _httpClient.DefaultRequestHeaders.Add("Notion-Version", "2022-06-28");
    }

    public async Task<NotionPage> GetPageAsync(string pageId)
    {
        // Override version for this request if needed, or set globally.
        // Let's set the header correctly.
        if (_httpClient.DefaultRequestHeaders.Contains("Notion-Version"))
        {
             _httpClient.DefaultRequestHeaders.Remove("Notion-Version");
        }
        _httpClient.DefaultRequestHeaders.Add("Notion-Version", "2022-06-28");
        
        var response = await _httpClient.GetAsync($"pages/{pageId}");
        response.EnsureSuccessStatusCode();
        
        return await response.Content.ReadFromJsonAsync<NotionPage>();
    }

    public async Task<List<NotionPage>> GetDatabaseTasksAsync(string databaseId)
    {
        var results = new List<NotionPage>();
        string? cursor = null;
        bool hasMore = true;

        while (hasMore)
        {
            object query;
            if (string.IsNullOrEmpty(cursor))
            {
                query = new { };
            }
            else
            {
                query = new { start_cursor = cursor };
            }

            var response = await _httpClient.PostAsJsonAsync($"databases/{databaseId}/query", query);
            
            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync();
                _logger.LogError("Failed to fetch Notion database: {StatusCode}. Response: {ErrorContent}", response.StatusCode, errorContent);
                break;
            }

            var data = await response.Content.ReadFromJsonAsync<NotionQueryResponse>();
            if (data != null)
            {
                results.AddRange(data.Results);
                hasMore = data.HasMore;
                cursor = data.NextCursor;
            }
            else
            {
                hasMore = false;
            }
        }

        return results;
    }

    public async Task<double> CalculateGtdVelocityAsync()
    {
        // Mock implementation for velocity calculation
        // In a real scenario, this would query the database for completed tasks in the last week
        return await Task.FromResult(85.5); 
    }
}
