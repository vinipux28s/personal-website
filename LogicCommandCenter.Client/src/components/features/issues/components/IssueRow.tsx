/**
 * IssueRow - Single issue row component for the issue list table
 * Extracted for reuse and clean decomposition
 * Matches GitHub's exact issue row layout with:
 * - Checkbox, status icon, title link, labels, metadata, reactions/comments
 */
import { Avatar, Checkbox } from '@primer/react';
import { IssueOpenedIcon, IssueClosedIcon, CommentIcon, PinIcon } from '@primer/octicons-react';
import type { Comment } from '../../../../types/guestbook';
import { LabelBadge } from './LabelBadge';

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

  return (
    <div
      style={{
        borderBottom: '1px solid var(--borderColor-default)',
        backgroundColor: isSelected ? 'var(--bgColor-canvas-subtle)' : 'var(--bgColor-canvas-default)',
        transition: 'background-color 0.1s',
      }}
      onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.backgroundColor = 'var(--bgColor-canvas-subtle)'; }}
      onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.backgroundColor = 'var(--bgColor-canvas-default)'; }}
    >
      <div style={{ display: 'flex', gap: '12px', padding: '8px 16px', alignItems: 'flex-start' }}>
        {/* Checkbox */}
        <div style={{ flexShrink: 0, paddingTop: '4px' }}>
          <Checkbox
            checked={isSelected}
            onChange={(e) => onSelect(issue.id, e.target.checked)}
            onClick={(e) => e.stopPropagation()}
          />
        </div>

        {/* Status Icon */}
        <div style={{ flexShrink: 0, paddingTop: '4px' }}>
          {isOpen ? (
            <IssueOpenedIcon size={16} fill="#3fb950" />
          ) : (
            <IssueClosedIcon size={16} fill="#a371f7" />
          )}
        </div>

        {/* Content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Title Row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
            <button
              onClick={() => onClick(issue.id)}
              style={{
                fontSize: '16px', fontWeight: 600, color: 'var(--fgColor-default)',
                background: 'none', border: 'none', cursor: 'pointer', padding: 0, textAlign: 'left',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--fgColor-accent)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--fgColor-default)'; }}
            >
              {issue.isPinned && (
                <span style={{ marginRight: '6px', verticalAlign: 'text-bottom', display: 'inline-flex' }}>
                  <PinIcon size={14} fill="#7d8590" />
                </span>
              )}
              {title}
            </button>

            {/* Labels */}
            {issue.labels?.map(label => (
              <LabelBadge
                key={label}
                label={label}
                onClick={onLabelClick ? (e) => { e.stopPropagation(); onLabelClick(label); } : undefined}
              />
            ))}
          </div>

          {/* Metadata Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--fgColor-muted)' }}>
              <span>#{issue.id}</span>
              <span>opened {formatDate(issue.createdAt)} by</span>
              <span
                style={{ cursor: 'pointer' }}
                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--fgColor-accent)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--fgColor-muted)'; }}
              >
                {issue.authorName}
              </span>
            </div>

            {/* Right side: Assignee, Reactions & Comments */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12px', color: 'var(--fgColor-muted)' }}>
              {issue.assignee && (
                <Avatar
                  src={issue.assignee.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(issue.assignee.name)}&background=random`}
                  size={20}
                />
              )}
              {issue.reactions && issue.reactions.length > 0 && (
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {Array.from(new Set(issue.reactions.map(r => r.emoji))).slice(0, 3).map((emoji, i) => (
                    <span key={i}>{emoji}</span>
                  ))}
                  {issue.reactions.length}
                </span>
              )}
              {issue.replies && issue.replies.length > 0 && (
                <span
                  style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--fgColor-accent)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--fgColor-muted)'; }}
                >
                  <CommentIcon size={16} />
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
