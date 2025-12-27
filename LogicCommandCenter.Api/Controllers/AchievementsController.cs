using Microsoft.AspNetCore.Mvc;
using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Controllers;

/// <summary>
/// Controller for achievements and bento-grid ledger
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class AchievementsController : ControllerBase
{
    private readonly ILogger<AchievementsController> _logger;

    // Static achievement data - in production could come from database
    private static readonly List<Achievement> _achievements = new()
    {
        new Achievement
        {
            Id = 1,
            Title = "3rd Place, National Physics Olympiad",
            Category = AchievementCategory.Olympiads,
            Year = "2023",
            Context = "Outperformed 500+ students in regional finals",
            Impact = "Proof of Logic",
            Featured = true
        },
        new Achievement
        {
            Id = 2,
            Title = "Co-founder of Synthi",
            Category = AchievementCategory.Tech,
            Year = "2024",
            Context = "Building AI-native collaborative IDE",
            Impact = "Leading Innovation",
            Featured = true
        },
        new Achievement
        {
            Id = 3,
            Title = "Clean Architecture Expert",
            Category = AchievementCategory.Tech,
            Year = "2024",
            Context = "Implemented enterprise-scale .NET solutions",
            Impact = "Engineering Excellence",
            Featured = true
        },
        new Achievement
        {
            Id = 4,
            Title = "Regional Mathematics Competition Winner",
            Category = AchievementCategory.Olympiads,
            Year = "2022",
            Context = "First place in Burgas regional mathematics olympiad"
        },
        new Achievement
        {
            Id = 5,
            Title = "Advanced Computer Programming Certificate",
            Category = AchievementCategory.Academic,
            Year = "2024",
            Context = "VSCPI Burgas - Top of class performance"
        },
        new Achievement
        {
            Id = 6,
            Title = "Open Source Contributor",
            Category = AchievementCategory.Tech,
            Year = "2023-2024",
            Context = "Active contributions to .NET ecosystem projects"
        },
        new Achievement
        {
            Id = 7,
            Title = "Physics & Math Lyceum Honor Graduate",
            Category = AchievementCategory.Academic,
            Year = "2023",
            Context = "Kharkiv Physics & Math Lyceum No. 27 - Distinction honors"
        },
        new Achievement
        {
            Id = 8,
            Title = "Hackathon Finalist",
            Category = AchievementCategory.Tech,
            Year = "2023",
            Context = "Built real-time collaboration system in 48 hours"
        },
        new Achievement
        {
            Id = 9,
            Title = "Advanced Algorithms Certification",
            Category = AchievementCategory.Academic,
            Year = "2023",
            Context = "Complex data structures and optimization techniques"
        },
        new Achievement
        {
            Id = 10,
            Title = "School Physics Olympiad Gold Medal",
            Category = AchievementCategory.Olympiads,
            Year = "2022",
            Context = "Perfect score in theoretical physics section"
        }
    };

    public AchievementsController(ILogger<AchievementsController> logger)
    {
        _logger = logger;
    }

    /// <summary>
    /// GET /api/achievements
    /// Returns all achievements for the bento-grid ledger
    /// </summary>
    [HttpGet]
    [ProducesResponseType<AchievementsResponse>(StatusCodes.Status200OK)]
    public ActionResult<AchievementsResponse> GetAchievements()
    {
        _logger.LogInformation("Fetching achievements at {Time}", DateTime.UtcNow);

        return Ok(new AchievementsResponse
        {
            Achievements = _achievements
        });
    }

    /// <summary>
    /// GET /api/achievements/featured
    /// Returns only featured achievements
    /// </summary>
    [HttpGet("featured")]
    [ProducesResponseType<AchievementsResponse>(StatusCodes.Status200OK)]
    public ActionResult<AchievementsResponse> GetFeaturedAchievements()
    {
        var featured = _achievements.Where(a => a.Featured).ToList();

        return Ok(new AchievementsResponse
        {
            Achievements = featured
        });
    }

    /// <summary>
    /// GET /api/achievements/category/{category}
    /// Returns achievements filtered by category
    /// </summary>
    [HttpGet("category/{category}")]
    [ProducesResponseType<AchievementsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public ActionResult<AchievementsResponse> GetAchievementsByCategory(string category)
    {
        if (!Enum.TryParse<AchievementCategory>(category, true, out var parsedCategory))
        {
            return BadRequest(new { Error = $"Invalid category: {category}. Valid categories are: Academic, Tech, Olympiads" });
        }

        var filtered = _achievements.Where(a => a.Category == parsedCategory).ToList();

        return Ok(new AchievementsResponse
        {
            Achievements = filtered
        });
    }

    /// <summary>
    /// GET /api/achievements/{id}
    /// Returns a specific achievement by ID
    /// </summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType<Achievement>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public ActionResult<Achievement> GetAchievement(int id)
    {
        var achievement = _achievements.FirstOrDefault(a => a.Id == id);

        if (achievement == null)
        {
            return NotFound(new { Error = $"Achievement with ID {id} not found" });
        }

        return Ok(achievement);
    }
}
