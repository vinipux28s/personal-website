using LogicCommandCenter.Api.Models;

namespace LogicCommandCenter.Api.Services;

public static class DevelopmentMetrics
{
    public static DevelopmentDashboard Merge(IEnumerable<DevelopmentProviderData> providers, DateTime now)
    {
        var all = providers.ToArray();
        var available = all.Where(p => p.LastSuccessAt.HasValue).ToArray();
        var current = available.Sum(p => p.CurrentCommits);
        var previous = available.Sum(p => p.PreviousCommits);
        var today = now.Date;
        var counts = available.SelectMany(p => p.Contributions)
            .Where(d => d.Date.Date >= today.AddDays(-364) && d.Date.Date <= today)
            .GroupBy(d => d.Date.Date).ToDictionary(g => g.Key, g => g.Sum(d => d.Count));
        var days = Enumerable.Range(0, 365).Select(i => new ContributionDay
        {
            Date = today.AddDays(i - 364),
            Count = counts.GetValueOrDefault(today.AddDays(i - 364))
        }).ToList();
        var longest = 0;
        var streak = 0;
        foreach (var day in days)
        {
            streak = day.Count > 0 ? streak + 1 : 0;
            longest = Math.Max(longest, streak);
        }
        // An unfinished UTC day does not break yesterday's streak.
        var cursor = counts.GetValueOrDefault(today) > 0 ? today : today.AddDays(-1);
        var activeStreak = 0;
        while (counts.GetValueOrDefault(cursor) > 0)
        {
            activeStreak++;
            cursor = cursor.AddDays(-1);
        }
        return new DevelopmentDashboard
        {
            CommitStats = new CommitStats { TotalCommits = current, Trend = Trend(current, previous) },
            CodingStreak = new CodingStreak { CurrentStreak = activeStreak, LongestStreak = longest, RecentContributions = days.TakeLast(30).ToList() },
            BuildStatuses = available.SelectMany(p => p.Builds).DistinctBy(b => (b.Provider, b.Repository, b.WorkflowName))
                .OrderByDescending(b => b.LastRun).ToList(),
            RecentActivities = available.SelectMany(p => p.Activities).DistinctBy(a => (a.Provider, a.Id))
                .OrderByDescending(a => a.Timestamp).Take(20).ToList(),
            Providers = all.Select(p => new DevelopmentProviderStatus(p.Provider,
                p.Failed ? (p.LastSuccessAt.HasValue ? "stale" : "unavailable") :
                !p.LastSuccessAt.HasValue ? "pending" :
                now - p.LastSuccessAt.Value > TimeSpan.FromMinutes(25) ? "stale" :
                p.Incomplete ? "incomplete" : "ready", p.LastSuccessAt)).ToList(),
            LastUpdated = available.Select(p => p.LastSuccessAt).DefaultIfEmpty().Max()
        };
    }

    public static string Trend(int current, int previous) => previous == 0
        ? current > 0 ? "+100%" : "0%"
        : $"{(current >= previous ? "+" : "")}{(current - previous) * 100d / previous:F0}%";
}
