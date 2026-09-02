import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Pencil } from 'lucide-react';
import { motion, useScroll, useSpring } from 'motion/react';
import { toast } from 'sonner';
import { blogApi } from '../../../api/blog';
import { useAuth } from '../../../context/AuthContext';
import type { BlogPostDetail, BlogReactionKind } from '../../../types/blog';
import { BlogMarkdown } from './BlogMarkdown';
import { BlogShell, useBlogTheme } from './BlogShell';
import { CommentThread } from './CommentThread';
import { ReactionBar } from './ReactionBar';
import { ReactionUsersModal } from './ReactionUsersModal';
import { SocialProofBadges } from './SocialProofBadges';

function ReadingProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });

  return (
    <motion.div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-gradient-to-r from-[#0070f3] to-[#00c3ff]"
      style={{ scaleX }}
    />
  );
}

export function BlogPostPage() {
  const { slug = '' } = useParams();
  const theme = useBlogTheme();
  const { user, token, openAuthModal } = useAuth();
  const [post, setPost] = useState<BlogPostDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalKind, setModalKind] = useState<BlogReactionKind | null>(null);

  const load = useCallback(() => {
    if (!slug) return;
    setLoading(true);
    blogApi
      .getBySlug(slug, token)
      .then((data) => {
        setPost(data);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Post not found'))
      .finally(() => setLoading(false));
  }, [slug, token]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleReaction = async (kind: BlogReactionKind) => {
    if (!token || !post) {
      openAuthModal('login');
      return;
    }
    try {
      const reactions = await blogApi.toggleReaction(token, kind, { postId: post.id });
      setPost({ ...post, reactions });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reaction failed');
    }
  };

  if (loading) {
    return (
      <BlogShell>
        <div className="space-y-4" aria-busy="true">
          <div className={`h-8 w-2/3 animate-pulse rounded-lg ${theme.isLight ? 'bg-slate-200' : 'bg-white/10'}`} />
          <div className={`h-4 w-1/3 animate-pulse rounded-lg ${theme.isLight ? 'bg-slate-200' : 'bg-white/10'}`} />
          <div className={`h-64 animate-pulse rounded-2xl ${theme.isLight ? 'bg-slate-200' : 'bg-white/5'}`} />
        </div>
      </BlogShell>
    );
  }

  if (error || !post) {
    return (
      <BlogShell>
        <div className={`rounded-2xl border p-8 text-center ${theme.card}`}>
          <p className="text-red-400">{error ?? 'Not found'}</p>
          <Link to="/blog" className="mt-3 inline-block text-sm text-[#0070f3]">
            Back to blog
          </Link>
        </div>
      </BlogShell>
    );
  }

  return (
    <BlogShell
      title={post.title}
      actions={
        user?.isAdmin ? (
          <Link
            to={`/blog/admin/${post.id}`}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${theme.ghost}`}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Link>
        ) : null
      }
    >
      <ReadingProgress />

      <article className="relative">
        {/* Floating reaction rail — follows the reader down the page */}
        <div className="absolute -left-16 bottom-0 top-0 hidden lg:block">
          <div className="sticky top-24">
            <ReactionBar
              floating
              reactions={post.reactions}
              onToggle={toggleReaction}
              onShowUsers={setModalKind}
            />
          </div>
        </div>

        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="mb-8 space-y-4"
        >
          <div className="flex flex-wrap gap-2">
            {post.tags.map((t) => (
              <Link
                key={t}
                to={`/blog?tag=${encodeURIComponent(t)}`}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors hover:border-[#0070f3]/40 hover:text-[#0070f3] ${theme.chip}`}
              >
                {t}
              </Link>
            ))}
          </div>
          <h1 className={`text-3xl font-bold leading-tight md:text-4xl ${theme.heading}`}>{post.title}</h1>
          <div className={`flex flex-wrap items-center gap-3 text-sm ${theme.muted}`}>
            <span className="inline-flex items-center gap-2">
              {post.author.avatarUrl ? (
                <img src={post.author.avatarUrl} alt="" className="h-6 w-6 rounded-full border border-white/10 object-cover" />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0070f3]/20 text-[10px] font-semibold text-[#0070f3]">
                  {post.author.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className={`font-medium ${theme.heading}`}>{post.author.name}</span>
            </span>
            <span className={theme.quiet}>·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {post.readingTimeMinutes} min read
            </span>
            {post.publishedAt && (
              <>
                <span className={theme.quiet}>·</span>
                <time dateTime={post.publishedAt}>
                  {new Date(post.publishedAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </time>
              </>
            )}
          </div>
          <SocialProofBadges metrics={post.socialMetrics} />
          <div className="lg:hidden">
            <ReactionBar
              reactions={post.reactions}
              onToggle={toggleReaction}
              onShowUsers={setModalKind}
            />
          </div>
        </motion.header>

        {post.imageUrls.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="mb-8 grid gap-3 sm:grid-cols-2"
          >
            {post.imageUrls.map((url, index) => (
              <figure key={url} className={`overflow-hidden rounded-2xl border ${theme.border}`}>
                <img
                  src={url}
                  alt=""
                  loading={index === 0 ? 'eager' : 'lazy'}
                  className="h-64 w-full object-cover"
                />
                <figcaption className={`px-3 py-2 text-xs ${theme.quiet}`}>Image {index + 1}</figcaption>
              </figure>
            ))}
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={`rounded-2xl border p-5 backdrop-blur-xl sm:p-8 ${theme.card}`}
        >
          <BlogMarkdown content={post.contentMarkdown} />
        </motion.div>

        {/* Reactions repeated after the article, where readers finish */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <ReactionBar
            reactions={post.reactions}
            onToggle={toggleReaction}
            onShowUsers={setModalKind}
          />
          <Link
            to="/blog"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${theme.ghost}`}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All articles
          </Link>
        </div>

        <div className="mt-10">
          <CommentThread postId={post.id} comments={post.comments} onRefresh={load} />
        </div>
      </article>

      {modalKind && (
        <ReactionUsersModal
          open
          kind={modalKind}
          postId={post.id}
          onClose={() => setModalKind(null)}
        />
      )}
    </BlogShell>
  );
}
