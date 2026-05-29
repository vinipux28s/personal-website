import { CircleDot, CheckCircle2, MessageSquare, Pin } from 'lucide-react';
import type { Comment } from '../../../../types/guestbook';
import { LabelBadge } from './LabelBadge';
import { isAdminAuthor } from '../admin-utils';

interface IssueRowProps {
  issue: Comment;
  isSelected: boolean;
  onSelect: (id: number, selected: boolean) => void;
  onClick: (id: number) => void;
  onLabelClick?: (label: string) => void;
  formatDate: (date: string) => string;
}

export function IssueRow({ issue, isSelected, onSelect, onClick, onLabelClick, formatDate }: IssueRowProps) {
  const isOpen = issue.status === 'open';
  const title = issue.title || issue.content.split('\n')[0]?.replace(/\*\*(.*?)\*\*/g, '$1').replace(/#{1,6}\s/g, '').trim().slice(0, 100) || 'Untitled Issue';
  const authoredByAdmin = isAdminAuthor(issue);

  return (
    <div
      className={`border-b border-white/10 transition-colors ${isSelected ? 'bg-white/5' : 'bg-transparent hover:bg-white/5'}`}
    >
      <div className="flex gap-3 px-4 py-3 items-start">
        {/* Checkbox */}
        <div className="shrink-0 pt-1">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={(e) => onSelect(issue.id, e.target.checked)}
            onClick={(e) => e.stopPropagation()}
            className="rounded border-white/20 bg-white/5 text-cyan-500 focus:ring-cyan-500/50"
          />
        </div>

        {/* Status Icon */}
        <div className="shrink-0 pt-1">
          {isOpen ? (
            <CircleDot className="h-4 w-4 text-green-500" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-purple-500" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Title Row */}
          <div className="mb-1 flex flex-wrap items-start gap-2">
            {issue.isPinned && (
              <span className="mt-[3px] inline-flex shrink-0">
                <Pin className="h-3.5 w-3.5 text-white/40" />
              </span>
            )}
            <button
              onClick={() => onClick(issue.id)}
              className="text-left text-base font-semibold text-white/90 hover:text-cyan-400"
            >
              {title}
            </button>
            {authoredByAdmin && (
              <span className="inline-flex items-center rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-300">
                Admin
              </span>
            )}
            {issue.labels?.map(label => (
              <LabelBadge
                key={label}
                label={label}
                onClick={onLabelClick ? (e) => { e.stopPropagation(); onLabelClick(label); } : undefined}
              />
            ))}
          </div>

          {/* Metadata Row */}
          <div className="flex items-center justify-between flex-wrap gap-2 text-xs text-white/40">
            <div className="flex items-center gap-1.5">
              <span>#{issue.id}</span>
              <span>opened {formatDate(issue.createdAt)} by</span>
              <span className="cursor-pointer hover:text-cyan-400">
                {issue.authorName}
              </span>
            </div>

            {/* Right side */}
            <div className="flex items-center gap-3">
              {issue.assignee && (
                <img
                  src={issue.assignee.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(issue.assignee.name)}&background=random`}
                  className="w-5 h-5 rounded-full"
                  alt="avatar"
                />
              )}
              {issue.reactions && issue.reactions.length > 0 && (
                <span className="flex items-center gap-1">
                  {Array.from(new Set(issue.reactions.map(r => r.emoji))).slice(0, 3).map((emoji, i) => (
                    <span key={i}>{emoji}</span>
                  ))}
                  {issue.reactions.length}
                </span>
              )}
              {issue.replies && issue.replies.length > 0 && (
                <span className="flex items-center gap-1 cursor-pointer hover:text-cyan-400">
                  <MessageSquare className="h-4 w-4" />
                  {issue.replies.length}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
