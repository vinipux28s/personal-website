import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Clock, Pencil } from 'lucide-react';
import { motion } from 'motion/react';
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
        <p className={theme.muted}>Loading…</p>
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
      <article className="relative">
        <div className="hidden lg:block absolute -left-16 top-24">
          <ReactionBar
            floating
            reactions={post.reactions}
            onToggle={toggleReaction}
            onShowUsers={setModalKind}
          />
        </div>

        {post.coverImageUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-8 overflow-hidden rounded-2xl border border-white/10"
          >
            <img src={post.coverImageUrl} alt="" className="max-h-[420px] w-full object-cover" />
          </motion.div>
        )}

        <header className="mb-8 space-y-4">
          <div className="flex flex-wrap gap-2">
            {post.tags.map((t) => (
              <Link
                key={t}
                to={`/blog?tag=${encodeURIComponent(t)}`}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] ${theme.chip}`}
              >
                {t}
              </Link>
            ))}
          </div>
          <h1 className={`text-3xl font-bold leading-tight md:text-4xl ${theme.heading}`}>{post.title}</h1>
          <div className={`flex flex-wrap items-center gap-3 text-sm ${theme.muted}`}>
            <span>{post.author.name}</span>
            <span className={theme.quiet}>·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {post.readingTimeMinutes} min read
            </span>
            {post.publishedAt && (
              <>
                <span className={theme.quiet}>·</span>
                <time dateTime={post.publishedAt}>{new Date(post.publishedAt).toLocaleDateString()}</time>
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
        </header>

        <div className={`rounded-2xl border p-5 sm:p-8 ${theme.card}`}>
          <BlogMarkdown content={post.contentMarkdown} />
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
