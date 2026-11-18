using LogicCommandCenter.Api.Models.Blog;

namespace LogicCommandCenter.Api.Services.Blog;

internal static class BlogSocialText
{
    public static (string LinkedIn, string X) FromPost(BlogPost post) => (
        post.LinkedInCopy ?? $"{post.Title}\n\n{post.Excerpt}",
        post.XCopy ?? post.Title);

    public static string Normalize(string text) => text.Replace("\r\n", "\n").Replace('\r', '\n').Trim();

    public static string WithArticleUrl(string text, string? articleUrl)
    {
        text = Normalize(text);
        return text.Length == 0 || string.IsNullOrWhiteSpace(articleUrl) || text.Contains(articleUrl, StringComparison.OrdinalIgnoreCase)
            ? text
            : $"{text}\n\n{articleUrl}";
    }
}
