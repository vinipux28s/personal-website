import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Loader2, Sparkles, Trash2 } from 'lucide-react';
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

  const fieldClass = `w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[#0070f3]/50 ${theme.border}`;

  return (
    <BlogShell title="Admin Editor">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-bold ${theme.heading}`}>
            {id ? 'Edit post' : 'New post'}
          </h1>
          <p className={`text-sm ${theme.muted}`}>
            Draft locally, generate social copy with Groq, then publish + Buffer dispatch.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/blog" className={`rounded-full border px-3 py-1.5 text-xs font-medium ${theme.ghost}`}>
            View blog
          </Link>
          {id && (
            <button type="button" onClick={remove} className="inline-flex items-center gap-1 rounded-full border border-red-400/30 px-3 py-1.5 text-xs font-medium text-red-400">
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <input
            className={`${fieldClass} text-lg font-semibold`}
            placeholder="Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              className={fieldClass}
              placeholder="Slug (optional)"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
            />
            <input
              className={fieldClass}
              placeholder="Tags (comma separated)"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
            />
          </div>
          <textarea
            className={fieldClass}
            rows={2}
            placeholder="Excerpt"
            value={form.excerpt}
            onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
          />
          <input
            className={fieldClass}
            placeholder="Cover image URL"
            value={form.coverImageUrl}
            onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })}
          />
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

        <div className="space-y-4">
          <div className={`rounded-2xl border p-4 space-y-3 ${theme.card}`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className={`text-sm font-semibold ${theme.heading}`}>Social drafts</h2>
              <button
                type="button"
                disabled={repurposing || !form.title || !form.contentMarkdown}
                onClick={repurpose}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0070f3] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                {repurposing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                Groq repurpose
              </button>
            </div>
            <label className={`block text-xs ${theme.quiet}`}>LinkedIn</label>
            <textarea
              className={fieldClass}
              rows={5}
              value={form.linkedInCopy}
              onChange={(e) => setForm({ ...form, linkedInCopy: e.target.value })}
            />
            <label className={`block text-xs ${theme.quiet}`}>X</label>
            <textarea
              className={fieldClass}
              rows={3}
              value={form.xCopy}
              onChange={(e) => setForm({ ...form, xCopy: e.target.value })}
            />
            <label className={`block text-xs ${theme.quiet}`}>Social image URL</label>
            <input
              className={fieldClass}
              value={form.socialImageUrl}
              onChange={(e) => setForm({ ...form, socialImageUrl: e.target.value })}
            />
            {form.socialImageUrl && (
              <img src={form.socialImageUrl} alt="Social preview" className="mt-2 max-h-40 w-full rounded-xl object-cover" />
            )}
            {imageRationale && <p className={`text-[11px] ${theme.quiet}`}>{imageRationale}</p>}
          </div>

          <div className={`rounded-2xl border p-4 space-y-3 ${theme.card}`}>
            <h2 className={`text-sm font-semibold ${theme.heading}`}>Publish</h2>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={dispatchBuffer} onChange={(e) => setDispatchBuffer(e.target.checked)} />
              Dispatch to Buffer (LinkedIn + X)
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={dispatchDevTo} onChange={(e) => setDispatchDevTo(e.target.checked)} />
              Cross-post to DEV.to
            </label>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => void save()}
                className={`rounded-full border px-4 py-2 text-xs font-semibold ${theme.ghost}`}
              >
                {saving ? 'Saving…' : 'Save draft'}
              </button>
              <button
                type="button"
                disabled={publishing}
                onClick={() => void publish()}
                className="rounded-full bg-emerald-500 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {publishing ? 'Publishing…' : 'Publish & dispatch'}
              </button>
            </div>
            {post?.status === 'Published' && (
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
