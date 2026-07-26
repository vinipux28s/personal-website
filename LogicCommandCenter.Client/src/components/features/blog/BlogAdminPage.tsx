import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArchiveRestore, Loader2, Rocket, Save, Sparkles, Trash2 } from 'lucide-react';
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
  coverImageUrl: '',
  tags: [],
  linkedInCopy: '',
  xCopy: '',
  socialImageUrl: '',
};

const LINKEDIN_LIMIT = 3000;
const X_LIMIT = 280;

function CharCounter({ value, limit }: { value: string; limit: number }) {
  const count = value.length;
  const over = count > limit;
  return (
    <span className={`text-[11px] tabular-nums ${over ? 'font-semibold text-red-400' : 'text-gray-500'}`}>
      {count}/{limit}
    </span>
  );
}

/** Minimal platform-flavored preview of the social copy + image. */
function SocialPreview({
  platform,
  copy,
  imageUrl,
  authorName,
}: {
  platform: 'LinkedIn' | 'X';
  copy: string;
  imageUrl?: string;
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
      {imageUrl && <img src={imageUrl} alt="" className="max-h-48 w-full border-t border-white/5 object-cover" />}
    </div>
  );
}

export function BlogAdminPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const theme = useBlogTheme();
  const { user, token, isLoading, openAuthModal } = useAuth();
  const [form, setForm] = useState<CreateBlogPostPayload>(emptyForm);
  const [tagInput, setTagInput] = useState('');
  const [post, setPost] = useState<BlogPostDetail | null>(null);
  const [saving, setSaving] = useState(false);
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
          coverImageUrl: data.coverImageUrl ?? '',
          tags: data.tags,
          linkedInCopy: data.linkedInCopy ?? '',
          xCopy: data.xCopy ?? '',
          socialImageUrl: data.socialImageUrl ?? '',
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

  const save = async (): Promise<BlogPostDetail | null> => {
    if (!token) return null;
    setSaving(true);
    try {
      const payload: CreateBlogPostPayload = {
        ...form,
        tags: parseTags(),
        coverImageUrl: form.coverImageUrl || undefined,
        socialImageUrl: form.socialImageUrl || undefined,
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
        socialImageUrl: result.suggestedSocialImageUrl,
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

  if (isLoading || !user?.isAdmin) {
    return (
      <BlogShell title="Admin Editor">
        <p className={theme.muted}>Checking access…</p>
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
            <label className={labelClass}>Cover image URL</label>
            <input
              className={fieldClass}
              placeholder="https://…"
              value={form.coverImageUrl}
              onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })}
            />
            {form.coverImageUrl && (
              <img
                src={form.coverImageUrl}
                alt="Cover preview"
                className={`mt-2 max-h-44 w-full rounded-xl border object-cover ${theme.border}`}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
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

            <div>
              <label className={`text-xs font-medium ${theme.quiet}`}>Social image URL</label>
              <input
                className={`mt-1 ${fieldClass}`}
                value={form.socialImageUrl}
                onChange={(e) => setForm({ ...form, socialImageUrl: e.target.value })}
              />
            </div>
            {imageRationale && <p className={`text-[11px] ${theme.quiet}`}>{imageRationale}</p>}

            {(form.linkedInCopy || form.xCopy) && (
              <div className="space-y-3 border-t border-white/5 pt-3">
                <h3 className={`text-xs font-semibold uppercase tracking-wider ${theme.quiet}`}>Previews</h3>
                <SocialPreview
                  platform="LinkedIn"
                  copy={form.linkedInCopy ?? ''}
                  imageUrl={form.socialImageUrl}
                  authorName={user?.name ?? 'You'}
                />
                <SocialPreview
                  platform="X"
                  copy={form.xCopy ?? ''}
                  imageUrl={form.socialImageUrl}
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
