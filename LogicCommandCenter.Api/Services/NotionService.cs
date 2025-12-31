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
        _httpClient.DefaultRequestHeaders.Add("Notion-Version", "2025-09-03");
    }

    public async Task<NotionPage> GetPageAsync(string pageId)
    {
        // Override version for this request if needed, or set globally.
        // Let's set the header correctly.
        if (_httpClient.DefaultRequestHeaders.Contains("Notion-Version"))
        {
             _httpClient.DefaultRequestHeaders.Remove("Notion-Version");
        }
        _httpClient.DefaultRequestHeaders.Add("Notion-Version", "2025-09-03");
        
        var response = await _httpClient.GetAsync($"pages/{pageId}");
        response.EnsureSuccessStatusCode();
        
        var page = await response.Content.ReadFromJsonAsync<NotionPage>();
        return page ?? throw new InvalidOperationException("Failed to deserialize Notion page.");
    }

    public async Task<List<NotionPage>> GetDatabaseTasksAsync(string databaseId)
    {
        var results = new List<NotionPage>();
        string? cursor = null;
        bool hasMore = true;

        // Filter properties to reduce payload size
        var filterProperties = "filter_properties=title&filter_properties=Site_Project_Name&filter_properties=Site_Project_Created_At&filter_properties=Site_Assignment_Count&filter_properties=Site_Completed_Count&filter_properties=show&filter_properties=Last%20edited%20time";

        while (hasMore)
        {
            // Filter for tasks where show=true OR Site_Assignment_Count > 0 OR Site_Completed_Count > 0
            // All properties are formulas in Notion
            var filter = new
            {
                or = new object[]
                {
                    new
                    {
                        property = "show",
                        formula = new
                        {
                            checkbox = new
                            {
                                equals = true
                            }
                        }
                    },
                    new
                    {
                        property = "Site_Assignment_Count",
                        formula = new
                        {
                            number = new
                            {
                                greater_than = 0
                            }
                        }
                    },
                    new
                    {
                        property = "Site_Completed_Count",
                        formula = new
                        {
                            number = new
                            {
                                greater_than = 0
                            }
                        }
                    }
                }
            };

            object query = string.IsNullOrEmpty(cursor)
                ? new { filter }
                : new { filter, start_cursor = cursor };

            var response = await _httpClient.PostAsJsonAsync($"data_sources/{databaseId}/query?{filterProperties}", query);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync();
                _logger.LogError("Failed to fetch Notion database: {StatusCode}. Response: {ErrorContent}", response.StatusCode, errorContent);
                break;
            }

            var data = await response.Content.ReadFromJsonAsync<NotionQueryResponse>();
            if (data?.Results != null)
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
