import { useRef, useEffect, useState, type ChangeEvent, type DragEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArchiveRestore, Loader2, LogIn, Rocket, Save, Sparkles, TestTube2, Trash2, UploadCloud, X } from 'lucide-react';
import { blogApi } from '../../../api/blog';
import { useAuth } from '../../../context/AuthContext';
import type { BlogPostDetail, CreateBlogPostPayload } from '../../../types/blog';
import { MarkdownEditor } from '../issues/MarkdownEditor';
import { BlogShell, useBlogTheme } from './BlogShell';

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
  linkedInCopy: 'Testing the blog editor with structured post images, markdown preview, and the publish workflow.',
  xCopy: 'Testing structured post images in the blog editor.',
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
}: {
  platform: 'LinkedIn' | 'X';
  copy: string;
  imageUrls?: string[];
  authorName: string;
}) {
  const theme = useBlogTheme();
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
          <div className={`text-[10px] ${theme.quiet}`}>{platform === 'LinkedIn' ? 'Post preview' : 'Post preview · now'}</div>
        </div>
      </div>
      <p className={`whitespace-pre-wrap px-3 pb-3 text-[13px] leading-relaxed ${theme.muted}`}>{copy}</p>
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
  const { user, token, isLoading, openAuthModal } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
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
  const [dispatchDevTo, setDispatchDevTo] = useState(false);
  const [imageRationale, setImageRationale] = useState<string | null>(null);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (!user.isAdmin) {
      toast.error('Admin access required');
      navigate('/blog');
    }
  }, [user, isLoading, openAuthModal, navigate]);

  useEffect(() => {
    if (!id || !token || !user?.isAdmin) return;
    blogApi
      .getById(id, token)
      .then((data) => {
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
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load post'));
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
    toast.success('Mock test post loaded');
  };

  const uploadImages = async (files: File[]) => {
    if (!token || files.length === 0) return;
    setUploadingImages(true);
    try {
      const result = await blogApi.uploadImages(files, token);
      const urls = result.images.map((image) => image.url);
      setForm((prev) => ({ ...prev, imageUrls: appendUniqueUrls(prev.imageUrls, urls) }));
      toast.success(`Uploaded ${result.images.length} image${result.images.length === 1 ? '' : 's'}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Image upload failed');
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

  const save = async (): Promise<BlogPostDetail | null> => {
    if (!token) return null;
    setSaving(true);
    try {
      const payload: CreateBlogPostPayload = {
        ...form,
        tags: parseTags(),
        imageUrls: form.imageUrls ?? [],
      };
      const saved = id
        ? await blogApi.update(id, payload, token)
        : await blogApi.create(payload, token);
      setPost(saved);
      toast.success(id ? 'Draft saved' : 'Draft created');
      if (!id) navigate(`/blog/admin/${saved.id}`, { replace: true });
      return saved;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const repurpose = async () => {
    if (!token) return;
    let targetId = id ?? post?.id;
    if (!targetId) {
      const saved = await save();
      targetId = saved?.id;
    } else {
      await save();
    }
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
      setImageRationale(result.imageRationale);
      toast.success('Groq generated social drafts');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Repurpose failed');
    } finally {
      setRepurposing(false);
    }
  };

  const publish = async () => {
    if (!token) return;
    const saved = await save();
    const targetId = saved?.id ?? id;
    if (!targetId) return;

    setPublishing(true);
    try {
      const result = await blogApi.publish(targetId, token, {
        dispatchToBuffer: dispatchBuffer,
        dispatchToDevTo: dispatchDevTo,
        linkedInCopyOverride: form.linkedInCopy,
        xCopyOverride: form.xCopy,
      });
      setPost(result.post);
      toast.success(result.message || 'Published');
      navigate(`/blog/${result.post.slug}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Publish failed');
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
      toast.success('Post moved back to draft');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unpublish failed');
    } finally {
      setUnpublishing(false);
    }
  };

  const remove = async () => {
    if (!token || !id) return;
    if (!window.confirm('Delete this post permanently?')) return;
    try {
      await blogApi.remove(id, token);
      toast.success('Post deleted');
      navigate('/blog');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  if (isLoading) {
    return (
      <BlogShell title="Admin Editor">
        <p className={theme.muted}>Checking access…</p>
      </BlogShell>
    );
  }

  if (!user) {
    return (
      <BlogShell title="Admin Editor">
        <div className={`max-w-md rounded-xl border p-6 ${theme.card}`}>
          <h1 className={`text-xl font-semibold ${theme.heading}`}>Sign in to write</h1>
          <p className={`mt-2 text-sm ${theme.muted}`}>The editor is only available to the site admin.</p>
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className={`mt-5 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium ${theme.ghost}`}
          >
            <LogIn className="h-4 w-4" />
            Sign in
          </button>
        </div>
      </BlogShell>
    );
  }

  if (!user.isAdmin) {
    return (
      <BlogShell title="Admin Editor">
        <p className={theme.muted}>Admin access required.</p>
      </BlogShell>
    );
  }

  const fieldClass = `w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none transition-colors focus:border-[#0070f3]/50 ${theme.border}`;
  const labelClass = `mb-1.5 block text-xs font-semibold uppercase tracking-wider ${theme.quiet}`;
  const isPublished = post?.status === 'Published';

  return (
    <BlogShell title="Admin Editor">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className={`text-2xl font-bold ${theme.heading}`}>{id ? 'Edit post' : 'New post'}</h1>
            {post && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                  isPublished
                    ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-400'
                    : 'border-amber-400/40 bg-amber-400/10 text-amber-400'
                }`}
              >
                {post.status}
              </span>
            )}
          </div>
          <p className={`mt-1 text-sm ${theme.muted}`}>
            Draft locally, generate social copy with Groq, then publish + Buffer dispatch.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadMockPost}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${theme.ghost}`}
          >
            <TestTube2 className="h-3.5 w-3.5" />
            Load test post
          </button>
          <Link to="/blog" className={`rounded-full border px-3 py-1.5 text-xs font-medium ${theme.ghost}`}>
            View blog
          </Link>
          {id && (
            <button
              type="button"
              onClick={remove}
              className="inline-flex items-center gap-1 rounded-full border border-red-400/30 bg-red-500/5 px-3 py-1.5 text-xs font-medium text-red-400 transition-colors hover:border-red-400/50 hover:bg-red-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <div>
            <label className={labelClass}>Title</label>
            <input
              className={`${fieldClass} text-lg font-semibold`}
              placeholder="Post title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Slug</label>
              <input
                className={fieldClass}
                placeholder="auto-generated when empty"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Tags</label>
              <input
                className={fieldClass}
                placeholder="dotnet, react, devops"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Excerpt</label>
            <textarea
              className={fieldClass}
              rows={2}
              placeholder="One or two sentences shown on the index cards"
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Post images</label>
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
                {uploadingImages ? 'Uploading images…' : 'Drop images here or select from machine'}
              </p>
              <p className={`mt-1 text-xs ${theme.quiet}`}>PNG, JPG, GIF, or WebP. Order is the order used in the post and Buffer.</p>
            </div>
            {(form.imageUrls?.length ?? 0) > 0 && (
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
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
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        removeImage(url);
                      }}
                      className="absolute right-2 top-2 rounded-full bg-black/70 p-1 text-white opacity-0 transition-opacity hover:bg-red-500 group-hover:opacity-100"
                      aria-label={`Remove image ${index + 1}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    <div className={`truncate px-2 py-1 text-[10px] ${theme.quiet}`}>{url}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className={labelClass}>Content</label>
            <div className={`overflow-hidden rounded-2xl border ${theme.border}`}>
              <MarkdownEditor
                value={form.contentMarkdown}
                onChange={(value) => setForm({ ...form, contentMarkdown: value })}
                placeholder="Write markdown…"
                minHeight="360px"
                maxHeight="720px"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className={`space-y-3 rounded-2xl border p-4 backdrop-blur-xl ${theme.card}`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className={`text-sm font-semibold ${theme.heading}`}>Social drafts</h2>
              <button
                type="button"
                disabled={repurposing || !form.title || !form.contentMarkdown}
                onClick={repurpose}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0070f3] px-3 py-1.5 text-xs font-semibold text-white transition-all hover:bg-[#0060d3] disabled:opacity-50"
              >
                {repurposing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                Groq repurpose
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className={`text-xs font-medium ${theme.quiet}`}>LinkedIn</label>
                <CharCounter value={form.linkedInCopy ?? ''} limit={LINKEDIN_LIMIT} />
              </div>
              <textarea
                className={`mt-1 ${fieldClass}`}
                rows={5}
                value={form.linkedInCopy}
                onChange={(e) => setForm({ ...form, linkedInCopy: e.target.value })}
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className={`text-xs font-medium ${theme.quiet}`}>X</label>
                <CharCounter value={form.xCopy ?? ''} limit={X_LIMIT} />
              </div>
              <textarea
                className={`mt-1 ${fieldClass}`}
                rows={3}
                value={form.xCopy}
                onChange={(e) => setForm({ ...form, xCopy: e.target.value })}
              />
            </div>

            {imageRationale && <p className={`text-[11px] ${theme.quiet}`}>{imageRationale}</p>}

            {(form.linkedInCopy || form.xCopy) && (
              <div className="space-y-3 border-t border-white/5 pt-3">
                <h3 className={`text-xs font-semibold uppercase tracking-wider ${theme.quiet}`}>Previews</h3>
                <SocialPreview
                  platform="LinkedIn"
                  copy={form.linkedInCopy ?? ''}
                  imageUrls={form.imageUrls}
                  authorName={user?.name ?? 'You'}
                />
                <SocialPreview
                  platform="X"
                  copy={form.xCopy ?? ''}
                  imageUrls={form.imageUrls}
                  authorName={user?.name ?? 'You'}
                />
              </div>
            )}
          </div>

          <div className={`space-y-3 rounded-2xl border p-4 backdrop-blur-xl ${theme.card}`}>
            <h2 className={`text-sm font-semibold ${theme.heading}`}>Publish</h2>
            <label className={`flex cursor-pointer items-center gap-2 text-sm ${theme.muted}`}>
              <input
                type="checkbox"
                checked={dispatchBuffer}
                onChange={(e) => setDispatchBuffer(e.target.checked)}
                className="h-4 w-4 cursor-pointer accent-[#0070f3]"
              />
              Dispatch to Buffer (LinkedIn + X)
            </label>
            <label className={`flex cursor-pointer items-center gap-2 text-sm ${theme.muted}`}>
              <input
                type="checkbox"
                checked={dispatchDevTo}
                onChange={(e) => setDispatchDevTo(e.target.checked)}
                className="h-4 w-4 cursor-pointer accent-[#0070f3]"
              />
              Cross-post to DEV.to
            </label>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => void save()}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${theme.ghost}`}
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving…' : 'Save draft'}
              </button>
              <button
                type="button"
                disabled={publishing}
                onClick={() => void publish()}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-emerald-600 disabled:opacity-50"
              >
                <Rocket className="h-3.5 w-3.5" />
                {publishing ? 'Publishing…' : 'Publish & dispatch'}
              </button>
              {isPublished && (
                <button
                  type="button"
                  disabled={unpublishing}
                  onClick={() => void unpublish()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/5 px-4 py-2 text-xs font-semibold text-amber-400 transition-colors hover:border-amber-400/50 hover:bg-amber-400/10 disabled:opacity-50"
                >
                  <ArchiveRestore className="h-3.5 w-3.5" />
                  {unpublishing ? 'Unpublishing…' : 'Unpublish'}
                </button>
              )}
            </div>
            {isPublished && post && (
              <p className={`text-xs ${theme.quiet}`}>
                Live at{' '}
                <Link to={`/blog/${post.slug}`} className="text-[#0070f3]">
                  /blog/{post.slug}
                </Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </BlogShell>
  );
}
