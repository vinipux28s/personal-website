import { recordExploration } from '../../../lib/exploration';
import { useBlogCopy } from '../../../i18n/blog-copy';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Eye, Pencil } from 'lucide-react';
import { ScrollProgress } from '../../ui/ScrollProgress';
import { toast } from 'sonner';
import { blogApi } from '../../../api/blog';
import { trackBlogPostView } from '../../../lib/blog-views';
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
import { useLiquidGlassRef } from '../../../hooks/useLiquidGlass';

export function BlogPostPage() {
  const { slug = '' } = useParams();
  const theme = useBlogTheme();
  const { t, intlLocale, formatViews } = useBlogCopy();
  const { user, token, openAuthModal } = useBlogAuth();
  const [post, setPost] = useState<BlogPostDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalKind, setModalKind] = useState<BlogReactionKind | null>(null);
  const articleRef = useRef<HTMLDivElement>(null);
  const loadVersion = useRef(0);
  const pillGlass = { material: 'clear' as const, refraction: 14, dispersion: 0.12, blur: 0.8, interactive: true, elastic: true };
  const editGlassRef = useLiquidGlassRef<HTMLAnchorElement>(pillGlass, Boolean(user?.isAdmin && post));
  const allArticlesGlassRef = useLiquidGlassRef<HTMLAnchorElement>(pillGlass, Boolean(post));

  const load = useCallback(() => {
    if (!slug) return;
    const version = ++loadVersion.current;
    setLoading(true);
    blogApi
      .getBySlug(slug, token)
      .then((data) => {
        if (version !== loadVersion.current) return;
        setPost(data);
        if (data.status === 'Published') recordExploration('blog.article', true);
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

  useEffect(() => {
    if (!post || post.status !== 'Published') return;
    let active = true;
    void trackBlogPostView(post.id, blogApi.recordView).then((res) => {
      if (!active || !res) return;
      setPost((prev) =>
        prev && prev.id === res.postId
          ? { ...prev, viewCount: Math.max(prev.viewCount ?? 0, res.viewCount) }
          : prev,
      );
    });
    return () => { active = false; };
  }, [post?.id, post?.status]);

  const toggleReaction = async (kind: BlogReactionKind) => {
    if (!token || !post) {
      openAuthModal('login');
      return;
    }
    try {
      const reactions = await blogApi.toggleReaction(token, kind, { postId: post.id });
      setPost({ ...post, reactions });
      recordExploration('community.react');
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
            ref={editGlassRef}
            to={`/blog/admin/${post.id}`}
            className="blog-nav-link liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium"
          >
            <Pencil className="h-3.5 w-3.5" />
            {t("Edit")}
          </Link>
        ) : null
      }
    >
      <ScrollProgress key={slug} />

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
              {typeof post.viewCount === 'number' && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="blog-view-count">
                    <Eye size={13} aria-hidden="true" />
                    {formatViews(post.viewCount)}
                  </span>
                </>
              )}
            </div>
            <h1 className="blog-article-title">{post.title}</h1>
            {post.excerpt && <p className="blog-article-deck">{post.excerpt}</p>}
            <div className="blog-mobile-meta">
              <span className="blog-author">
                <img src="/oleksandr-vinichenko-portrait.jpg" alt="" />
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
              ref={allArticlesGlassRef}
              to="/blog"
              className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium"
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
                <img src="/oleksandr-vinichenko-portrait.jpg" alt="" />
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
