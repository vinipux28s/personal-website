import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Clock, MessageCircle, Search, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { blogApi } from '../../../api/blog';
import { useAuth } from '../../../context/AuthContext';
import type { BlogPostListItem } from '../../../types/blog';
import { BlogShell, useBlogTheme } from './BlogShell';
import { SocialProofBadges } from './SocialProofBadges';

export function BlogIndexPage() {
  const theme = useBlogTheme();
  const { user, token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState<BlogPostListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const search = searchParams.get('q') ?? '';
  const tag = searchParams.get('tag') ?? '';

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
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
    return () => {
      cancelled = true;
    };
  }, [search, tag, user?.isAdmin, token]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((p) => p.tags.forEach((t) => set.add(t)));
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [posts]);

  return (
    <BlogShell title="Engineering Blog">
      <div className="mb-8 space-y-4">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#0070f3]">
            <Sparkles className="h-3.5 w-3.5" />
            Notes from the stack
          </p>
          <h1 className={`text-3xl font-bold md:text-4xl ${theme.heading}`}>Blog</h1>
          <p className={`mt-2 max-w-2xl text-base ${theme.muted}`}>
            Deep dives on .NET, React, and building resilient systems — with native reactions and live social proof.
          </p>
        </motion.div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className={`relative flex flex-1 items-center rounded-xl border ${theme.border} ${theme.isLight ? 'bg-white/70' : 'bg-white/5'}`}>
            <Search className={`ml-3 h-4 w-4 ${theme.quiet}`} />
            <input
              value={search}
              onChange={(e) => {
                const next = new URLSearchParams(searchParams);
                if (e.target.value) next.set('q', e.target.value);
                else next.delete('q');
                setSearchParams(next);
              }}
              placeholder="Search articles…"
              className="w-full bg-transparent px-3 py-2.5 text-sm outline-none"
            />
          </label>
        </div>

        {allTags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.delete('tag');
                setSearchParams(next);
              }}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${!tag ? 'border-[#0070f3]/50 bg-[#0070f3]/15 text-[#0070f3]' : theme.chip}`}
            >
              All
            </button>
            {allTags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  next.set('tag', t);
                  setSearchParams(next);
                }}
                className={`rounded-full border px-3 py-1 text-xs font-medium ${tag === t ? 'border-[#0070f3]/50 bg-[#0070f3]/15 text-[#0070f3]' : theme.chip}`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading && <p className={theme.muted}>Loading posts…</p>}
      {error && <p className="text-red-400">{error}</p>}

      {!loading && !error && posts.length === 0 && (
        <div className={`rounded-2xl border p-10 text-center ${theme.card}`}>
          <p className={theme.muted}>No published articles yet.</p>
          {user?.isAdmin && (
            <Link to="/blog/admin" className="mt-3 inline-block text-sm font-semibold text-[#0070f3]">
              Write the first post
            </Link>
          )}
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        {posts.map((post, index) => (
          <motion.article
            key={post.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`group overflow-hidden rounded-2xl border backdrop-blur-xl ${theme.card}`}
          >
            <Link to={`/blog/${post.slug}`} className="block">
              {post.coverImageUrl ? (
                <div className="aspect-[16/9] overflow-hidden">
                  <img
                    src={post.coverImageUrl}
                    alt=""
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
              ) : (
                <div className="aspect-[16/9] bg-gradient-to-br from-[#0070f3]/30 via-transparent to-emerald-500/20" />
              )}
              <div className="space-y-3 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  {post.status === 'Draft' && (
                    <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                      Draft
                    </span>
                  )}
                  {post.tags.slice(0, 3).map((t) => (
                    <span key={t} className={`rounded-full border px-2 py-0.5 text-[10px] ${theme.chip}`}>
                      {t}
                    </span>
                  ))}
                </div>
                <h2 className={`text-xl font-semibold leading-snug group-hover:text-[#0070f3] ${theme.heading}`}>
                  {post.title}
                </h2>
                <p className={`line-clamp-2 text-sm ${theme.muted}`}>{post.excerpt}</p>
                <div className={`flex flex-wrap items-center gap-3 text-xs ${theme.quiet}`}>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {post.readingTimeMinutes} min
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle className="h-3.5 w-3.5" />
                    {post.commentCount}
                  </span>
                  <span>{post.reactionCount} reactions</span>
                </div>
              </div>
            </Link>
            {post.socialMetrics.length > 0 && (
              <div className={`border-t px-5 py-3 ${theme.border}`}>
                <SocialProofBadges metrics={post.socialMetrics} />
              </div>
            )}
          </motion.article>
        ))}
      </div>
    </BlogShell>
  );
}
