using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace LogicCommandCenter.Api.Authorization;

/// <summary>
/// Requires an authenticated user with the IsAdmin JWT claim set to True.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class AdminOnlyAttribute : Attribute, IAuthorizationFilter
{
    public void OnAuthorization(AuthorizationFilterContext context)
    {
        var user = context.HttpContext.User;
        if (user.Identity?.IsAuthenticated != true)
        {
            context.Result = new UnauthorizedResult();
            return;
        }

        var isAdmin = user.FindFirst("IsAdmin")?.Value == "True"
            || user.FindFirst(ClaimTypes.Role)?.Value == "Admin";

        if (!isAdmin)
        {
            context.Result = new ForbidResult();
        }
    }
}
