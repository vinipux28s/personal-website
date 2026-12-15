import { recordExploration } from '../../../lib/exploration';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Layers } from 'lucide-react';
import { blogApi } from '../../../api/blog';
import { useInterfaceCopy } from '../../../i18n/interface-copy';
import { formatActivityExcerpt } from '../../../lib/activity-format';
import type { BlogPostListItem } from '../../../types/blog';

export function LatestBlogActivity(_props: { isLightTheme: boolean }) {
  const { t, intlLocale } = useInterfaceCopy();
  const [posts, setPosts] = useState<BlogPostListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    blogApi.listPosts()
      .then(items => {
        if (cancelled) return;
        setPosts(items.filter(post => post.status === 'Published')
          .sort((a, b) => (Date.parse(b.publishedAt ?? '') || 0) - (Date.parse(a.publishedAt ?? '') || 0))
          .slice(0, 3));
      })
      .catch(() => { if (!cancelled) setFailed(true); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return (
    <section
      aria-label={t('Latest activity')}
      data-empty-label={t('No published articles yet')}
      data-error-label={t('Recent posts are unavailable.')}
      data-intl-locale={intlLocale}
      className="about-activity-section"
      aria-busy={loading}
    >
      <h2 className={`mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider ${"pf-theme-4-1"}`}>
        <Layers className="h-3.5 w-3.5 text-[#0070f3]" aria-hidden="true" />
        {t('Latest activity')}
      </h2>
      {loading || failed || !posts.length ? (
        <p role="status" className={`flex items-center py-2 text-xs ${"pf-theme-4-2"}`}>
          {loading && <span aria-hidden="true" className="mr-2 inline-block h-2.5 w-2.5 rounded-full border border-current border-r-transparent motion-safe:animate-spin" />}
          {t(loading ? 'Loading…' : failed ? 'Recent posts are unavailable.' : 'No published articles yet')}
        </p>
      ) : (
        <ul className="about-activity-list">
          {posts.map(post => {
            const excerpt = formatActivityExcerpt(post.excerpt);
            return (
              <li key={post.id} className="about-activity-item">
                <Link
                  onClick={() => recordExploration('blog.latest')}
                  to={`/blog/${post.slug}`}
                  className={`group block rounded-lg px-2 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#83c3ff] ${"pf-theme-4-3"}`}
                >
                  <span className="flex items-center justify-between gap-2.5">
                    <span className={`min-w-0 flex-1 truncate text-[12.5px] font-medium leading-[1.3] ${"pf-theme-4-4"}`}>{post.title}</span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {post.publishedAt && (
                        <time dateTime={post.publishedAt} className={`whitespace-nowrap text-[11px] tabular-nums ${"pf-theme-4-5"}`}>
                          {new Date(post.publishedAt).toLocaleDateString(intlLocale, { month: 'short', day: 'numeric' })}
                        </time>
                      )}
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-emerald-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </span>
                  {excerpt && (
                    <span className={`mt-0.5 block truncate text-[11.5px] leading-[1.35] ${"pf-theme-4-2"}`}>
                      {excerpt}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
