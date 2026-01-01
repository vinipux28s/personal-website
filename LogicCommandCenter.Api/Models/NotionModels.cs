using System.Text.Json.Serialization;

namespace LogicCommandCenter.Api.Models;

public class NotionWebhookPayload
{
    [JsonPropertyName("id")]
    public string? Id { get; set; }
    
    [JsonPropertyName("timestamp")]
    public DateTime Timestamp { get; set; }
    
    [JsonPropertyName("type")]
    public string? Type { get; set; }
    
    [JsonPropertyName("entity")]
    public NotionWebhookEntity? Entity { get; set; }
    
    [JsonPropertyName("data")]
    public NotionWebhookData? Data { get; set; }
}

public class NotionWebhookEntity
{
    [JsonPropertyName("id")]
    public string? Id { get; set; }
    
    [JsonPropertyName("type")]
    public string? Type { get; set; }
}

public class NotionWebhookData
{
    [JsonPropertyName("parent")]
    public NotionWebhookParent? Parent { get; set; }
}

public class NotionWebhookParent
{
    [JsonPropertyName("id")]
    public string? Id { get; set; }
    
    [JsonPropertyName("type")]
    public string? Type { get; set; }
    
    [JsonPropertyName("database_id")]
    public string? DatabaseId { get; set; }
}

public class NotionQueryResponse
{
    [JsonPropertyName("object")]
    public string? Object { get; set; }
    
    [JsonPropertyName("results")]
    public List<NotionPage>? Results { get; set; }
    
    [JsonPropertyName("next_cursor")]
    public string? NextCursor { get; set; }
    
    [JsonPropertyName("has_more")]
    public bool HasMore { get; set; }
}

public class NotionPage
{
    [JsonPropertyName("id")]
    public string? Id { get; set; }
    
    [JsonPropertyName("object")]
    public string? Object { get; set; }
    
    [JsonPropertyName("created_time")]
    public DateTime CreatedTime { get; set; }
    
    [JsonPropertyName("last_edited_time")]
    public DateTime LastEditedTime { get; set; }
    
    [JsonPropertyName("properties")]
    public Dictionary<string, NotionProperty>? Properties { get; set; }
}

public class NotionProperty
{
    [JsonPropertyName("id")]
    public string? Id { get; set; }
    
    [JsonPropertyName("type")]
    public string? Type { get; set; }
    
    [JsonPropertyName("checkbox")]
    public bool? Checkbox { get; set; }
    
    [JsonPropertyName("status")]
    public NotionStatus? Status { get; set; }
    
    [JsonPropertyName("date")]
    public NotionDate? Date { get; set; }
    
    [JsonPropertyName("title")]
    public List<NotionRichText>? Title { get; set; }

    [JsonPropertyName("formula")]
    public NotionFormula? Formula { get; set; }

    [JsonPropertyName("rollup")]
    public NotionRollup? Rollup { get; set; }
}

public class NotionRollup
{
    [JsonPropertyName("type")]
    public string? Type { get; set; }

    [JsonPropertyName("array")]
    public List<NotionProperty>? Array { get; set; }
}

public class NotionFormula
{
    [JsonPropertyName("type")]
    public string? Type { get; set; }

    [JsonPropertyName("string")]
    public string? String { get; set; }

    [JsonPropertyName("boolean")]
    public bool? Boolean { get; set; }

    [JsonPropertyName("number")]
    public double? Number { get; set; }
}

public class NotionStatus
{
    [JsonPropertyName("id")]
    public string? Id { get; set; }

    [JsonPropertyName("name")]
    public string? Name { get; set; }
    
    [JsonPropertyName("color")]
    public string? Color { get; set; }
}

public class NotionDate
{
    [JsonPropertyName("start")]
    public string? Start { get; set; }
    
    [JsonPropertyName("end")]
    public string? End { get; set; }
}

public class NotionRichText
{
    [JsonPropertyName("plain_text")]
    public string? PlainText { get; set; }
}
