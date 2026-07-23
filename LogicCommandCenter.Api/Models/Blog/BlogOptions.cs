namespace LogicCommandCenter.Api.Models.Blog;

/// <summary>Configuration for Buffer, DEV.to, and social metric polling.</summary>
public class BlogOptions
{
    public const string SectionName = "Blog";

    public BufferOptions Buffer { get; set; } = new();
    public DevToOptions DevTo { get; set; } = new();
    public SocialMetricsOptions SocialMetrics { get; set; } = new();
}

public class BufferOptions
{
    public string AccessToken { get; set; } = string.Empty;
    public string BaseUrl { get; set; } = "https://api.bufferapp.com/1";
    public string LinkedInProfileId { get; set; } = string.Empty;
    public string XProfileId { get; set; } = string.Empty;
}

public class DevToOptions
{
    public string ApiKey { get; set; } = string.Empty;
    public string BaseUrl { get; set; } = "https://dev.to/api";
}

public class SocialMetricsOptions
{
    /// <summary>How often the background poller refreshes external counters.</summary>
    public int PollIntervalMinutes { get; set; } = 30;
}
