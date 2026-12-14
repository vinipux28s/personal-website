using Microsoft.EntityFrameworkCore;
using LogicCommandCenter.Api.Models;
using LogicCommandCenter.Api.Models.Blog;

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
    public DbSet<BlogPost> BlogPosts { get; set; }
    public DbSet<BlogComment> BlogComments { get; set; }
    public DbSet<BlogReaction> BlogReactions { get; set; }
    public DbSet<BlogSocialMetric> BlogSocialMetrics { get; set; }
    public DbSet<AssistantKnowledgeState> AssistantKnowledgeStates { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<AssistantKnowledgeState>(entity =>
        {
            entity.HasKey(s => new { s.Namespace, s.SourceId });
            entity.Property(s => s.Namespace).HasMaxLength(255);
            entity.Property(s => s.SourceId).HasMaxLength(512);
            entity.Property(s => s.RecordIds).HasColumnType("text[]");
        });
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

        ConfigureBlogModels(modelBuilder);
    }

    private static void ConfigureBlogModels(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<BlogPost>(entity =>
        {
            entity.HasIndex(p => p.Slug).IsUnique();
            entity.HasIndex(p => p.Status);
            entity.HasIndex(p => p.PublishedAt);
            entity.Property(p => p.Tags).HasColumnType("text[]");
            entity.Property(p => p.ImageUrls).HasColumnType("text[]");
            entity.Property(p => p.ViewCount).HasDefaultValue(0);
            entity.HasOne(p => p.Author)
                .WithMany()
                .HasForeignKey(p => p.AuthorId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<BlogComment>(entity =>
        {
            entity.HasIndex(c => c.PostId);
            entity.HasOne(c => c.Post)
                .WithMany(p => p.Comments)
                .HasForeignKey(c => c.PostId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(c => c.User)
                .WithMany()
                .HasForeignKey(c => c.UserId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(c => c.Parent)
                .WithMany(c => c.Replies)
                .HasForeignKey(c => c.ParentId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<BlogReaction>(entity =>
        {
            entity.HasIndex(r => new { r.PostId, r.UserId, r.Kind })
                .IsUnique()
                .HasFilter("\"PostId\" IS NOT NULL");
            entity.HasIndex(r => new { r.CommentId, r.UserId, r.Kind })
                .IsUnique()
                .HasFilter("\"CommentId\" IS NOT NULL");
            entity.HasOne(r => r.User)
                .WithMany()
                .HasForeignKey(r => r.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(r => r.Post)
                .WithMany(p => p.Reactions)
                .HasForeignKey(r => r.PostId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(r => r.Comment)
                .WithMany(c => c.Reactions)
                .HasForeignKey(r => r.CommentId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.ToTable(t => t.HasCheckConstraint(
                "CK_BlogReactions_Target",
                "(\"PostId\" IS NOT NULL AND \"CommentId\" IS NULL) OR (\"PostId\" IS NULL AND \"CommentId\" IS NOT NULL)"));
        });

        modelBuilder.Entity<BlogSocialMetric>(entity =>
        {
            entity.HasIndex(m => new { m.PostId, m.Platform }).IsUnique();
            entity.HasOne(m => m.Post)
                .WithMany(p => p.SocialMetrics)
                .HasForeignKey(m => m.PostId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
