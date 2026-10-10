import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Layers } from 'lucide-react';
import { blogApi } from '../../../api/blog';
import { useBlogCopy } from '../../../i18n/blog-copy';
import type { BlogPostListItem } from '../../../types/blog';

export function LatestBlogActivity({ isLightTheme }: { isLightTheme: boolean }) {
  const { t, intlLocale } = useBlogCopy();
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
    <section aria-label={t('Latest activity')} className="mb-5 border-t border-emerald-400/15 pt-3" aria-busy={loading}>
      <h2 className={`mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider ${isLightTheme ? 'text-slate-500' : 'text-gray-400'}`}>
        <Layers className="h-3 w-3 text-emerald-400" aria-hidden="true" />
        {t('Latest activity')}
      </h2>
      {loading || failed || !posts.length ? (
        <p role="status" className={`py-2 text-[11px] ${isLightTheme ? 'text-slate-500' : 'text-gray-400'}`}>
          {t(loading ? 'Loading…' : failed ? 'Recent posts are unavailable.' : 'No published articles yet')}
        </p>
      ) : (
        <ul className="space-y-1">
          {posts.map(post => (
            <li key={post.id}>
              <Link to={`/blog/${post.slug}`} className={`group flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-400 ${isLightTheme ? 'hover:bg-white/60' : 'hover:bg-white/5'}`}>
                <span className="min-w-0 flex-1">
                  <span className={`block line-clamp-2 text-[12px] font-medium leading-snug ${isLightTheme ? 'text-slate-800' : 'text-gray-100'}`}>{post.title}</span>
                  {post.publishedAt && <time dateTime={post.publishedAt} className={`mt-0.5 block text-[10px] ${isLightTheme ? 'text-slate-500' : 'text-gray-500'}`}>
                    {new Date(post.publishedAt).toLocaleDateString(intlLocale, { month: 'short', day: 'numeric' })}
                  </time>}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-emerald-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
