using System.ComponentModel.DataAnnotations;

namespace LogicCommandCenter.Api.Models;

public class User
{
    public Guid Id { get; set; }
    
    [Required]
    public string Provider { get; set; } = string.Empty; // "github" or "google"
    
    [Required]
    public string ProviderId { get; set; } = string.Empty;
    
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;
    
    public string Name { get; set; } = string.Empty;
    
    public string AvatarUrl { get; set; } = string.Empty;
    
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    public DateTime LastLogin { get; set; } = DateTime.UtcNow;
    
    public bool IsAdmin { get; set; } = false;
}
