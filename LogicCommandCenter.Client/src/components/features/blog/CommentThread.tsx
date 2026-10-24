import { recordExploration } from '../../../lib/exploration';
import { useBlogCopy } from '../../../i18n/blog-copy';
import { useState } from 'react';
import { toast } from 'sonner';
import { useBlogAuth } from './BlogViewContext';
import { blogApi } from '../../../api/blog';
import type { BlogComment, BlogReactionKind } from '../../../types/blog';
import { BlogMarkdown } from './BlogMarkdown';
import { ReactionBar } from './ReactionBar';
import { ReactionUsersModal } from './ReactionUsersModal';
import { useBlogTheme } from './BlogShell';

function CommentItem({
  comment,
  postId,
  depth = 0,
  onRefresh,
}: {
  comment: BlogComment;
  postId: string;
  depth?: number;
  onRefresh: () => void;
}) {
  const theme = useBlogTheme();
  const { t, intlLocale } = useBlogCopy();
  const { user, token, openAuthModal } = useBlogAuth();
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [reactions, setReactions] = useState(comment.reactions);
  const [modalKind, setModalKind] = useState<BlogReactionKind | null>(null);
  const [busy, setBusy] = useState(false);

  const toggle = async (kind: BlogReactionKind) => {
    if (!token) {
      openAuthModal('login');
      return;
    }
    try {
      const next = await blogApi.toggleReaction(token, kind, { commentId: comment.id });
      setReactions(next); recordExploration('community.react');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Reaction failed"));
    }
  };

  const submitReply = async () => {
    if (!token || !replyText.trim()) return;
    setBusy(true);
    try {
      await blogApi.addComment(postId, replyText.trim(), token, comment.id); recordExploration('community.reply');
      setReplyText('');
      setReplyOpen(false);
      onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Reply failed"));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!token) return;
    try {
      await blogApi.deleteComment(comment.id, token); recordExploration('community.manage');
      onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Delete failed"));
    }
  };

  return (
    <div className={depth > 0 ? 'ml-4 border-l border-white/10 pl-4 sm:ml-6' : ''}>
      <div className={`rounded-xl border p-4 ${theme.card}`}>
        <div className="mb-2 flex items-center gap-2">
          {comment.author.avatarUrl ? (
            <img src={comment.author.avatarUrl} alt="" className="h-7 w-7 rounded-full object-cover" />
          ) : (
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0070f3]/20 text-[10px] font-semibold text-[#0070f3]">
              {comment.author.name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <span className={`text-sm font-medium ${theme.heading}`}>{comment.author.name}</span>
          <span className={`text-[11px] ${theme.quiet}`}>
            {new Date(comment.createdAt).toLocaleDateString(intlLocale)}
          </span>
        </div>
        {comment.isDeleted ? (
          <p className={`text-sm italic ${theme.quiet}`}>{t("Comment deleted")}</p>
        ) : (
          <BlogMarkdown content={comment.content} className="text-sm" />
        )}
        {!comment.isDeleted && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <ReactionBar
              reactions={reactions}
              onToggle={toggle}
              onShowUsers={(kind) => setModalKind(kind)}
            />
            <button
              type="button"
              onClick={() => (token ? setReplyOpen((v) => !v) : openAuthModal('login'))}
              className={`text-xs font-medium ${theme.muted} hover:text-[#0070f3]`}
            >
              {t("Reply")}
            </button>
            {(user?.isAdmin || user?.id === comment.author.id) && (
              <button type="button" onClick={remove} className="text-xs font-medium text-red-400/80 hover:text-red-400">
                {t("Delete")}
              </button>
            )}
          </div>
        )}
        {replyOpen && (
          <div className="mt-3 space-y-2">
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              rows={3}
              className={`w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[#0070f3]/50 ${theme.border}`}
              placeholder={t("Write a reply…")}
            />
            <button
              type="button"
              disabled={busy || !replyText.trim()}
              onClick={submitReply}
              className="rounded-full bg-[#0070f3] px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {t("Post reply")}
            </button>
          </div>
        )}
      </div>
      {comment.replies?.length > 0 && (
        <div className="mt-3 space-y-3">
          {comment.replies.map((reply) => (
            <CommentItem key={reply.id} comment={reply} postId={postId} depth={depth + 1} onRefresh={onRefresh} />
          ))}
        </div>
      )}
      {modalKind && (
        <ReactionUsersModal
          open
          kind={modalKind}
          commentId={comment.id}
          onClose={() => setModalKind(null)}
        />
      )}
    </div>
  );
}

export function CommentThread({
  postId,
  comments,
  onRefresh,
}: {
  postId: string;
  comments: BlogComment[];
  onRefresh: () => void;
}) {
  const theme = useBlogTheme();
  const { t } = useBlogCopy();
  const { token, openAuthModal } = useBlogAuth();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!token) {
      openAuthModal('login');
      return;
    }
    if (!text.trim()) return;
    setBusy(true);
    try {
      await blogApi.addComment(postId, text.trim(), token); recordExploration('community.comment');
      setText('');
      onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Comment failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4">
      <h2 className={`text-lg font-semibold ${theme.heading}`}>{t("Discussion")}</h2>
      <div className={`rounded-2xl border p-4 ${theme.card}`}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          className={`w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[#0070f3]/50 ${theme.border}`}
          placeholder={token ? t("Share a thought…") : t("Sign in to comment")}
          disabled={!token}
        />
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            disabled={busy || (Boolean(token) && !text.trim())}
            onClick={submit}
            className="rounded-full bg-[#0070f3] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {token ? t("Comment") : t("Sign in to comment")}
          </button>
        </div>
      </div>
      <div className="space-y-3">
        {comments.length === 0 ? (
          <p className={`text-sm ${theme.muted}`}>{t("No comments yet. Start the thread.")}</p>
        ) : (
          comments.map((c) => <CommentItem key={c.id} comment={c} postId={postId} onRefresh={onRefresh} />)
        )}
      </div>
    </section>
  );
}
