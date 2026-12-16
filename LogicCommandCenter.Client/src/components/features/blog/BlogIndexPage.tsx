import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowRight, Eye, PenSquare, Pin, PinOff, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { blogApi } from '../../../api/blog';
import { useBlogAuth } from './BlogViewContext';
import type { BlogPostListItem } from '../../../types/blog';
import { useBlogCopy } from '../../../i18n/blog-copy';
import { BlogShell, useBlogTheme } from './BlogShell';
import { takeInitialBlogPosts } from '../../../lib/blog-startup';
import { BlogCoverImage } from './BlogCoverImage';
import { useLiquidGlassRef } from '../../../hooks/useLiquidGlass';

function PostCard({ post, featured = false, onPin, pinning = false }: {
  post: BlogPostListItem;
  featured?: boolean;
  onPin: (post: BlogPostListItem) => void;
  pinning?: boolean;
}) {
  const { user } = useBlogAuth();
  const { t, intlLocale, formatViews } = useBlogCopy();
  const image = post.imageUrls[0];
  return (
    <article className={featured ? 'blog-featured-card' : 'blog-post-entry'}>
      <Link to={`/blog/${post.slug}`} className="blog-post-link">
        <div className={`blog-card-cover ${image ? '' : 'blog-cover-typeset'}`}>
          {image ? <BlogCoverImage src={image} featured={featured} /> : <>
            <span className="blog-eyebrow">{post.tags.slice(0, 3).join(' / ') || t('Engineering notes')}</span>
            <span className="blog-cover-title">{post.title}</span>
            <span className="blog-eyebrow">Oleksandr Vinichenko</span>
          </>}
        </div>
        <div className="blog-post-copy">
          <div className="blog-post-topics blog-eyebrow">
            {featured && <span className="blog-featured-label">{t('Featured post')}</span>}
            {post.isPinned && <span className="inline-flex items-center gap-1"><Pin size={11} aria-hidden="true" /> {t('Pinned')}</span>}
            {post.status === 'Draft' && <span>{t('Draft')}</span>}
            {post.tags.slice(0, 2).map(tag => <span key={tag}>{tag}</span>)}
          </div>
          <h2>{post.title}</h2>
          <p className="blog-post-excerpt">{post.excerpt}</p>
          <div className="blog-post-date blog-eyebrow">
            {post.publishedAt && <time dateTime={post.publishedAt}>{new Date(post.publishedAt).toLocaleDateString(intlLocale, {month:'short',day:'numeric',year:'numeric'})}</time>}
            <span>{t('{minutes} min read', { minutes: post.readingTimeMinutes })}</span>
            {user?.isAdmin && typeof post.viewCount === 'number' && (
              <span className="blog-view-count">
                <Eye size={13} aria-hidden="true" />
                {formatViews(post.viewCount)}
              </span>
            )}
            <ArrowRight size={16} aria-label={t('Read article')} />
          </div>
        </div>
      </Link>
      {user?.isAdmin && <div className="blog-post-admin-actions"><Link to={`/blog/admin/${post.id}`} className="blog-manage-link liquid-glass-pill">
        <PenSquare size={13} aria-hidden="true" /> {t(post.status === 'Draft' ? 'Edit & publish draft' : 'Manage publishing')}
      </Link>
        <button type="button" onClick={() => onPin(post)} disabled={pinning} aria-pressed={Boolean(post.isPinned)} className="blog-pin-button liquid-glass-pill">
          {post.isPinned ? <PinOff size={13} aria-hidden="true" /> : <Pin size={13} aria-hidden="true" />}
          {t(post.isPinned ? 'Unpin post' : 'Pin post')}
        </button>
      </div>}
    </article>
  );
}

const filterThreshold = 15;

export function BlogIndexPage() {
  const theme = useBlogTheme();
  const { t } = useBlogCopy();
  const { user, token } = useBlogAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState<BlogPostListItem[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pinningId, setPinningId] = useState<string | null>(null);
  const search = searchParams.get('q') ?? '';
  const tag = searchParams.get('tag') ?? '';
  const filtered = Boolean(search || tag);
  const pillGlass = { material: 'clear' as const, refraction: 14, dispersion: 0.12, blur: 0.8, interactive: true, elastic: true };
  const browseGlassRef = useLiquidGlassRef<HTMLAnchorElement>(pillGlass, !filtered);
  const newPostGlassRef = useLiquidGlassRef<HTMLAnchorElement>(pillGlass, Boolean(user?.isAdmin));

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(() => {
      const request = !search && !tag && !user?.isAdmin && !token ? takeInitialBlogPosts() : undefined;
      (request?.catch(() => blogApi.listPosts()) ?? blogApi.listPosts({search: search || undefined, tag: tag || undefined, includeDrafts: Boolean(user?.isAdmin), token}))
        .then(data => {
          if (cancelled) return;
          setPosts(data);
          setError(null);
          if (!search && !tag) setShowFilters(data.filter(post => post.status === 'Published').length >= filterThreshold);
        })
        .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load posts'); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, search ? 300 : 0);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [search, tag, user?.isAdmin, token]);

  const tags = useMemo(() => [...new Set(posts.flatMap(post => post.tags))].sort(), [posts]);
  const sortedPosts = useMemo(() => posts.filter(post => user?.isAdmin || post.status === 'Published').sort((a, b) =>
    Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)) ||
    (Date.parse(b.publishedAt ?? '') || 0) - (Date.parse(a.publishedAt ?? '') || 0)), [posts, user?.isAdmin]);
  const latest = sortedPosts.find(post => post.status === 'Published');
  const list = filtered ? sortedPosts : sortedPosts.filter(post => post.id !== latest?.id);
  const showList = filtered || loading || error || showFilters || list.length || user?.isAdmin;
  const pinPost = async (post: BlogPostListItem) => {
    if (!token || !user?.isAdmin || pinningId) return;
    setPinningId(post.id);
    try {
      const updated = await blogApi.setPinned(post.id, !post.isPinned, token);
      setPosts(current => current.map(item => item.id === updated.id ? { ...item, isPinned: updated.isPinned } : item));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('Could not update pinned post'));
    } finally {
      setPinningId(null);
    }
  };
  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    setSearchParams(next);
  };

  return (
    <BlogShell title={t('Blog')} className="blog-index-page">
      {!filtered && <section className="blog-landing" aria-label={t(latest?.isPinned ? 'Pinned post' : 'Latest article')}>
        <div className="blog-landing-intro">
          <p className="blog-eyebrow">{t('Engineering notes')}</p>
          <h1>{t('Blog')}<span aria-hidden="true">.</span></h1>
          <p className="blog-landing-description">{t('Practical notes on .NET, React, operations, and the bits I keep relearning.')}</p>
          {(loading || list.length > 0) && <a ref={browseGlassRef} href="#all-posts" className="blog-browse-link liquid-glass-pill">{t('Browse articles')} <ArrowDown size={15} aria-hidden="true" /></a>}
        </div>
        <div className="blog-landing-latest">
          <p className="blog-eyebrow blog-latest-heading">/ {t(latest?.isPinned ? 'Pinned post' : 'Latest article')}</p>
          {loading ? <div className={`blog-featured-skeleton animate-pulse ${theme.isLight ? 'bg-slate-200' : 'bg-white/5'}`} aria-busy="true" /> :
            latest ? <PostCard post={latest} featured onPin={pinPost} pinning={pinningId !== null} /> : <p className={theme.muted}>{t('No published articles yet')}</p>}
        </div>
      </section>}
      {Boolean(showList) && <section id="all-posts" className="blog-all-posts" aria-label={t(filtered ? 'All posts' : 'More articles')}>
        <div className="blog-list-heading">
          {filtered ? <h1 className="text-3xl">{t('All posts')}</h1> : <h2 className="blog-eyebrow">{t('More articles')}</h2>}
          <span aria-hidden="true" />
          {user?.isAdmin && <Link ref={newPostGlassRef} to="/blog/admin" className="blog-new-post-link liquid-glass-pill liquid-glass-pill-accent"><PenSquare size={14} /> {t('New post')}</Link>}
        </div>
        {filtered && !showFilters && <button type="button" className="blog-clear-filters"
          onClick={() => setSearchParams(new URLSearchParams())}>
          {tag || search} <X size={15} aria-hidden="true" /> {t('Clear filters')}
        </button>}
        {showFilters && <div className="blog-list-tools">
          <label className={`blog-search border ${theme.border}`}>
            <Search size={15} aria-hidden="true" />
            <input aria-label={t('Search articles')} placeholder={t('Search articles…')} value={search} onChange={event => setParam('q', event.target.value)} />
            {search && <button type="button" aria-label={t('Clear search')} onClick={() => setParam('q', '')}><X size={14} /></button>}
          </label>
          <div className="blog-topic-filters">
            <button type="button" className="liquid-glass-pill" aria-pressed={!tag} onClick={() => setParam('tag', '')}>{t('All')}</button>
            {tags.map(item => <button type="button" className="liquid-glass-pill" key={item} aria-pressed={tag === item} onClick={() => setParam('tag', item)}>{item}</button>)}
          </div>
        </div>}
        {error ? <p role="alert" className="text-red-400">{t(error)}</p> : loading ? <div className="blog-post-list" aria-busy="true">
          {[0, 1].map(index => <div key={index} className={`h-64 rounded-lg animate-pulse ${theme.isLight ? 'bg-slate-200' : 'bg-white/5'}`} />)}
        </div> : list.length ? <div className="blog-post-list">{list.map(post => <PostCard key={post.id} post={post} onPin={pinPost} pinning={pinningId !== null} />)}</div> :
          (filtered || !latest) && <div className={`rounded-lg border p-6 ${theme.card}`}>
            <p>{t(filtered ? 'No articles match your filters' : 'No published articles yet')}</p>
            <p className={`mt-2 text-sm ${theme.muted}`}>{t(filtered ? 'Try a different search term or clear the current filters.' : 'Drafts stay private until they are published from the editor.')}</p>
            {filtered && showFilters && <button type="button" onClick={() => setSearchParams(new URLSearchParams())} className="liquid-glass-pill mt-4 rounded-full px-4 py-2 text-xs font-medium">{t('Clear filters')}</button>}
          </div>}
      </section>}
    </BlogShell>
  );
}
