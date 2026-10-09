import { useBlogCopy } from '../../../i18n/blog-copy';
import { Flame, Lightbulb, ThumbsUp } from 'lucide-react';
import type { BlogReactionKind, BlogReactionSummary } from '../../../types/blog';
import { useBlogTheme } from './BlogShell';

const META: Record<BlogReactionKind, { label: string; Icon: typeof ThumbsUp }> = {
  Like: { label: 'Like', Icon: ThumbsUp },
  Fire: { label: 'Fire', Icon: Flame },
  Insightful: { label: 'Insightful', Icon: Lightbulb },
};

const ALL_KINDS: BlogReactionKind[] = ['Like', 'Fire', 'Insightful'];

export function ReactionBar({
  reactions,
  onToggle,
  onShowUsers,
  floating = false,
  disabled = false,
}: {
  reactions: BlogReactionSummary[];
  onToggle: (kind: BlogReactionKind) => void;
  onShowUsers: (kind: BlogReactionKind) => void;
  floating?: boolean;
  disabled?: boolean;
}) {
  const theme = useBlogTheme();
  const { t } = useBlogCopy();
  const byKind = new Map(reactions.map((r) => [r.kind, r]));

  return (
    <div
      className={`flex ${floating ? 'flex-col' : 'flex-row flex-wrap'} gap-2 ${
        floating
          ? `rounded-2xl border p-2 backdrop-blur-xl ${theme.card}`
          : ''
      }`}
    >
      {ALL_KINDS.map((kind) => {
        const meta = META[kind];
        const summary = byKind.get(kind);
        const count = summary?.count ?? 0;
        const active = summary?.viewerReacted ?? false;
        const Icon = meta.Icon;

        return (
          <div key={kind} className="flex items-center gap-1">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onToggle(kind)}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-all ${
                active
                  ? 'border-[#0070f3]/50 bg-[#0070f3]/15 text-[#0070f3]'
                  : `${theme.ghost}`
              } disabled:opacity-50`}
              title={t(meta.label)}
              aria-label={t(meta.label)}
            >
              <Icon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onShowUsers(kind)}
              className={`min-w-[1.5rem] text-xs tabular-nums ${theme.quiet} hover:text-[#0070f3]`}
              title={t("See who reacted with {reaction}", { reaction: t(meta.label) })}
            >
              {count}
            </button>
          </div>
        );
      })}
    </div>
  );
}
