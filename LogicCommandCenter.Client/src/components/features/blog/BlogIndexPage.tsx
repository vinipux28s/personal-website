import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, MessageCircle, PenSquare, Search, X } from 'lucide-react';
import { blogApi } from '../../../api/blog';
import { useAuth } from '../../../context/AuthContext';
import type { BlogPostListItem } from '../../../types/blog';
import { BlogShell, useBlogTheme } from './BlogShell';
import { SocialProofBadges } from './SocialProofBadges';

function PostCard({
  post,
  featured = false,
}: {
  post: BlogPostListItem;
  featured?: boolean;
}) {
  const primaryImageUrl = post.imageUrls[0];

  return (
    <article className={`blog-post-entry ${featured ? 'blog-post-featured' : ''}`}>
      <Link to={`/blog/${post.slug}`} className={`blog-post-link ${primaryImageUrl ? 'blog-post-with-image' : ''}`}>
        <div className="blog-post-copy">
          <div className="blog-eyebrow blog-post-date">
            {featured && <span className="text-[#0070f3]">Latest article</span>}
            {post.status === 'Draft' && <span className="text-amber-500">Draft</span>}
            {post.publishedAt && (
              <time dateTime={post.publishedAt}>
                {new Date(post.publishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
              </time>
            )}
            <span>{post.readingTimeMinutes} min read</span>
          </div>
          <h2>{post.title}</h2>
          <p className="blog-post-excerpt">{post.excerpt}</p>
          <div className="blog-post-details">
            {post.tags.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}
            <span className="inline-flex items-center gap-1">
              <MessageCircle size={12} aria-hidden="true" /> {post.commentCount} comments
            </span>
          </div>
          <span className="blog-read-link">Read article <ArrowUpRight size={15} aria-hidden="true" /></span>
        </div>
        {primaryImageUrl && <img src={primaryImageUrl} alt="" loading={featured ? 'eager' : 'lazy'} className="blog-post-image" />}
      </Link>
      {post.socialMetrics.length > 0 && (
        <div className="mt-5">
          <SocialProofBadges metrics={post.socialMetrics} />
        </div>
      )}
    </article>
  );
}

function CardSkeleton({ isLight }: { isLight: boolean }) {
  const tone = isLight ? 'bg-slate-200' : 'bg-white/5';
  return (
    <div className={`overflow-hidden rounded-2xl border ${isLight ? 'border-slate-200/80' : 'border-white/10'}`}>
      <div className={`aspect-[16/9] animate-pulse ${tone}`} />
      <div className="space-y-3 p-5">
        <div className={`h-4 w-1/3 animate-pulse rounded ${tone}`} />
        <div className={`h-6 w-4/5 animate-pulse rounded ${tone}`} />
        <div className={`h-4 w-2/3 animate-pulse rounded ${tone}`} />
      </div>
    </div>
  );
}

export function BlogIndexPage() {
  const theme = useBlogTheme();
  const { user, token, openAuthModal } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState<BlogPostListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const search = searchParams.get('q') ?? '';
  const tag = searchParams.get('tag') ?? '';

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    // Debounce so typing in the search box doesn't fire a request per keystroke.
    const timer = window.setTimeout(() => {
      blogApi
        .listPosts({
          search: search || undefined,
          tag: tag || undefined,
          includeDrafts: Boolean(user?.isAdmin),
          token,
        })
        .then((data) => {
          if (!cancelled) {
            setPosts(data);
            setError(null);
          }
        })
        .catch((err) => {
          if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load posts');
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, search ? 300 : 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [search, tag, user?.isAdmin, token]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((p) => p.tags.forEach((t) => set.add(t)));
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [posts]);

  const hasFilters = Boolean(search || tag);
  // Feature the newest post only on the default view, where order is meaningful.
  const featureFirst = !hasFilters && posts.length > 1;

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  return (
    <BlogShell title="Engineering Blog">
      <div className="blog-index-header">
        <div>
          <p className="blog-eyebrow mb-4 text-[#0070f3]">Engineering notes</p>
          <h1>Writing</h1>
          <p className={`mt-2 max-w-2xl text-base leading-relaxed ${theme.muted}`}>
            Practical notes on .NET, React, operations, and the bits I keep relearning.
          </p>
        </div>

        <label
          className={`relative flex items-center rounded-xl border transition-colors focus-within:border-[#0070f3]/50 ${theme.border} ${
            theme.isLight ? 'bg-white/70' : 'bg-white/5'
          }`}
        >
          <Search className={`ml-3 h-4 w-4 shrink-0 ${theme.quiet}`} />
          <input
            aria-label="Search articles"
            value={search}
            onChange={(e) => setParam('q', e.target.value)}
            placeholder="Search articles…"
            className="w-full bg-transparent px-3 py-2.5 text-sm outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setParam('q', '')}
              aria-label="Clear search"
              className={`mr-2 flex h-6 w-6 items-center justify-center rounded-md transition-colors ${
                theme.isLight ? 'text-slate-500 hover:bg-slate-100' : 'text-gray-500 hover:bg-white/10 hover:text-white'
              }`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>

        {allTags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setParam('tag', '')}
              aria-pressed={!tag}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                !tag ? 'border-[#0070f3]/50 bg-[#0070f3]/15 text-[#0070f3]' : `${theme.chip} hover:border-[#0070f3]/30`
              }`}
            >
              All
            </button>
            {allTags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setParam('tag', t)}
                aria-pressed={tag === t}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  tag === t ? 'border-[#0070f3]/50 bg-[#0070f3]/15 text-[#0070f3]' : `${theme.chip} hover:border-[#0070f3]/30`
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && <p className="text-red-400">{error}</p>}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          <CardSkeleton isLight={theme.isLight} />
          <CardSkeleton isLight={theme.isLight} />
        </div>
      ) : !error && posts.length === 0 ? (
        <div className={`rounded-xl border p-6 ${theme.card}`}>
          <p className={`font-medium ${theme.heading}`}>
            {hasFilters ? 'No articles match your filters' : 'No published articles yet'}
          </p>
          <p className={`mt-1 text-sm ${theme.muted}`}>
            {hasFilters ? 'Try a different search term or clear the current filters.' : 'Drafts stay private until they are published from the editor.'}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={() => setSearchParams(new URLSearchParams())}
              className={`mt-4 rounded-full border px-4 py-1.5 text-xs font-medium ${theme.ghost}`}
            >
              Clear filters
            </button>
          ) : (
            user?.isAdmin ? (
              <Link to="/blog/admin" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0070f3]">
                <PenSquare className="h-4 w-4" />
                Write the first post
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className={`mt-4 rounded-full border px-4 py-1.5 text-xs font-medium ${theme.ghost}`}
              >
                Sign in to manage posts
              </button>
            )
          )}
        </div>
      ) : (
        <div className="blog-post-list">
          {posts.map((post, index) => (
            <PostCard key={post.id} post={post} featured={featureFirst && index === 0} />
          ))}
        </div>
      )}
    </BlogShell>
  );
}
