using LogicCommandCenter.Api.Services;
using LogicCommandCenter.Api.Services.Blog;
using LogicCommandCenter.Api.Hubs;
using LogicCommandCenter.Api.BackgroundServices;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Models.Blog;
using LogicCommandCenter.Api.Middleware;

using LogicCommandCenter.Api.Data;
using Microsoft.EntityFrameworkCore;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.OAuth;
using Microsoft.AspNetCore.HttpOverrides;
using Scalar.AspNetCore;

// Root .env uses Assistant__Pinecone__* etc.; ASP.NET maps __ → : into appsettings
LoadRootEnvFiles();

var builder = WebApplication.CreateBuilder(args);

if (args.Contains("--validate-assistant-knowledge"))
{
    var sources = AssistantSourceCatalog.ReadSources(Path.Combine(builder.Environment.ContentRootPath, "Knowledge"));
    Console.WriteLine($"Validated {sources.Count} assistant knowledge files.");
    return;
}

// Add services to the container
builder.Services.AddMemoryCache();
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter());
    });
builder.Services.AddOpenApi();
builder.Services.Configure<AssistantOptions>(builder.Configuration.GetSection(AssistantOptions.SectionName));
builder.Services.PostConfigure<AssistantOptions>(options =>
    AssistantKnowledgeNamespace.Configure(options, builder.Configuration, builder.Environment));
builder.Services.Configure<BlogOptions>(builder.Configuration.GetSection(BlogOptions.SectionName));

// Caddy terminates TLS on the private Docker network. Local direct HTTP stays unchanged.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    if (!builder.Configuration.GetValue<bool>("ReverseProxy:Enabled")) return;
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor |
        ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedHost;
    options.ForwardLimit = 1;
    foreach (var cidr in new[] { "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16" })
        options.KnownIPNetworks.Add(System.Net.IPNetwork.Parse(cidr));
    foreach (var host in builder.Configuration.GetSection("ReverseProxy:AllowedHosts").Get<string[]>() ?? [])
        options.AllowedHosts.Add(host);
});

// Database Context
builder.Services.AddDbContext<LogicCommandCenterContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// Authentication
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddCookie("Cookies")
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? "LogicCommandCenter",
        ValidAudience = builder.Configuration["Jwt:Audience"] ?? "LogicCommandCenterClient",
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"] ?? "super_secret_key_that_should_be_in_env_vars_and_long_enough"))
    };
    
    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            var accessToken = context.Request.Query["access_token"];
            var path = context.HttpContext.Request.Path;
            if (!string.IsNullOrEmpty(accessToken) && 
                (path.StartsWithSegments("/hubs") || path.StartsWithSegments("/api/hub")))
            {
                context.Token = accessToken;
            }
            return Task.CompletedTask;
        }
    };
})
.AddGoogle(options =>
{
    options.ClientId = builder.Configuration["Authentication:Google:ClientId"] ?? "mock-google-id";
    options.ClientSecret = builder.Configuration["Authentication:Google:ClientSecret"] ?? "mock-google-secret";
    options.SignInScheme = "Cookies";
    options.ClaimActions.MapJsonKey("picture", "picture");
})
.AddGitHub(options =>
{
    options.ClientId = builder.Configuration["Authentication:GitHub:ClientId"] 
        ?? throw new InvalidOperationException("GitHub ClientId is missing");
        
    options.ClientSecret = builder.Configuration["Authentication:GitHub:ClientSecret"] 
        ?? throw new InvalidOperationException("GitHub ClientSecret is missing");

    options.CallbackPath = new PathString("/api/signin-github");
    options.SignInScheme = "Cookies";
    options.Scope.Add("user:email");
    options.ClaimActions.MapJsonKey("urn:github:avatar_url", "avatar_url");
});

builder.Services.AddAuthorization();

// Configure Rate Limiting for manual sync endpoint
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    
    // Fixed window rate limit: 1 request per 60 seconds per IP
    options.AddPolicy("SyncTriggerPolicy", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 1,
                Window = TimeSpan.FromSeconds(60),
                QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                QueueLimit = 0 // Don't queue, reject immediately
            }));

    // Chat endpoint: enough for normal visitor use, strict enough to protect Groq/vector quotas
    options.AddPolicy("AssistantChatPolicy", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1),
                QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                QueueLimit = 0
            }));
    
    // Global fallback for other endpoints
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 100,
                Window = TimeSpan.FromMinutes(1)
            }));
    
    options.OnRejected = async (context, token) =>
    {
        context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        await context.HttpContext.Response.WriteAsJsonAsync(new
        {
            error = "Too many requests",
            message = "Please wait before refreshing again",
            retryAfter = 60
        }, token);
    };
});

// Configure CORS for React client (Reads from Environment Variables)
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactClient", policy =>
    {
        // Dynamically pull allowed origins from appsettings/env vars
        var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() 
            ?? new[] { "http://localhost:5173", "http://localhost:3000", "https://localhost:5173" };

        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();  // Required for SignalR
    });
});

// Register SignalR with camelCase JSON serialization for JavaScript clients
builder.Services.AddSignalR(options =>
{
    options.EnableDetailedErrors = builder.Environment.IsDevelopment();
    options.KeepAliveInterval = TimeSpan.FromSeconds(15);
    options.ClientTimeoutInterval = TimeSpan.FromSeconds(30);
}).AddJsonProtocol(options =>
{
    options.PayloadSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
});

// Register HTTP clients for external APIs
builder.Services.AddHttpClient<IGymService, GymService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(30);
});

builder.Services.AddHttpClient<INotionService, NotionService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(30);
});

builder.Services.AddHttpClient<IGitHubService, GitHubService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(30);
});

var retrievalCircuit = new Limiter.Core.CircuitBreaker(new Limiter.Core.CircuitOptions
{
    WindowSize = 16, MinimumCalls = 8, ErrorPercent = 50, SlowPercent = 75,
    SlowThreshold = TimeSpan.FromSeconds(3), OpenDuration = TimeSpan.FromSeconds(10), ProbeCount = 1
});
builder.Services.AddHttpClient<IAssistantVectorSearchService, AssistantVectorSearchService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(15);
}).AddHttpMessageHandler(() => new AssistantCircuitHandler(retrievalCircuit, TimeSpan.FromSeconds(8)));
builder.Services.AddHttpClient<IAssistantKnowledgeIndex, AssistantKnowledgeIndex>(client => client.Timeout = TimeSpan.FromSeconds(30));
builder.Services.AddScoped<AssistantSourceCatalog>();
builder.Services.AddScoped<AssistantKnowledgeSync>();

var groqCircuit = new Limiter.Core.CircuitBreaker(new Limiter.Core.CircuitOptions
{
    WindowSize = 20, MinimumCalls = 10, ErrorPercent = 50, SlowPercent = 70,
    SlowThreshold = TimeSpan.FromSeconds(6), OpenDuration = TimeSpan.FromSeconds(15), ProbeCount = 1
});
builder.Services.AddHttpClient<IChatCompletionService, GroqChatCompletionService>(client =>
{
    client.Timeout = Timeout.InfiniteTimeSpan;
}).AddHttpMessageHandler(() => new AssistantCircuitHandler(groqCircuit, TimeSpan.FromSeconds(12)));

builder.Services.AddHttpClient<ISocialRepurposeService, GroqSocialRepurposeService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(60);
}).AddResiliencePolicies();

builder.Services.AddHttpClient<IBufferPublishService, BufferPublishService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(45);
}).AddResiliencePolicies();

builder.Services.AddHttpClient<IDevToPublishService, DevToPublishService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(45);
}).AddResiliencePolicies();

// Register generic HttpClient for IP geolocation
builder.Services.AddHttpClient();

// Register services
builder.Services.AddScoped<IGymService, GymService>();
builder.Services.AddScoped<IGtdService, GtdService>();
builder.Services.AddScoped<INotionService, NotionService>();
builder.Services.AddScoped<INotionSyncService, NotionSyncService>();
builder.Services.AddScoped<IGitHubService, GitHubService>();
builder.Services.AddScoped<IAssistantGuardrailService, AssistantGuardrailService>();
builder.Services.AddScoped<IAssistantChatService, AssistantChatService>();
builder.Services.AddSingleton<IDatabaseMigrationRecoveryService, DatabaseMigrationRecoveryService>();
builder.Services.AddScoped<IBlogPostService, BlogPostService>();
builder.Services.AddScoped<IBlogEngagementService, BlogEngagementService>();
builder.Services.AddScoped<IBlogPublishOrchestrator, BlogPublishOrchestrator>();

// Register Real-time Sync Engine (singletons for cross-request state)
builder.Services.AddSingleton<IEventChannel, EventChannel>();
builder.Services.AddSingleton<IDashboardCache, DashboardCache>();
builder.Services.AddSingleton<ISyncTriggerService, SyncTriggerService>();

// Register Background Services
builder.Services.AddHostedService<HevyBackgroundService>();
builder.Services.AddHttpClient<DevelopmentProviderClient>(client => client.Timeout = TimeSpan.FromSeconds(30));
builder.Services.AddHostedService<GitHubBackgroundService>();
builder.Services.AddHostedService<NotionSyncStartupService>();
builder.Services.AddHostedService<BlogSocialMetricsBackgroundService>();
builder.Services.AddHostedService<AssistantKnowledgeBackgroundService>();

var app = builder.Build();
app.UseForwardedHeaders();

using (var scope = app.Services.CreateScope())
{
    var migrationRecoveryService = scope.ServiceProvider.GetRequiredService<IDatabaseMigrationRecoveryService>();
    await migrationRecoveryService.EnsureDatabaseReadyAsync();
}

if (args.Contains("--assistant-sync-once"))
{
    using var scope = app.Services.CreateScope();
    await scope.ServiceProvider.GetRequiredService<AssistantKnowledgeSync>().ReconcileAsync(CancellationToken.None);
    var options = scope.ServiceProvider.GetRequiredService<Microsoft.Extensions.Options.IOptions<AssistantOptions>>().Value;
    var catalog = await scope.ServiceProvider.GetRequiredService<AssistantSourceCatalog>().ReadAsync(CancellationToken.None);
    var ns = options.Knowledge.ManagedNamespace(options.Pinecone.Namespace);
    var db = scope.ServiceProvider.GetRequiredService<LogicCommandCenterContext>();
    var states = await db.AssistantKnowledgeStates.AsNoTracking().Where(s => s.Namespace == ns).ToListAsync();
    if (catalog.Values.Any(source => !states.Any(s => s.SourceId == source.SourceId && s.SyncedHash == source.ContentHash)) ||
        states.Any(s => s.LastError is not null || (!catalog.ContainsKey(s.SourceId) && s.RecordIds.Length > 0)))
        throw new InvalidOperationException("Assistant backfill is pending or failed; keep the legacy index active and retry.");
    Console.WriteLine($"Assistant backfill completed for {catalog.Count} sources in {ns}. Verify retrieval before cutover.");
    return;
}

// Configure the HTTP request pipeline
app.UseMiddleware<GlobalExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    // Interactive API reference over the OpenAPI document at /scalar/v1
    app.MapScalarApiReference();
}

// Enable CORS - must be before UseRouting
app.UseCors("AllowReactClient");

app.UseAuthentication();
app.UseAuthorization();

// Enable Rate Limiting
app.UseRateLimiter();

app.UseHttpsRedirection();

app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = context =>
    {
        if (context.Context.Request.Path.StartsWithSegments("/blog-images"))
            context.Context.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
    }
});

// Map controllers
app.MapControllers();

// Map SignalR hub
app.MapHub<GuestbookHub>("/hubs/guestbook");
app.MapHub<SystemHealthHub>("/hubs/systemhealth");

// Health check endpoint at root
app.MapGet("/", () => Results.Ok(new
{
    Service = "Logic Command Center API",
    Status = "Running",
    Version = "1.0.0",
    Timestamp = DateTime.UtcNow,
    Endpoints = new
    {
        SystemStatus = "/api/systemstatus",
        Comments = "/api/comments",
        Notifications = "/api/notifications/stream",
        NotificationsSnapshot = "/api/notifications/snapshot",
        AssistantChat = "/api/assistant/chat/stream",
        BlogPosts = "/api/blog/posts",
        BlogEngagement = "/api/blog/reactions",
        OpenApi = "/openapi/v1.json",
        ApiReference = "/scalar/v1",
        GuestbookHub = "/hubs/guestbook",
        SystemHealthHub = "/hubs/systemhealth"
    }
}));

app.Run();

// ponytail: no DotNetEnv package — walk up for monorepo .env; process/docker env wins
void LoadRootEnvFiles()
{
    for (var dir = new DirectoryInfo(Directory.GetCurrentDirectory()); dir != null; dir = dir.Parent)
    {
        var envPath = Path.Combine(dir.FullName, ".env");
        if (!File.Exists(envPath))
            continue;

        var values = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        ReadEnvFile(envPath, values);

        var environmentName = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT");
        if (!string.IsNullOrWhiteSpace(environmentName))
        {
            var envSpecific = Path.Combine(dir.FullName, $".env.{environmentName}");
            if (File.Exists(envSpecific))
                ReadEnvFile(envSpecific, values);
        }

        foreach (var (key, value) in values)
        {
            if (Environment.GetEnvironmentVariable(key) is null)
                Environment.SetEnvironmentVariable(key, value);
        }

        return;
    }
}

static void ReadEnvFile(string path, Dictionary<string, string> values)
{
    foreach (var raw in File.ReadLines(path))
    {
        var line = raw.Trim();
        if (line.Length == 0 || line.StartsWith('#'))
            continue;

        var eq = line.IndexOf('=');
        if (eq <= 0)
            continue;

        var key = line[..eq].Trim();
        if (key.Length == 0)
            continue;

        var value = line[(eq + 1)..].Trim();
        if (value.Length >= 2 &&
            ((value[0] == '"' && value[^1] == '"') || (value[0] == '\'' && value[^1] == '\'')))
        {
            value = value[1..^1];
        }

        values[key] = value;
    }
}
