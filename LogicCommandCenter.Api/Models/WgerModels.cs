using System.Text.Json.Serialization;

namespace LogicCommandCenter.Api.Models;

public class WgerWorkoutLog
{
    [JsonPropertyName("id")]
    public int Id { get; set; }
    
    [JsonPropertyName("date")]
    public string? Date { get; set; }
    
    [JsonPropertyName("reps")]
    public int Reps { get; set; }
    
    [JsonPropertyName("weight")]
    public decimal Weight { get; set; }
}

public class WgerResponse<T>
{
    [JsonPropertyName("results")]
    public List<T>? Results { get; set; }
}
