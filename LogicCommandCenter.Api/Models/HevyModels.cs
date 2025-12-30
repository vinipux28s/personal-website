using System.Text.Json.Serialization;

namespace LogicCommandCenter.Api.Models;

/// <summary>
/// Request body for Hevy login API
/// </summary>
public class HevyLoginRequest
{
    [JsonPropertyName("emailOrUsername")]
    public string EmailOrUsername { get; set; } = string.Empty;
    
    [JsonPropertyName("password")]
    public string Password { get; set; } = string.Empty;
}

/// <summary>
/// Response from Hevy login API
/// </summary>
public class HevyLoginResponse
{
    [JsonPropertyName("auth_token")]
    public string AuthToken { get; set; } = string.Empty;
    
    [JsonPropertyName("user_id")]
    public string UserId { get; set; } = string.Empty;
    
    [JsonPropertyName("username")]
    public string Username { get; set; } = string.Empty;
    
    [JsonPropertyName("email")]
    public string Email { get; set; } = string.Empty;
}

/// <summary>
/// Individual workout from Hevy API (workouts_batch endpoint)
/// </summary>
public class HevyWorkout
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;
    
    [JsonPropertyName("name")]
    public string? Name { get; set; }
    
    [JsonPropertyName("index")]
    public long Index { get; set; }
    
    [JsonPropertyName("short_id")]
    public string? ShortId { get; set; }
    
    [JsonPropertyName("description")]
    public string? Description { get; set; }
    
    [JsonPropertyName("start_time")]
    public long StartTimeUnix { get; set; }
    
    [JsonPropertyName("end_time")]
    public long? EndTimeUnix { get; set; }
    
    [JsonPropertyName("created_at")]
    public string? CreatedAt { get; set; }
    
    [JsonPropertyName("updated_at")]
    public string? UpdatedAt { get; set; }
    
    [JsonPropertyName("exercises")]
    public List<HevyExercise> Exercises { get; set; } = new();
    
    [JsonPropertyName("estimated_volume_kg")]
    public decimal? EstimatedVolumeKg { get; set; }
    
    [JsonPropertyName("nth_workout")]
    public int? NthWorkout { get; set; }
    
    [JsonPropertyName("routine_id")]
    public string? RoutineId { get; set; }
    
    // Helper properties to convert Unix timestamps to DateTime
    [JsonIgnore]
    public DateTime StartTime => DateTimeOffset.FromUnixTimeSeconds(StartTimeUnix).UtcDateTime;
    
    [JsonIgnore]
    public DateTime? EndTime => EndTimeUnix.HasValue 
        ? DateTimeOffset.FromUnixTimeSeconds(EndTimeUnix.Value).UtcDateTime 
        : null;
}

/// <summary>
/// Exercise within a Hevy workout
/// </summary>
public class HevyExercise
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;
    
    [JsonPropertyName("exercise_template_id")]
    public string ExerciseTemplateId { get; set; } = string.Empty;
    
    [JsonPropertyName("superset_id")]
    public string? SupersetId { get; set; }
    
    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty;
    
    [JsonPropertyName("notes")]
    public string? Notes { get; set; }
    
    [JsonPropertyName("muscle_group")]
    public string? MuscleGroup { get; set; }
    
    [JsonPropertyName("other_muscles")]
    public List<string>? OtherMuscles { get; set; }
    
    [JsonPropertyName("equipment_category")]
    public string? EquipmentCategory { get; set; }
    
    [JsonPropertyName("exercise_type")]
    public string? ExerciseType { get; set; }
    
    [JsonPropertyName("thumbnail_url")]
    public string? ThumbnailUrl { get; set; }
    
    [JsonPropertyName("url")]
    public string? VideoUrl { get; set; }
    
    [JsonPropertyName("rest_seconds")]
    public int? RestSeconds { get; set; }
    
    [JsonPropertyName("sets")]
    public List<HevySet> Sets { get; set; } = new();
}

/// <summary>
/// Individual set within a Hevy exercise
/// </summary>
public class HevySet
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;
    
    [JsonPropertyName("index")]
    public int Index { get; set; }
    
    [JsonPropertyName("indicator")]
    public string? Indicator { get; set; } // "normal", "warmup", "failure", "dropset"
    
    [JsonPropertyName("weight_kg")]
    public decimal? WeightKg { get; set; }
    
    [JsonPropertyName("reps")]
    public int? Reps { get; set; }
    
    [JsonPropertyName("distance_meters")]
    public decimal? DistanceMeters { get; set; }
    
    [JsonPropertyName("duration_seconds")]
    public int? DurationSeconds { get; set; }
    
    [JsonPropertyName("rpe")]
    public decimal? Rpe { get; set; }
    
    [JsonPropertyName("completed_at")]
    public string? CompletedAt { get; set; }
    
    [JsonPropertyName("prs")]
    public List<HevyPersonalRecord>? Prs { get; set; }
    
    [JsonPropertyName("personalRecords")]
    public List<HevyPersonalRecord>? PersonalRecords { get; set; }
}

/// <summary>
/// Personal record marker within a set
/// </summary>
public class HevyPersonalRecord
{
    [JsonPropertyName("type")]
    public string Type { get; set; } = string.Empty; // "best_weight", "best_volume", "best_1rm"
    
    [JsonPropertyName("value")]
    public decimal Value { get; set; }
}

/// <summary>
/// Exercise template from Hevy API
/// </summary>
public class HevyExerciseTemplate
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;
    
    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty;
    
    [JsonPropertyName("primary_muscle_group")]
    public string? PrimaryMuscleGroup { get; set; }
    
    [JsonPropertyName("secondary_muscle_groups")]
    public List<string> SecondaryMuscleGroups { get; set; } = new();
    
    [JsonPropertyName("exercise_type")]
    public string ExerciseType { get; set; } = string.Empty;
}
