import { useBlogCopy } from '../../../i18n/blog-copy';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Pencil } from 'lucide-react';
import { motion, useScroll, useSpring } from 'motion/react';
import { toast } from 'sonner';
import { blogApi } from '../../../api/blog';
import { useBlogAuth } from './BlogViewContext';
import type { BlogPostDetail, BlogReactionKind } from '../../../types/blog';
import { BlogMarkdown } from './BlogMarkdown';
import { BlogShell, useBlogTheme } from './BlogShell';
import { CommentThread } from './CommentThread';
import { ReactionBar } from './ReactionBar';
import { ReactionUsersModal } from './ReactionUsersModal';
import { SocialProofBadges } from './SocialProofBadges';
import { BlogTableOfContents } from './BlogTableOfContents';
import { BlogShare } from './BlogShare';
import { BlogImageGallery } from './BlogImageGallery';

function ReadingProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });

  return (
    <motion.div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-[#0070f3]"
      style={{ scaleX }}
    />
  );
}

export function BlogPostPage() {
  const { slug = '' } = useParams();
  const theme = useBlogTheme();
  const { t, intlLocale } = useBlogCopy();
  const { user, token, openAuthModal } = useBlogAuth();
  const [post, setPost] = useState<BlogPostDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalKind, setModalKind] = useState<BlogReactionKind | null>(null);
  const articleRef = useRef<HTMLDivElement>(null);
  const loadVersion = useRef(0);

  const load = useCallback(() => {
    if (!slug) return;
    const version = ++loadVersion.current;
    setLoading(true);
    blogApi
      .getBySlug(slug, token)
      .then((data) => {
        if (version !== loadVersion.current) return;
        setPost(data);
        setError(null);
      })
      .catch((err) => {
        if (version === loadVersion.current) setError(err instanceof Error ? err.message : t("Post not found"));
      })
      .finally(() => {
        if (version === loadVersion.current) setLoading(false);
      });
  }, [slug, token]);

  useEffect(() => {
    load();
    return () => { ++loadVersion.current; };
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
      toast.error(err instanceof Error ? err.message : t("Reaction failed"));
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
          <p className="text-red-400">{error ?? t("Not found")}</p>
          <Link to="/blog" className="mt-3 inline-block text-sm text-[#0070f3]">
            {t("Back to blog")}
          </Link>
        </div>
      </BlogShell>
    );
  }

  return (
    <BlogShell
      title={post.title}
      wide
      actions={
        user?.isAdmin ? (
          <Link
            to={`/blog/admin/${post.id}`}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${theme.ghost}`}
          >
            <Pencil className="h-3.5 w-3.5" />
            {t("Edit")}
          </Link>
        ) : null
      }
    >
      <ReadingProgress />

      <div className="blog-reading-layout">
        <BlogTableOfContents articleRef={articleRef} content={post.contentMarkdown} />
        <article className="blog-article">
          <header className="blog-article-header">
            <Link to="/blog" className="blog-back-link blog-eyebrow">
              <ArrowLeft size={14} aria-hidden="true" /> {t("All articles")}
            </Link>
            <div className="blog-article-date blog-eyebrow">
              {post.publishedAt ? (
                <time dateTime={post.publishedAt}>
                  {new Date(post.publishedAt).toLocaleDateString(intlLocale, { year: 'numeric', month: 'short', day: 'numeric' })}
                </time>
              ) : <span>{t("Draft")}</span>}
              <span aria-hidden="true">/</span>
              <span>{t('{minutes} min read', { minutes: post.readingTimeMinutes })}</span>
            </div>
            <h1 className="blog-article-title">{post.title}</h1>
            {post.excerpt && <p className="blog-article-deck">{post.excerpt}</p>}
            <div className="blog-mobile-meta">
              <span className="blog-author">
                <img src="/profile_pic.jpg" alt="" />
                {post.author.name}
              </span>
              <BlogShare />
              {post.tags.length > 0 && (
                <div className="blog-topic-links basis-full">
                  {post.tags.map((tag) => <Link key={tag} to={`/blog?tag=${encodeURIComponent(tag)}`}>{tag}</Link>)}
                </div>
              )}
          </div>
        </header>

          <BlogImageGallery images={post.imageUrls} title={post.title} />

          <div ref={articleRef}>
            <BlogMarkdown content={post.contentMarkdown} className="blog-article-prose" />
          </div>

          <div className="blog-article-footer">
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
              {t("All articles")}
            </Link>
            <SocialProofBadges metrics={post.socialMetrics} />
          </div>

          <div className="mt-10">
            <CommentThread postId={post.id} comments={post.comments} onRefresh={load} />
          </div>
        </article>
        <aside className="blog-article-meta" aria-label={t("Article information")}>
          <div className="blog-meta-inner">
            <section>
              <h2 className="blog-eyebrow">{t("Author")}</h2>
              <div className="blog-author">
                <img src="/profile_pic.jpg" alt="" />
                <span>{post.author.name}</span>
              </div>
            </section>
            {post.tags.length > 0 && (
              <section>
                <h2 className="blog-eyebrow">{t("Topics")}</h2>
                <div className="blog-topic-links">
                  {post.tags.map((tag) => <Link key={tag} to={`/blog?tag=${encodeURIComponent(tag)}`}>{tag}</Link>)}
                </div>
              </section>
            )}
            {(post.devToUrl || post.socialMetrics.some((metric) => metric.externalUrl)) && (
              <section>
                <h2 className="blog-eyebrow">{t("Elsewhere")}</h2>
                <div className="blog-topic-links">
                  {post.socialMetrics.filter((metric) => metric.externalUrl).map((metric) => (
                    <a key={metric.platform} href={metric.externalUrl!} target="_blank" rel="noopener noreferrer">
                      {metric.platform} <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  ))}
                  {post.devToUrl && !post.socialMetrics.some((metric) => metric.platform === 'DevTo' && metric.externalUrl) && (
                    <a href={post.devToUrl} target="_blank" rel="noopener noreferrer">DEV <ArrowUpRight size={13} aria-hidden="true" /></a>
                  )}
                </div>
              </section>
            )}
            <section>
              <h2 className="blog-eyebrow">{t("Share")}</h2>
              <BlogShare />
            </section>
          </div>
        </aside>
      </div>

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
