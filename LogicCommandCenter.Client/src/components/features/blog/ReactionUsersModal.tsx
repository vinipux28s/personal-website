import { recordExploration } from '../../../lib/exploration';
import { useBlogCopy } from '../../../i18n/blog-copy';
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { blogApi } from '../../../api/blog';
import type { BlogReactionKind, BlogReactionUser } from '../../../types/blog';
import { useBlogTheme } from './BlogShell';
import { useLiquidGlassRef } from '../../../hooks/useLiquidGlass';

export function ReactionUsersModal({
  open,
  onClose,
  postId,
  commentId,
  kind,
}: {
  open: boolean;
  onClose: () => void;
  postId?: string;
  commentId?: string;
  kind: BlogReactionKind;
}) {
  const theme = useBlogTheme();
  const { t } = useBlogCopy();
  const [users, setUsers] = useState<BlogReactionUser[]>([]);
  const [loading, setLoading] = useState(false);
  const modalGlassRef = useLiquidGlassRef<HTMLDivElement>({
    material: 'regular',
    refraction: 16,
    dispersion: 0.08,
    blur: 1,
    interactive: false,
  }, open);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    blogApi
      .reactionUsers({ postId, commentId, kind })
      .then((data) => {
        if (!cancelled) { setUsers(data); recordExploration('article.reactions'); }
      })
      .catch(() => {
        if (!cancelled) setUsers([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, postId, commentId, kind]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        ref={modalGlassRef}
        className={`liquid-glass-modal w-full max-w-sm rounded-3xl border p-5 ${theme.heading}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className={`text-sm font-semibold ${theme.heading}`}>{t('{reaction} reactions', { reaction: t(kind) })}</h3>
          <button type="button" onClick={onClose} className="liquid-glass-pill flex h-8 w-8 items-center justify-center rounded-full">
            <X className="h-4 w-4" />
          </button>
        </div>
        {loading ? (
          <p className={`text-sm ${theme.muted}`}>{t("Loading…")}</p>
        ) : users.length === 0 ? (
          <p className={`text-sm ${theme.muted}`}>{t("No registered users yet.")}</p>
        ) : (
          <ul className="max-h-72 space-y-2 overflow-y-auto">
            {users.map((u) => (
              <li key={`${u.id}-${u.kind}`} className="flex items-center gap-3">
                {u.avatarUrl ? (
                  <img src={u.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0070f3]/20 text-xs font-semibold text-[#0070f3]">
                    {u.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <span className={`text-sm ${theme.heading}`}>{u.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
