using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Models.Blog;
using Microsoft.EntityFrameworkCore;
using UglyToad.PdfPig;

namespace LogicCommandCenter.Api.Services;

public sealed record AssistantKnowledgeSource(
    string SourceId, string Title, string Body, string ContentHash, Guid? BlogPostId = null, string? Slug = null)
{
    public static AssistantKnowledgeSource Create(string id, string title, string body, Guid? postId = null, string? slug = null)
    {
        // Include the chunk format version so changing chunking forces a complete replacement.
        var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(
            JsonSerializer.Serialize(new { version = 1, title, body, slug })))).ToLowerInvariant();
        return new(id, title, body, hash, postId, slug);
    }

    public static AssistantKnowledgeSource FromPost(BlogPost post) => Create(
        "blog:" + post.Id.ToString("N"), post.Title,
        $"{post.Excerpt}\nTags: {string.Join(", ", post.Tags)}\n\n{post.ContentMarkdown}", post.Id, post.Slug);

    public IReadOnlyList<(string Id, string Text)> Chunks()
    {
        var text = Title + "\n\n" + Body;
        var chunks = new List<(string, string)>();
        for (var start = 0; start < text.Length;)
        {
            var end = Math.Min(start + 2200, text.Length);
            if (end < text.Length)
            {
                var boundary = text.LastIndexOfAny(['\n', ' '], end - 1, Math.Min(400, end - start));
                if (boundary > start) end = boundary + 1;
                if (char.IsHighSurrogate(text[end - 1])) end--;
            }
            var key = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(SourceId))).ToLowerInvariant();
            chunks.Add(($"{key}:{ContentHash}:{chunks.Count}", text[start..end]));
            if (end == text.Length) break;
            start = Math.Max(start + 1, end - 200);
            if (char.IsLowSurrogate(text[start])) start++;
        }
        return chunks;
    }
}

public sealed class AssistantSourceCatalog(LogicCommandCenterContext db, IWebHostEnvironment environment)
{
    private const int MaxKnowledgePdfPages = 30;
    private const int MaxKnowledgePdfCharacters = 100_000;

    public static IReadOnlyList<AssistantKnowledgeSource> ReadMarkdown(string directory)
    {
        if (!Directory.Exists(directory)) throw new InvalidDataException("The assistant Knowledge directory is missing.");
        var sources = new List<AssistantKnowledgeSource>();
        var identities = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var path in Directory.EnumerateFiles(directory, "*.md", SearchOption.AllDirectories).Order(StringComparer.Ordinal))
        {
            var relative = Path.GetRelativePath(directory, path).Replace('\\', '/');
            if (!identities.Add(relative)) throw new InvalidDataException($"Duplicate knowledge filename: {relative}");
            var text = File.ReadAllText(path).Replace("\r\n", "\n").Trim();
            var newline = text.IndexOf('\n');
            var heading = newline < 0 ? text : text[..newline];
            var body = newline < 0 ? "" : text[(newline + 1)..].Trim();
            if (!heading.StartsWith("# ") || heading[2..].Trim().Length == 0 || body.Length == 0)
                throw new InvalidDataException($"Knowledge file {relative} requires a first '# Title' heading and a nonempty body.");
            if (relative.Length > 500 || heading.Length > 302)
                throw new InvalidDataException($"Knowledge filename or title is too long: {relative}");
            sources.Add(AssistantKnowledgeSource.Create("file:" + relative, heading[2..].Trim(), body));
        }
        return sources;
    }

    public static IReadOnlyList<AssistantKnowledgeSource> ReadSources(string directory)
    {
        var sources = ReadMarkdown(directory).ToList();
        foreach (var path in Directory.EnumerateFiles(directory, "*.pdf", SearchOption.AllDirectories).Order(StringComparer.Ordinal))
        {
            var relative = Path.GetRelativePath(directory, path).Replace('\\', '/');
            using var document = PdfDocument.Open(path);
            if (document.NumberOfPages > MaxKnowledgePdfPages)
                throw new InvalidDataException($"Knowledge PDF {relative} exceeds {MaxKnowledgePdfPages} pages.");

            var body = string.Join("\n\n", document.GetPages().Select(page => page.Text)).Trim();
            if (body.Length == 0)
                throw new InvalidDataException($"Knowledge PDF {relative} contains no extractable text.");
            if (body.Length > MaxKnowledgePdfCharacters)
                body = body[..MaxKnowledgePdfCharacters];

            sources.Add(AssistantKnowledgeSource.Create("pdf:" + relative, Path.GetFileNameWithoutExtension(relative), body));
        }

        return sources;
    }

    public AssistantImageAttachment ReadProfileImage()
    {
        var path = Path.Combine(environment.ContentRootPath, "Knowledge", "profile-432.webp");
        var bytes = File.ReadAllBytes(path);
        return new AssistantImageAttachment("Oleksandr's profile photo", "image/webp", Convert.ToBase64String(bytes));
    }

    public async Task<IReadOnlyDictionary<string, AssistantKnowledgeSource>> ReadAsync(CancellationToken ct)
    {
        var sources = ReadSources(Path.Combine(environment.ContentRootPath, "Knowledge")).ToDictionary(s => s.SourceId);
        var posts = await db.BlogPosts.AsNoTracking().Where(p => p.Status == BlogPostStatus.Published).ToListAsync(ct);
        foreach (var post in posts)
        {
            var source = AssistantKnowledgeSource.FromPost(post);
            sources.Add(source.SourceId, source);
        }
        return sources;
    }

    public async Task<IReadOnlyList<AssistantContextDocument>> ValidateAsync(IEnumerable<AssistantContextDocument> documents, CancellationToken ct)
    {
        var sources = await ReadAsync(ct);
        var chunks = sources.Values.ToDictionary(s => s.SourceId, s => s.Chunks().Select(c => c.Text).ToHashSet(StringComparer.Ordinal));
        return documents.Where(d => d.SourceId is not null && sources.TryGetValue(d.SourceId, out var source)
                && source.ContentHash == d.ContentHash
                && chunks[d.SourceId].Contains(d.Content))
            .Select(d => d with { Title = sources[d.SourceId!].Title, BlogPostId = sources[d.SourceId!].BlogPostId,
                Slug = sources[d.SourceId!].Slug }).ToList();
    }
}
