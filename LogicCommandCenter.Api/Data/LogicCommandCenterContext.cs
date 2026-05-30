using Microsoft.EntityFrameworkCore;
using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Data;

public class LogicCommandCenterContext : DbContext
{
    public LogicCommandCenterContext(DbContextOptions<LogicCommandCenterContext> options)
        : base(options)
    {
    }

    public DbSet<TodoTask> Tasks { get; set; }
    public DbSet<Comment> Comments { get; set; }
    public DbSet<Reaction> Reactions { get; set; }
    public DbSet<IssueTimelineEvent> IssueTimelineEvents { get; set; }
    public DbSet<User> Users { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<TodoTask>()
            .HasIndex(t => t.NotionId)
            .IsUnique();

        // Configure Comment-Reaction relationship
        modelBuilder.Entity<Reaction>()
            .HasOne(r => r.Comment)
            .WithMany(c => c.Reactions)
            .HasForeignKey(r => r.CommentId)
            .OnDelete(DeleteBehavior.Cascade);

        // Configure Comment self-referencing relationship for replies
        modelBuilder.Entity<Comment>()
            .HasOne(c => c.Parent)
            .WithMany(c => c.Replies)
            .HasForeignKey(c => c.ParentId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<IssueTimelineEvent>()
            .HasOne(e => e.Issue)
            .WithMany(c => c.TimelineEvents)
            .HasForeignKey(e => e.IssueId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
