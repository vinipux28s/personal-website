import { useBlogCopy } from '../../../i18n/blog-copy';
import { useRef, useEffect, useState, type ChangeEvent, type DragEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, ArchiveRestore, Eye, Loader2, LogIn, RefreshCw, Rocket, Save, Sparkles, TestTube2, Trash2, UploadCloud, X } from 'lucide-react';
import { blogApi } from '../../../api/blog';
import { useAuth } from '../../../context/AuthContext';
import type { BlogPostDetail, CreateBlogPostPayload, PublishBlogPostResult } from '../../../types/blog';
import { MarkdownEditor } from '../issues/MarkdownEditor';
import { BlogShell, useBlogTheme } from './BlogShell';
import { BlogMarkdown } from './BlogMarkdown';
import { socialPreviewText } from './blog-social';
import { SocialProofBadges } from './SocialProofBadges';

const emptyForm: CreateBlogPostPayload = {
  title: '',
  slug: '',
  excerpt: '',
  contentMarkdown: '',
  imageUrls: [],
  tags: [],
  linkedInCopy: '',
  xCopy: '',
};

const LINKEDIN_LIMIT = 3000;
const X_LIMIT = 280;

const mockTestPost: CreateBlogPostPayload = {
  title: 'Test post: multiple images in one article',
  slug: 'test-post-multiple-images',
  excerpt: 'A local draft for checking ordered post images, previews, upload, and Buffer media dispatch.',
  contentMarkdown: [
    '## Why this draft exists',
    'This mock post verifies the blog editor with several images attached to the article outside the markdown body.',
    'The images should render in the article gallery and be available to Buffer as media assets when they use public HTTPS URLs.',
    '## Checklist',
    '- [ ] Add two or more image URLs',
    '- [ ] Save the draft',
    '- [ ] Reopen the draft and confirm every image is still listed',
  ].join('\n\n'),
  imageUrls: [
    'https://images.unsplash.com/photo-1742850541164-8eb59ecb3282?q=80&w=1600&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=1600&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?q=80&w=1600&auto=format&fit=crop',
  ],
  tags: ['dotnet', 'react', 'blog'],
  linkedInCopy: 'An article image has two jobs: it needs to look right in the blog and survive the trip to a social post.\n\nI’m checking the flow from upload to ordered article images, Markdown preview, and publishing. Reopening the saved draft is part of that check: the image list should keep its order.\n\nThe social side needs a public image URL as well. A file that opens on my machine is not necessarily one LinkedIn or X can fetch.',
  xCopy: 'An image that opens in a local blog preview may still be unreachable to social platforms. I’m checking upload, saved image order, and public URLs before publishing.',
};

function CharCounter({ value, limit }: { value: string; limit: number }) {
  const count = value.length;
  const over = count > limit;
  return (
    <span className={`text-[11px] tabular-nums ${over ? 'font-semibold text-red-400' : 'text-gray-500'}`}>
      {count}/{limit}
    </span>
  );
}

function appendUniqueUrls(current: string[] | undefined, next: string[]) {
  const seen = new Set(current ?? []);
  return [
    ...(current ?? []),
    ...next.filter((url) => {
      if (seen.has(url)) return false;
      seen.add(url);
      return true;
    }),
  ];
}

/** Minimal platform-flavored preview of the social copy + image. */
function SocialPreview({
  platform,
  copy,
  imageUrls,
  authorName,
  articleLinkNote,
}: {
  platform: 'LinkedIn' | 'X';
  copy: string;
  imageUrls?: string[];
  authorName: string;
  articleLinkNote: string;
}) {
  const theme = useBlogTheme();
  const { t } = useBlogCopy();
  if (!copy) return null;

  const accent = platform === 'LinkedIn' ? '#0a66c2' : '#e6edf3';

  return (
    <div className={`overflow-hidden rounded-xl border ${theme.border} ${theme.isLight ? 'bg-white' : 'bg-white/[0.02]'}`}>
      <div className="flex items-center gap-2 px-3 py-2">
        <div
          className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-white"
          style={{ backgroundColor: platform === 'LinkedIn' ? accent : '#1d9bf0' }}
        >
          {authorName.slice(0, 1).toUpperCase()}
        </div>
        <div className="leading-tight">
          <div className={`text-xs font-semibold ${theme.heading}`}>{authorName}</div>
          <div className={`text-[10px] ${theme.quiet}`}>{platform === 'LinkedIn' ? t("Post preview") : t("Post preview · now")}</div>
        </div>
      </div>
      <p className={`blog-social-link-note px-3 pb-2 text-[11px] ${theme.quiet}`}>{articleLinkNote}</p>
      <p className={`blog-social-text whitespace-pre-wrap break-words px-3 pb-3 text-[13px] leading-relaxed ${theme.muted}`}>{copy}</p>
      {imageUrls && imageUrls.length > 0 && (
        <div className={`grid gap-1 border-t border-white/5 p-1 ${imageUrls.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
          {imageUrls.slice(0, 4).map((url, index) => (
            <div key={url} className="relative">
              <img src={url} alt="" className="h-32 w-full rounded-lg object-cover" />
              {index === 3 && imageUrls.length > 4 && (
                <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/55 text-sm font-semibold text-white">
                  +{imageUrls.length - 4}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function BlogAdminPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const theme = useBlogTheme();
  const { t, formatViews } = useBlogCopy();
  const { user, token, isLoading, openAuthModal } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const loadedPostIdRef = useRef<string | undefined>(undefined);
  const [form, setForm] = useState<CreateBlogPostPayload>(emptyForm);
  const [tagInput, setTagInput] = useState('');
  const [post, setPost] = useState<BlogPostDetail | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [draggingImages, setDraggingImages] = useState(false);
  const [repurposing, setRepurposing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);
  const [dispatchBuffer, setDispatchBuffer] = useState(true);
  const [bufferPublishNow, setBufferPublishNow] = useState(true);
  const [includeArticleLink, setIncludeArticleLink] = useState(true);
  const [createNewSocialPosts, setCreateNewSocialPosts] = useState(false);
  const [dispatchDevTo, setDispatchDevTo] = useState(false);
  const [imageRationale, setImageRationale] = useState<string | null>(null);
  const [publishResult, setPublishResult] = useState<PublishBlogPostResult | null>(null);
  const [refreshingMetrics, setRefreshingMetrics] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (!user.isAdmin) {
      toast.error(t("Admin access required"));
      navigate('/blog');
    }
  }, [user, isLoading, openAuthModal, navigate]);

  useEffect(() => {
    if (!id) {
      if (loadedPostIdRef.current !== undefined) {
        loadedPostIdRef.current = undefined;
        setPost(null);
        setForm(emptyForm);
        setTagInput('');
        setPublishResult(null);
        setImageRationale(null);
        setCreateNewSocialPosts(false);
      }
      return;
    }
    if (!token || !user?.isAdmin || loadedPostIdRef.current === id) return;
    blogApi
      .getById(id, token)
      .then((data) => {
        loadedPostIdRef.current = data.id;
        setPost(data);
        setForm({
          title: data.title,
          slug: data.slug,
          excerpt: data.excerpt,
          contentMarkdown: data.contentMarkdown,
          imageUrls: data.imageUrls ?? [],
          tags: data.tags,
          linkedInCopy: data.linkedInCopy ?? '',
          xCopy: data.xCopy ?? '',
        });
        setTagInput(data.tags.join(', '));
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : t("Failed to load post")));
  }, [id, token, user?.isAdmin]);

  const parseTags = () =>
    tagInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

  const loadMockPost = () => {
    setForm(mockTestPost);
    setTagInput(mockTestPost.tags?.join(', ') ?? '');
    setImageRationale(null);
    toast.success(t("Mock test post loaded"));
  };

  const uploadImages = async (files: File[]) => {
    if (!token || files.length === 0) return;
    setUploadingImages(true);
    try {
      const result = await blogApi.uploadImages(files, token);
      const urls = result.images.map((image) => image.url);
      setForm((prev) => ({ ...prev, imageUrls: appendUniqueUrls(prev.imageUrls, urls) }));
      toast.success(t('Uploaded {count} images', { count: result.images.length }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Image upload failed"));
    } finally {
      setUploadingImages(false);
    }
  };

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    void uploadImages(files);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDraggingImages(false);
    void uploadImages(Array.from(event.dataTransfer.files));
  };

  const removeImage = (url: string) => {
    setForm((prev) => ({ ...prev, imageUrls: (prev.imageUrls ?? []).filter((imageUrl) => imageUrl !== url) }));
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    setForm(current => {
      const imageUrls = [...(current.imageUrls ?? [])];
      const target = index + direction;
      if (target < 0 || target >= imageUrls.length) return current;
      [imageUrls[index], imageUrls[target]] = [imageUrls[target], imageUrls[index]];
      return { ...current, imageUrls };
    });
  };

  const save = async (navigateAfterSave = true, showToast = true): Promise<BlogPostDetail | null> => {
    if (!token) return null;
    setSaving(true);
    try {
      const payload: CreateBlogPostPayload = {
        ...form,
        tags: parseTags(),
        imageUrls: form.imageUrls ?? [],
      };
      const targetId = id ?? post?.id;
      const saved = targetId
        ? await blogApi.update(targetId, payload, token)
        : await blogApi.create(payload, token);
      loadedPostIdRef.current = saved.id;
      setPost(saved);
      setForm(current => current.slug === payload.slug ? { ...current, slug: saved.slug } : current);
      if (showToast) {
        toast.success(saved.status === 'Published' ? t("Changes saved") : targetId ? t("Draft saved") : t("Draft created"));
      }
      if (!id && navigateAfterSave) navigate(`/blog/admin/${saved.id}`, { replace: true });
      return saved;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Save failed"));
      return null;
    } finally {
      setSaving(false);
    }
  };

  const repurpose = async () => {
    if (!token) return;
    const saved = await save(false, false);
    const targetId = saved?.id;
    if (!targetId) return;

    setRepurposing(true);
    try {
      const result = await blogApi.repurpose(targetId, token, form.contentMarkdown);
      setForm((prev) => ({
        ...prev,
        linkedInCopy: result.linkedInCopy,
        xCopy: result.xCopy,
        imageUrls: result.suggestedImageUrl ? appendUniqueUrls(prev.imageUrls, [result.suggestedImageUrl]) : prev.imageUrls,
      }));
      setPost((prev) => prev ? { ...prev, linkedInCopy: result.linkedInCopy, xCopy: result.xCopy } : prev);
      setImageRationale(result.imageRationale);
      toast.success(t("Social copy ready to review"));
      if (!id) navigate(`/blog/admin/${targetId}`, { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Repurpose failed"));
    } finally {
      setRepurposing(false);
    }
  };

  const publish = async () => {
    if (!token) return;
    setPublishing(true);
    setPublishResult(null);
    try {
      const saved = await save(false, false);
      if (!saved) return;
      const result = await blogApi.publish(saved.id, token, {
        dispatchToBuffer: dispatchBuffer,
        bufferPublishNow,
        includeArticleLink,
        createNewSocialPosts,
        dispatchToDevTo: dispatchDevTo,
        linkedInCopyOverride: form.linkedInCopy,
        xCopyOverride: form.xCopy,
      });
      loadedPostIdRef.current = result.post.id;
      setPost(result.post);
      setPublishResult(result);
      setCreateNewSocialPosts(false);
      if ((dispatchBuffer && !result.bufferDispatched) || (dispatchDevTo && !result.devToDispatched)) {
        toast.warning(result.message || t("Article published; some social posts could not be submitted."));
      } else {
        toast.success(result.message || t("Article published"));
      }
      if (!id) navigate(`/blog/admin/${result.post.id}`, { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Publish failed"));
    } finally {
      setPublishing(false);
    }
  };

  const unpublish = async () => {
    if (!token || !id) return;
    setUnpublishing(true);
    try {
      const updated = await blogApi.unpublish(id, token);
      setPost(updated);
      setPublishResult(null);
      toast.success(t("Post moved back to draft"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Unpublish failed"));
    } finally {
      setUnpublishing(false);
    }
  };

  const remove = async () => {
    if (!token || !id) return;
    if (!window.confirm(t("Delete this post permanently?"))) return;
    try {
      await blogApi.remove(id, token);
      toast.success(t("Post deleted"));
      navigate('/blog');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Delete failed"));
    }
  };

  if (isLoading) {
    return (
      <BlogShell title={t("Admin Editor")}>
        <p className={theme.muted}>{t("Checking access…")}</p>
      </BlogShell>
    );
  }

  if (!user) {
    return (
      <BlogShell title={t("Admin Editor")}>
        <div className={`max-w-md rounded-xl border p-6 ${theme.card}`}>
          <h1 className={`text-xl font-semibold ${theme.heading}`}>{t("Sign in to write")}</h1>
          <p className={`mt-2 text-sm ${theme.muted}`}>{t("The editor is only available to the site admin.")}</p>
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className={`mt-5 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium ${theme.ghost}`}
          >
            <LogIn className="h-4 w-4" />
            {t("Sign in")}
          </button>
        </div>
      </BlogShell>
    );
  }

  if (!user.isAdmin) {
    return (
      <BlogShell title={t("Admin Editor")}>
        <p className={theme.muted}>{t("Admin access required.")}</p>
      </BlogShell>
    );
  }

  const fieldClass = `w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none transition-colors focus:border-[#0070f3]/50 ${theme.border}`;
  const labelClass = `mb-1.5 block text-xs font-semibold uppercase tracking-wider ${theme.quiet}`;
  const isPublished = post?.status === 'Published';
  const refreshMetrics = async () => {
    if (!token || !post) return;
    setRefreshingMetrics(true);
    try { setPost(await blogApi.refreshSocialMetrics(post.id, token)); }
    catch (err) { toast.error(err instanceof Error ? err.message : t("Could not refresh publication links and engagement")); }
    finally { setRefreshingMetrics(false); }
  };
  const busy = saving || publishing || repurposing || unpublishing || uploadingImages || refreshingMetrics;
  const canPublish = !busy && Boolean(form.title.trim() && form.contentMarkdown.trim()) && (!id || post?.id === id);
  const articleUrl = post && (!id || post.id === id) && form.slug?.trim() === post.slug ? post.articleUrl : null;
  const socialText = socialPreviewText(form, includeArticleLink ? articleUrl : null);
  const articleLinkNote = !includeArticleLink
    ? t('Automatic article link off. Links in your text are kept.')
    : articleUrl
    ? t('Article link included in this preview.')
    : t('Save to preview the article link. It will be added when publishing.');
  const copyComment = async () => {
    if (!articleUrl) return;
    try {
      await navigator.clipboard.writeText(`Read more @ ${articleUrl}`);
      toast.success(t('Comment copied'));
    } catch {
      toast.error(t('Could not copy comment. Try again.'));
    }
  };

  return (
    <BlogShell title={t("Admin Editor")}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className={`text-2xl font-bold ${theme.heading}`}>{id ? t("Edit post") : t("New post")}</h1>
            {post && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                  isPublished
                    ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-400'
                    : 'border-amber-400/40 bg-amber-400/10 text-amber-400'
                }`}
              >
                {t(post.status)}
              </span>
            )}
          </div>
          <p className={`mt-1 text-sm ${theme.muted}`}>
            {t("Save a draft or publish the article and share it to your connected accounts.")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadMockPost}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${theme.ghost}`}
          >
            <TestTube2 className="h-3.5 w-3.5" />
            {t("Load test post")}
          </button>
          <Link to="/blog" className={`rounded-full border px-3 py-1.5 text-xs font-medium ${theme.ghost}`}>
            {t("View blog")}
          </Link>
          {id && (
            <button
              type="button"
              onClick={remove}
              className="inline-flex items-center gap-1 rounded-full border border-red-400/30 bg-red-500/5 px-3 py-1.5 text-xs font-medium text-red-400 transition-colors hover:border-red-400/50 hover:bg-red-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t("Delete")}
            </button>
          )}
        </div>
      </div>

      <div className="blog-editor-layout grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <div>
            <label className={labelClass}>{t("Title")}</label>
            <input
              className={`${fieldClass} text-lg font-semibold`}
              placeholder={t("Post title")}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>{t("Slug")}</label>
              <input
                className={fieldClass}
                placeholder={t("auto-generated when empty")}
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>{t("Tags")}</label>
              <input
                className={fieldClass}
                placeholder="dotnet, react, devops"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>{t("Excerpt")}</label>
            <textarea
              className={fieldClass}
              rows={2}
              placeholder={t("One or two sentences shown on the index cards")}
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>{t("Post images")}</label>
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDraggingImages(true);
              }}
              onDragLeave={() => setDraggingImages(false)}
              onDrop={handleDrop}
              className={`flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed p-4 text-center transition-colors ${
                draggingImages ? 'border-[#0070f3] bg-[#0070f3]/10' : theme.border
              }`}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp"
                multiple
                className="hidden"
                onChange={handleFileInput}
              />
              {uploadingImages ? <Loader2 className="mb-2 h-6 w-6 animate-spin text-[#0070f3]" /> : <UploadCloud className={`mb-2 h-6 w-6 ${theme.quiet}`} />}
              <p className={`text-sm font-medium ${theme.heading}`}>
                {uploadingImages ? t("Uploading images…") : t("Drop images here or select from machine")}
              </p>
              <p className={`mt-1 text-xs ${theme.quiet}`}>{t("PNG, JPG, GIF, or WebP. Order is the order used in the post and Buffer.")}</p>
            </div>
            {(form.imageUrls?.length ?? 0) > 0 && (
              <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {form.imageUrls?.map((url, index) => (
                  <div key={url} className={`group relative overflow-hidden rounded-xl border ${theme.border}`}>
                    <img
                      src={url}
                      alt=""
                      className="h-28 w-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                    <div className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white">
                      {index + 1}
                    </div>
                    <div className={`flex items-center justify-between gap-1 border-t p-1 ${theme.border}`}>
                      <button
                        type="button"
                        disabled={busy || index === 0}
                        onClick={() => moveImage(index, -1)}
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0070f3] disabled:opacity-40 ${theme.ghost}`}
                        aria-label={t('Move image {index} earlier', { index: index + 1 })}
                        title={t('Move image {index} earlier', { index: index + 1 })}
                      >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={busy || index === (form.imageUrls?.length ?? 0) - 1}
                        onClick={() => moveImage(index, 1)}
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0070f3] disabled:opacity-40 ${theme.ghost}`}
                        aria-label={t('Move image {index} later', { index: index + 1 })}
                        title={t('Move image {index} later', { index: index + 1 })}
                      >
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => removeImage(url)}
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0070f3] disabled:opacity-40 ${theme.ghost}`}
                        aria-label={t("Remove image {index}", { index: index + 1 })}
                        title={t("Remove image {index}", { index: index + 1 })}
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className={`truncate px-2 py-1 text-[10px] ${theme.quiet}`}>{url}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className={labelClass}>{t("Content")}</label>
            <div className={`overflow-hidden rounded-2xl border ${theme.border}`}>
              <MarkdownEditor
                translate={t}
                value={form.contentMarkdown}
                onChange={(value) => setForm({ ...form, contentMarkdown: value })}
                placeholder={t("Write markdown…")}
                minHeight="360px"
                maxHeight="720px"
                renderPreview={content => (
                  <div className="blog-editor-preview">
                    <BlogMarkdown content={content} className="blog-article-prose" />
                  </div>
                )}
              />
            </div>
          </div>
        </div>

        <aside className="blog-editor-sidebar space-y-4">
          <div className={`blog-publish-panel space-y-3 rounded-xl border p-5 ${theme.card}`}>
            <h2 className={`text-sm font-semibold ${theme.heading}`}>{t("Publish")}</h2>
            <label className={`flex cursor-pointer items-center gap-2 text-sm ${theme.muted}`}>
              <input
                type="checkbox"
                checked={dispatchBuffer}
                onChange={(e) => setDispatchBuffer(e.target.checked)}
                className="h-4 w-4 cursor-pointer accent-[#0070f3]"
              />
              {t("Share to LinkedIn / X through Buffer")}
            </label>
            {dispatchBuffer && (
              <label className={`block text-sm ${theme.muted}`}>
                {t("Social publishing")}
                <select
                  aria-label={t("Social publishing")}
                  value={bufferPublishNow ? 'now' : 'queue'}
                  disabled={busy}
                  onChange={(event) => setBufferPublishNow(event.target.value === 'now')}
                  className={`ml-3 rounded-lg border px-3 py-1.5 ${theme.card}`}
                >
                  <option value="now">{t("Publish now")}</option>
                  <option value="queue">{t("Next Buffer queue slot")}</option>
                </select>
              </label>
            )}
            <label className={`flex cursor-pointer items-center gap-2 text-sm ${theme.muted}`}>
              <input
                type="checkbox"
                checked={dispatchDevTo}
                onChange={(e) => setDispatchDevTo(e.target.checked)}
                className="h-4 w-4 cursor-pointer accent-[#0070f3]"
              />
              {t("Cross-post to DEV.to")}
            </label>
            {dispatchBuffer && post?.socialMetrics.some(metric => metric.platform === 'LinkedIn' || metric.platform === 'X') && (
              <label className={`flex items-start gap-2 text-xs ${theme.muted}`}>
                <input type="checkbox" disabled={busy} checked={createNewSocialPosts} onChange={event => setCreateNewSocialPosts(event.target.checked)} className="mt-0.5 accent-[#0070f3]" />
                <span>{t("Create new social publications. Already-sent posts keep their original text and images; this shares the current version again.")}</span>
              </label>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={busy || !form.title.trim() || !form.contentMarkdown.trim()}
                onClick={() => void save()}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${theme.ghost}`}
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? t("Saving…") : isPublished ? t("Save changes") : t("Save draft")}
              </button>
              <button
                type="button"
                disabled={!canPublish}
                onClick={() => void publish()}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-emerald-600 disabled:opacity-50"
              >
                <Rocket className="h-3.5 w-3.5" />
                {publishing ? t("Publishing…") : dispatchBuffer && !bufferPublishNow ? t("Publish & queue") : t("Publish now")}
              </button>
              {isPublished && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void unpublish()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/5 px-4 py-2 text-xs font-semibold text-amber-400 transition-colors hover:border-amber-400/50 hover:bg-amber-400/10 disabled:opacity-50"
                >
                  <ArchiveRestore className="h-3.5 w-3.5" />
                  {unpublishing ? t("Unpublishing…") : t("Unpublish")}
                </button>
              )}
            </div>
            <p className={`text-xs ${theme.quiet}`}>
              {isPublished ? t("This article is live. Unpublish returns it to a private draft.") : t("Saving keeps the article private. Publishing makes it visible on the blog.")}
              {dispatchBuffer && (bufferPublishNow ? t(" Social posts are sent for publishing immediately.") : t(" Social posts wait for your next Buffer queue slot."))}
            </p>
            {dispatchBuffer && !form.linkedInCopy?.trim() && !form.xCopy?.trim() && (
              <p className="text-xs text-amber-400">
                {t("Social copy is empty. Fill LinkedIn or X copy below (or click Suggest) before publishing to share on social media.")}
              </p>
            )}
            {publishResult && <p role="status" className={`rounded-lg border p-3 text-sm ${theme.card}`}>{publishResult.message || t("Article published.")}</p>}
            {post && post.socialMetrics.length > 0 && (
              <div className="space-y-3">
                <SocialProofBadges metrics={post.socialMetrics} />
                <button type="button" onClick={() => void refreshMetrics()} disabled={busy} className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs disabled:opacity-50 ${theme.ghost}`}>
                  <RefreshCw size={13} aria-hidden="true" /> {refreshingMetrics ? t("Refreshing…") : t("Refresh publication links & engagement")}
                </button>
              </div>
            )}
            {isPublished && post && (
              <div className="space-y-1.5">
                {typeof post.viewCount === 'number' && (
                  <p className={`blog-view-count text-xs ${theme.muted}`} aria-label={`${t("Views")}: ${formatViews(post.viewCount)}`}>
                    <Eye size={13} aria-hidden="true" />
                    <span>{formatViews(post.viewCount)}</span>
                  </p>
                )}
                <p className={`text-xs ${theme.quiet}`}>
                  Live at{' '}
                  <Link to={`/blog/${post.slug}`} className="text-[#0070f3]">
                    /blog/{post.slug}
                  </Link>
                </p>
              </div>
            )}
          </div>

          <div className={`space-y-3 rounded-2xl border p-4 backdrop-blur-xl ${theme.card}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className={`text-sm font-semibold ${theme.heading}`}>{t("Social copy")}</h2>
              <button
                type="button"
                disabled={busy || !form.title || !form.contentMarkdown}
                onClick={repurpose}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0070f3] px-3 py-1.5 text-xs font-semibold text-white transition-all hover:bg-[#0060d3] disabled:opacity-50"
              >
                {repurposing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                Suggest LinkedIn & X copy
              </button>
            </div>

            <label className={`flex items-start gap-2 text-sm ${theme.muted}`}>
              <input
                type="checkbox"
                checked={includeArticleLink}
                disabled={busy}
                onChange={event => setIncludeArticleLink(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#0070f3]"
              />
              <span>{t('Include article link in LinkedIn / X posts')}</span>
            </label>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="blog-linkedin-copy" className={`text-xs font-medium ${theme.quiet}`}>LinkedIn</label>
                <CharCounter value={socialText.linkedIn} limit={LINKEDIN_LIMIT} />
              </div>
              <textarea
                id="blog-linkedin-copy"
                className={`mt-1 ${fieldClass}`}
                rows={5}
                placeholder={t("Leave empty to skip LinkedIn")}
                value={form.linkedInCopy}
                onChange={(e) => setForm({ ...form, linkedInCopy: e.target.value })}
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="blog-x-copy" className={`text-xs font-medium ${theme.quiet}`}>X</label>
                <CharCounter value={socialText.x} limit={X_LIMIT} />
              </div>
              <textarea
                id="blog-x-copy"
                className={`mt-1 ${fieldClass}`}
                rows={3}
                placeholder={t("Leave empty to skip X")}
                value={form.xCopy}
                onChange={(e) => setForm({ ...form, xCopy: e.target.value })}
              />
            </div>

            <p className={`text-xs ${theme.quiet}`} role="status">
              {!includeArticleLink
                ? t('Previews and counts exclude the automatic article link. Social posts use plain text.')
                : articleUrl
                ? t('Previews and counts include the article link. Social posts use plain text.')
                : t('Save the draft to confirm its article link. Previews and counts do not include the link yet.')}
            </p>
            {(socialText.linkedIn.length > LINKEDIN_LIMIT || socialText.x.length > X_LIMIT) && (
              <p className="text-xs text-red-400" role="status">
                {t('Shorten social copy that exceeds its limit. The article can still be published; over-limit social posts will not be sent.')}
              </p>
            )}
            <div className="space-y-2">
              <button
                type="button"
                disabled={!articleUrl}
                onClick={() => void copyComment()}
                className={`rounded-md border px-3 py-1.5 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${theme.ghost}`}
              >
                {t('Copy comment')}
              </button>
              <p className={`text-xs ${theme.quiet}`}>
                {t('Add the copied comment manually. The checkbox controls links added to the main posts.')}
              </p>
            </div>

            {imageRationale && <p className={`text-[11px] ${theme.quiet}`}>{imageRationale}</p>}

            {form.title.trim() && (
              <div className="space-y-3 border-t border-white/5 pt-3">
                <h3 className={`text-xs font-semibold uppercase tracking-wider ${theme.quiet}`}>{t("Previews")}</h3>
                <SocialPreview
                  platform="LinkedIn"
                  copy={socialText.linkedIn}
                  imageUrls={form.imageUrls}
                  authorName={user?.name ?? t("You")}
                  articleLinkNote={articleLinkNote}
                />
                <SocialPreview
                  platform="X"
                  copy={socialText.x}
                  imageUrls={form.imageUrls}
                  authorName={user?.name ?? t("You")}
                  articleLinkNote={articleLinkNote}
                />
              </div>
            )}
          </div>

        </aside>
      </div>
    </BlogShell>
  );
}
