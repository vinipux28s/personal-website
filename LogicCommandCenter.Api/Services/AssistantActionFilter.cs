using System.Text;
using System.Text.RegularExpressions;
using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Services;

// Hold the protocol suffix while streaming prose. Tokens split across provider chunks stay private.
public sealed partial class AssistantActionFilter
{
    private const string Prefix = "[UI_ACTION:";
    private readonly StringBuilder pending = new();
    private bool inActions;

    public string Push(string token)
    {
        pending.Append(token);
        if (inActions) return "";
        var text = pending.ToString();
        var index = text.IndexOf(Prefix, StringComparison.Ordinal);
        if (index >= 0)
        {
            inActions = true;
            pending.Remove(0, index);
            return text[..index];
        }
        var hold = 0;
        for (var length = 1; length < Prefix.Length && length <= text.Length; length++)
            if (text.EndsWith(Prefix[..length], StringComparison.Ordinal)) hold = length;
        pending.Clear().Append(text.AsSpan(text.Length - hold));
        return text[..(text.Length - hold)];
    }

    public async Task<string> FinishAsync(
        IReadOnlyList<AssistantContextDocument> context, AssistantSourceCatalog? catalog,
        string userMessage, CancellationToken ct)
    {
        var tail = pending.ToString();
        if (!inActions) return Prefix.StartsWith(tail, StringComparison.Ordinal) ? "" : tail;
        var candidates = context.Where(d => d.BlogPostId.HasValue).ToList();
        var current = catalog is null || candidates.Count == 0 ? new List<AssistantContextDocument>() :
            (await catalog.ValidateAsync(candidates, ct)).ToList();
        var actions = new List<string>();
        var seen = new HashSet<string>(StringComparer.Ordinal);
        var posts = new HashSet<Guid>();
        foreach (Match match in ActionPattern().Matches(tail))
        {
            var type = match.Groups[1].Value;
            if (type is "scroll_to_feedback" or "open_metric_drawer") continue;
            var fields = new Dictionary<string, string>();
            var valid = true;
            foreach (Match field in FieldPattern().Matches(match.Groups[2].Value))
                if (!fields.TryAdd(field.Groups[1].Value, field.Groups[2].Value)) valid = false;
            if (!valid) continue;
            if (type == "open_blog")
            {
                if (!BlogIntentPattern().IsMatch(userMessage)) continue;
                if (seen.Add("open_blog")) actions.Add(match.Value);
            }
            else if (type == "open_blog_post")
            {
                if (!fields.TryGetValue("target", out var slug)) continue;
                var original = candidates.FirstOrDefault(d => d.Slug == slug);
                var post = current.FirstOrDefault(d => d.BlogPostId == original?.BlogPostId);
                if (post?.BlogPostId is not Guid id || post.Slug is null || posts.Count >= 2 || !posts.Add(id)) continue;
                // Canonical destination and title come from current sources, never from a generated URL.
                actions.Add($"[UI_ACTION: open_blog_post, target=\"{Escape(post.Slug)}\", label=\"{Escape(post.Title ?? "Read article")}\"]");
            }
            else
            {
                var identity = type + string.Join(',', fields.OrderBy(f => f.Key).Select(f => $"{f.Key}={f.Value}"));
                if (seen.Add(identity)) actions.Add(match.Value);
            }
        }
        return actions.Count == 0 ? "" : "\n" + string.Join('\n', actions);
    }

    private static string Escape(string value) => value.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\n", " ").Replace("\r", " ");

    [GeneratedRegex("\\[UI_ACTION:\\s*([a-z_]+)((?:,\\s*[a-z_]+=\"(?:\\\\.|[^\"\\\\])*\")*)\\s*,\\s*label=\"(?:\\\\.|[^\"\\\\])*\"\\]")]
    private static partial Regex ActionPattern();
    [GeneratedRegex(",\\s*([a-z_]+)=\"((?:\\\\.|[^\"\\\\])*)\"")]
    private static partial Regex FieldPattern();
    [GeneratedRegex(@"\b(blog|blogs|articles?|posts?)\b|блог|статии|публикаци|стать|допис|beitr[aä]g|artikel", RegexOptions.IgnoreCase)]
    private static partial Regex BlogIntentPattern();
}
