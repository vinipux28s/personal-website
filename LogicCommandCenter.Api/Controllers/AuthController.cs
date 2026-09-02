using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using LogicCommandCenter.Api.Data;
using LogicCommandCenter.Api.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using AspNet.Security.OAuth.GitHub;

namespace LogicCommandCenter.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly LogicCommandCenterContext _context;
    private readonly IConfiguration _configuration;

    public AuthController(LogicCommandCenterContext context, IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }

    [HttpGet("login/{provider}")]
    public IActionResult Login(string provider, [FromQuery] string? returnUrl = null)
    {
        var redirectUrl = Url.Action("Callback", "Auth", new { provider });
        var properties = new AuthenticationProperties { RedirectUri = redirectUrl };
        if (!string.IsNullOrWhiteSpace(returnUrl) && returnUrl.StartsWith('/') && !returnUrl.StartsWith("//"))
        {
            properties.Items["returnUrl"] = returnUrl;
        }
        
        return provider.ToLower() switch
        {
            "github" => Challenge(properties, GitHubAuthenticationDefaults.AuthenticationScheme),
            "google" => Challenge(properties, GoogleDefaults.AuthenticationScheme),
            _ => BadRequest("Invalid provider")
        };
    }

    [HttpGet("callback/{provider}")]
    public async Task<IActionResult> Callback(string provider)
    {
        var result = await HttpContext.AuthenticateAsync("Cookies");
        if (!result.Succeeded) return BadRequest("Authentication failed");

        var claims = result.Principal.Identities.FirstOrDefault()?.Claims;
        var email = claims?.FirstOrDefault(c => c.Type == ClaimTypes.Email)?.Value;
        var name = claims?.FirstOrDefault(c => c.Type == ClaimTypes.Name)?.Value;
        var providerId = claims?.FirstOrDefault(c => c.Type == ClaimTypes.NameIdentifier)?.Value;
        
        // Try to get avatar from different claims depending on provider
        string? avatarUrl = null;
        if (provider.ToLower() == "github")
        {
             avatarUrl = claims?.FirstOrDefault(c => c.Type == "urn:github:avatar_url")?.Value;
        }
        else if (provider.ToLower() == "google")
        {
             avatarUrl = claims?.FirstOrDefault(c => c.Type == "picture")?.Value;
        }

        if (string.IsNullOrEmpty(email) || string.IsNullOrEmpty(providerId))
            return BadRequest("Missing required claims");

        // Find or create user
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
        if (user == null)
        {
            user = new User
            {
                Id = Guid.NewGuid(),
                Email = email,
                Name = name ?? email.Split('@')[0],
                Provider = provider,
                ProviderId = providerId,
                AvatarUrl = avatarUrl ?? "",
                CreatedAt = DateTime.UtcNow,
                LastLogin = DateTime.UtcNow,
                IsAdmin = email == _configuration["AdminEmail"] // Simple admin check
            };
            _context.Users.Add(user);
        }
        else
        {
            // Update existing user
            user.LastLogin = DateTime.UtcNow;
            user.Name = name ?? user.Name;
            if (!string.IsNullOrEmpty(avatarUrl))
            {
                user.AvatarUrl = avatarUrl;
            }
            user.Provider = provider;
            user.ProviderId = providerId;
        }
        
        await _context.SaveChangesAsync();

        // Generate JWT
        var token = GenerateJwtToken(user);

        // Redirect to frontend with token
        var frontendUrl = _configuration["FrontendUrl"] ?? "http://localhost:5173";
        var returnUrl = result.Properties?.Items.TryGetValue("returnUrl", out var storedReturnUrl) == true
            ? storedReturnUrl
            : "/auth/callback";
        if (string.IsNullOrWhiteSpace(returnUrl) || !returnUrl.StartsWith('/') || returnUrl.StartsWith("//"))
        {
            returnUrl = "/auth/callback";
        }

        var separator = returnUrl.Contains('?') ? "&" : "?";
        return Redirect($"{frontendUrl}{returnUrl}{separator}token={token}");
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
        if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out var userId))
            return Unauthorized();

        var user = await _context.Users.FindAsync(userId);
        if (user == null) return NotFound();

        // Self-heal avatar URL for GitHub users if missing
        if (string.IsNullOrEmpty(user.AvatarUrl) && 
            user.Provider?.ToLower() == "github" && 
            !string.IsNullOrEmpty(user.ProviderId))
        {
            user.AvatarUrl = $"https://avatars.githubusercontent.com/u/{user.ProviderId}?v=4";
            await _context.SaveChangesAsync();
        }

        return Ok(user);
    }

    private string GenerateJwtToken(User user)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Jwt:Key"] ?? "super_secret_key_that_should_be_in_env_vars_and_long_enough"));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Name, user.Name),
            new Claim("AvatarUrl", user.AvatarUrl ?? ""),
            new Claim("IsAdmin", user.IsAdmin.ToString())
        };

        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"] ?? "LogicCommandCenter",
            audience: _configuration["Jwt:Audience"] ?? "LogicCommandCenterClient",
            claims: claims,
            expires: DateTime.UtcNow.AddDays(7),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
