using Microsoft.EntityFrameworkCore;

namespace LogicCommandCenter.Api.Data;

public class LogicCommandCenterContext : DbContext
{
    public LogicCommandCenterContext(DbContextOptions<LogicCommandCenterContext> options)
        : base(options)
    {
    }

    public DbSet<TodoTask> Tasks { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<TodoTask>()
            .HasIndex(t => t.NotionId)
            .IsUnique();
    }
}
