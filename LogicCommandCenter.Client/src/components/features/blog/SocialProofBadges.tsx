import { ExternalLink } from 'lucide-react';
import type { BlogSocialMetric, SocialPlatform } from '../../../types/blog';
import { useBlogTheme } from './BlogShell';

const LABELS: Record<SocialPlatform, { reactions: string; comments: string; reposts: string; brand: string }> = {
  LinkedIn: {
    reactions: 'Reactions on LinkedIn',
    comments: 'Comments on LinkedIn',
    reposts: 'Reposts on LinkedIn',
    brand: 'border-[#0A66C2]/40 text-[#0A66C2] hover:bg-[#0A66C2]/10',
  },
  X: {
    reactions: 'Likes on X',
    comments: 'Replies on X',
    reposts: 'Reposts on X',
    brand: 'border-white/30 text-inherit hover:bg-white/10',
  },
  DevTo: {
    reactions: 'Reactions on DEV',
    comments: 'Comments on DEV',
    reposts: 'Bookmarks on DEV',
    brand: 'border-[#3B49DF]/40 text-[#3B49DF] hover:bg-[#3B49DF]/10',
  },
};

function Badge({
  href,
  label,
  count,
  brand,
}: {
  href?: string | null;
  label: string;
  count: number;
  brand: string;
}) {
  if (!count && !href) return null;
  const className = `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${brand}`;
  const content = (
    <>
      <span className="tabular-nums font-semibold">{count}</span>
      <span>{label}</span>
      {href && <ExternalLink className="h-3 w-3 opacity-70" />}
    </>
  );

  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {content}
      </a>
    );
  }

  return <span className={className}>{content}</span>;
}

export function SocialProofBadges({ metrics }: { metrics: BlogSocialMetric[] }) {
  const theme = useBlogTheme();
  if (!metrics.length) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {metrics.map((m) => {
        const labels = LABELS[m.platform];
        return (
          <div key={m.platform} className="flex flex-wrap gap-2">
            <Badge href={m.externalUrl} label={labels.reactions} count={m.reactionCount} brand={labels.brand} />
            <Badge href={m.externalUrl} label={labels.comments} count={m.commentCount} brand={labels.brand} />
            <Badge href={m.externalUrl} label={labels.reposts} count={m.repostCount} brand={labels.brand} />
          </div>
        );
      })}
      <p className={`basis-full text-[10px] ${theme.quiet}`}>
        External counters sync in the background from Buffer analytics.
      </p>
    </div>
  );
}
