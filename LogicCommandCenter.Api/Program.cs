using LogicCommandCenter.Api.Services;
using LogicCommandCenter.Api.Hubs;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container
builder.Services.AddControllers();
builder.Services.AddOpenApi();

// Configure CORS for React client
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactClient", policy =>
    {
        policy.WithOrigins(
                "http://localhost:5173",  // Vite dev server
                "http://localhost:3000",  // Alternative dev port
                "https://localhost:5173"
            )
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();  // Required for SignalR
    });
});

// Register SignalR
builder.Services.AddSignalR(options =>
{
    options.EnableDetailedErrors = builder.Environment.IsDevelopment();
    options.KeepAliveInterval = TimeSpan.FromSeconds(15);
    options.ClientTimeoutInterval = TimeSpan.FromSeconds(30);
});

// Register HTTP clients for external APIs
builder.Services.AddHttpClient<IGymService, GymService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(30);
});

builder.Services.AddHttpClient<IGtdService, GtdService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(30);
});

// Register services
builder.Services.AddScoped<IGymService, GymService>();
builder.Services.AddScoped<IGtdService, GtdService>();

var app = builder.Build();

// Configure the HTTP request pipeline
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseDeveloperExceptionPage();
}

// Enable CORS - must be before UseRouting
app.UseCors("AllowReactClient");

app.UseHttpsRedirection();

// Map controllers
app.MapControllers();

// Map SignalR hub
app.MapHub<LogicHub>("/hubs/logic");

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
        Achievements = "/api/achievements",
        SignalR = "/hubs/logic"
    }
}));

app.Run();
