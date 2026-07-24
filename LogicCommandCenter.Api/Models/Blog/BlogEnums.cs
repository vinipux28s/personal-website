namespace LogicCommandCenter.Api.Models.Blog;

/// <summary>Lifecycle state for a blog post.</summary>
public enum BlogPostStatus
{
    Draft = 0,
    Published = 1
}

/// <summary>External social platforms used for repurposing and metrics.</summary>
public enum SocialPlatform
{
    LinkedIn = 0,
    X = 1,
    DevTo = 2
}

/// <summary>Native reaction kinds on posts and comments.</summary>
public enum BlogReactionKind
{
    Like = 0,
    Fire = 1,
    Insightful = 2
}
