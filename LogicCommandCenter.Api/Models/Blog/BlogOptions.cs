namespace LogicCommandCenter.Api.Models.Blog;

/// <summary>Configuration for Buffer, DEV.to, and social metric polling.</summary>
public class BlogOptions
{
    public const string SectionName = "Blog";

    public BufferOptions Buffer { get; set; } = new();
    public DevToOptions DevTo { get; set; } = new();
    public SocialMetricsOptions SocialMetrics { get; set; } = new();
    public string MediaPublicBaseUrl { get; set; } = string.Empty;
    public string PublicSiteBaseUrl { get; set; } = string.Empty;
}

public class BufferOptions
{
    public string AccessToken { get; set; } = string.Empty;
    public string BaseUrl { get; set; } = "https://api.buffer.com";
    public string LinkedInChannelId { get; set; } = string.Empty;
    public string XChannelId { get; set; } = string.Empty;
}

public class DevToOptions
{
    public string ApiKey { get; set; } = string.Empty;
    public string BaseUrl { get; set; } = "https://dev.to/api";
}

public class SocialMetricsOptions
{
    /// <summary>How often the background poller refreshes external counters.</summary>
    public int PollIntervalMinutes { get; set; } = 1440;
}
