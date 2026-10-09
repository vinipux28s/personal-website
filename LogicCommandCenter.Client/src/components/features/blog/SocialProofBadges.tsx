import { useBlogCopy } from '../../../i18n/blog-copy';
import { ExternalLink, MessageCircle, Repeat2, ThumbsUp } from 'lucide-react';
import type { BlogSocialMetric } from '../../../types/blog';
import { useBlogTheme } from './BlogShell';

export function SocialProofBadges({ metrics }: { metrics: BlogSocialMetric[] }) {
  const theme = useBlogTheme();
  const { t, intlLocale } = useBlogCopy();
  if (!metrics.length) return null;

  return (
    <div className="blog-social-proof" title={t("Social engagement can take up to a day to update.")}>
        {metrics.map(metric => {
          const name = metric.platform === 'X' ? 'X (Twitter)' : metric.platform === 'DevTo' ? 'DEV.to' : 'LinkedIn';
          const label = t("View publication on {platform}", { platform: name });
          return (
            <div key={metric.platform} className={`blog-social-metric text-xs ${theme.muted}`}>
              {metric.externalUrl ? (
                <a href={metric.externalUrl} target="_blank" rel="noopener noreferrer" aria-label={label} className="inline-flex items-center gap-2 font-medium text-[#0070f3] hover:underline">
                  {name} <ExternalLink size={12} aria-hidden="true" />
                </a>
              ) : <span className={theme.muted}>{t("{platform} · publication link pending", { platform: name })}</span>}
              {metric.lastSyncedAt ? (
                <div className="flex flex-wrap items-center gap-3">
                  {metric.reactionCount != null && <span className="inline-flex items-center gap-1" aria-label={t(metric.platform === 'X' ? '{count} likes on {platform}' : '{count} reactions on {platform}', { count: metric.reactionCount, platform: name })}><ThumbsUp size={12} aria-hidden="true" /> {metric.reactionCount}</span>}
                  {metric.commentCount != null && <span className="inline-flex items-center gap-1" aria-label={t("{count} comments on {platform}", { count: metric.commentCount, platform: name })}><MessageCircle size={12} aria-hidden="true" /> {metric.commentCount}</span>}
                  {metric.repostCount != null && <span className="inline-flex items-center gap-1" aria-label={t("{count} reposts on {platform}", { count: metric.repostCount, platform: name })}><Repeat2 size={12} aria-hidden="true" /> {metric.repostCount}</span>}
                  <time dateTime={metric.lastSyncedAt} title={new Date(metric.lastSyncedAt).toLocaleString(intlLocale)} className={`text-[10px] ${theme.quiet}`}>{t("Updated {date}", { date: new Date(metric.lastSyncedAt).toLocaleDateString(intlLocale) })}</time>
                </div>
              ) : <p className={`text-[11px] ${theme.quiet}`}>{t("Engagement unavailable yet")}</p>}
            </div>
          );
        })}
    </div>
  );
}
