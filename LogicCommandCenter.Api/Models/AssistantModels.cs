namespace LogicCommandCenter.Api.Models;

public sealed class AssistantChatRequest
{
    public string Message { get; set; } = string.Empty;
    public string? ConversationId { get; set; }
    public string? LayoutLocale { get; set; }
    public IReadOnlyList<AssistantAttachment> Attachments { get; set; } = [];
    public IReadOnlyList<AssistantImageAttachment> ImageAttachments { get; set; } = [];
}

public sealed record AssistantAttachment(string FileName, string Content);

public sealed record AssistantImageAttachment(string FileName, string MediaType, string Base64Data);

public sealed class AssistantStreamToken
{
    public string Text { get; set; } = string.Empty;
}

public sealed class AssistantStreamDone
{
    public string ConversationId { get; set; } = string.Empty;
}

public sealed class AssistantStreamError
{
    public string Code { get; set; } = "server_error";
    public string Message { get; set; } = "The assistant is unavailable right now. Please try again shortly.";
}

public sealed record AssistantChatMessage(
    string Role,
    string Content,
    IReadOnlyList<AssistantImageAttachment>? Images = null);

public sealed record AssistantContextDocument(
    string Content,
    string? Title,
    string? Source,
    double? Score,
    string? SourceId = null,
    string? ContentHash = null,
    Guid? BlogPostId = null,
    string? Slug = null);

public sealed class AssistantOptions
{
    public const string SectionName = "Assistant";

    public bool Enabled { get; set; } = true;
    public string VectorProvider { get; set; } = "Pinecone";
    public int RequestTimeoutSeconds { get; set; } = 30;
    public int MaxInputCharacters { get; set; } = 700;
    public int MinimumContextMatches { get; set; } = 1;
    public int MaxContextCharacters { get; set; } = 6000;
    public string GuardrailReply { get; set; } =
        "I'm sorry, I only discuss Oleksandr's professional work. Let's talk about his tech stack!";
    public GroqOptions Groq { get; set; } = new();
    public PineconeOptions Pinecone { get; set; } = new();
    public SupabaseOptions Supabase { get; set; } = new();
    public AssistantKnowledgeOptions Knowledge { get; set; } = new();
}

public sealed class AssistantKnowledgeOptions
{
    public bool Enabled { get; set; } = true;
    // Disable only during initial backfill or an explicit rollback.
    public bool UseManagedIndex { get; set; } = false;
    public string DeploymentId { get; set; } = string.Empty;
    internal string? ResolvedNamespace { get; set; }
    public string ManagedNamespace(string legacyNamespace) => ResolvedNamespace ?? legacyNamespace + "-managed";
}

public sealed class AssistantKnowledgeState
{
    public string Namespace { get; set; } = string.Empty;
    public string SourceId { get; set; } = string.Empty;
    public string? DesiredHash { get; set; }
    public string? SyncedHash { get; set; }
    public string[] RecordIds { get; set; } = [];
    public int FailureCount { get; set; }
    public DateTime? NextAttemptAt { get; set; }
    public DateTime? LastSyncedAt { get; set; }
    public string? LastError { get; set; }
}

public sealed class GroqOptions
{
    public string ApiKey { get; set; } = string.Empty;
    public string BaseUrl { get; set; } = "https://api.groq.com/openai/v1";
    public string Model { get; set; } = "qwen/qwen3.8-27b";
    public string[] FallbackModels { get; set; } = [];
    public double Temperature { get; set; } = 0.2;
    public int MaxTokens { get; set; } = 700;
}

public sealed class PineconeOptions
{
    public string ApiKey { get; set; } = string.Empty;
    public string Host { get; set; } = string.Empty;
    public string Namespace { get; set; } = "oleksandr-profile";
    public int TopK { get; set; } = 6;
    public double MinScore { get; set; } = 0.0;
    public string TextField { get; set; } = "text";
    public string TitleField { get; set; } = "title";
    public string SourceField { get; set; } = "source";
}

public sealed class SupabaseOptions
{
    public string Url { get; set; } = string.Empty;
    public string ServiceRoleKey { get; set; } = string.Empty;
    public string RpcName { get; set; } = "match_assistant_documents";
    public int TopK { get; set; } = 6;
    public double MinSimilarity { get; set; } = 0.25;
}
