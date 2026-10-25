using LogicCommandCenter.Api.Models.Blog;

namespace LogicCommandCenter.Api.Services.Blog;

internal static class BlogSocialText
{
    public static (string LinkedIn, string X) FromPost(BlogPost post) => (
        string.IsNullOrWhiteSpace(post.LinkedInCopy) ? $"{post.Title}\n\n{post.Excerpt}" : post.LinkedInCopy,
        string.IsNullOrWhiteSpace(post.XCopy) ? post.Title : post.XCopy);

    public static string Normalize(string text) => text.Replace("\r\n", "\n").Replace('\r', '\n').Trim();

    public static string WithArticleUrl(string text, string? articleUrl)
    {
        text = Normalize(text);
        return string.IsNullOrWhiteSpace(articleUrl) || text.Contains(articleUrl, StringComparison.OrdinalIgnoreCase)
            ? text
            : $"{text}\n\n{articleUrl}";
    }
}
