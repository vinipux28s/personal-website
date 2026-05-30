/**
 * TimelineComment - Single comment in the issue timeline
 * Extracted from IssueDetailPage for reuse
 * Matches GitHub's comment card with:
 * - Author avatar and header, timestamp, OP badge
 * - Markdown body with Write/Preview tabs for editing
 * - Reaction bar, kebab menu for edit/delete
 */
import { useState } from 'react';
import { Avatar, ActionMenu, ActionList } from '@primer/react';
import { KebabHorizontalIcon, SmileyIcon, PencilIcon, TrashIcon } from '@primer/octicons-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ReactionPicker } from './ReactionPicker';
import type { Reaction } from '../../../../types/guestbook';

/** Aggregate flat reaction list into grouped format for ReactionPicker */
function aggregateReactions(reactions: Reaction[], currentUserId?: string) {
  const map = new Map<string, { count: number; hasReacted: boolean }>();
  for (const r of reactions) {
    const existing = map.get(r.emoji) || { count: 0, hasReacted: false };
    existing.count++;
    if (currentUserId && r.userId === currentUserId) existing.hasReacted = true;
    map.set(r.emoji, existing);
  }
  return Array.from(map.entries()).map(([emoji, data]) => ({ emoji, ...data }));
}

interface TimelineCommentProps {
  comment: {
    id: number;
    authorName: string;
    avatarUrl?: string;
    content: string;
    createdAt: string;
    reactions?: Reaction[];
  };
  isOriginalPoster?: boolean;
  isEditable?: boolean;
  onEdit?: (id: number, content: string) => void;
  onDelete?: (id: number) => void;
  onReaction?: (commentId: number, emoji: string) => void;
  currentUserId?: string;
  formatDate: (date: string) => string;
}

export function TimelineComment({
  comment,
  isOriginalPoster = false,
  isEditable = false,
  onEdit,
  onDelete,
  onReaction,
  currentUserId,
  formatDate,
}: TimelineCommentProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [showReactionPicker, setShowReactionPicker] = useState(false);

  const handleSaveEdit = () => {
    if (onEdit && editContent.trim()) {
      onEdit(comment.id, editContent);
      setIsEditing(false);
    }
  };

  const handleCancelEdit = () => {
    setEditContent(comment.content);
    setIsEditing(false);
  };

  return (
    <div style={{ display: 'flex', gap: '16px', width: '100%' }}>
      {/* Avatar */}
      <div style={{ flexShrink: 0 }}>
        <Avatar
          src={comment.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(comment.authorName)}&background=random`}
          size={40}
        />
      </div>

      {/* Card */}
      <div style={{
        flex: 1,
        border: '1px solid var(--borderColor-default)',
        borderRadius: '6px',
        overflow: 'hidden',
        position: 'relative',
      }}>
        {/* Arrow notch */}
        <div style={{
          position: 'absolute', left: '-8px', top: '12px', width: '16px', height: '16px',
          backgroundColor: 'var(--bgColor-canvas-subtle)', borderLeft: '1px solid var(--borderColor-default)',
          borderBottom: '1px solid var(--borderColor-default)', transform: 'rotate(45deg)',
        }} />

        {/* Header */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '8px 16px',
          backgroundColor: 'var(--bgColor-canvas-subtle)',
          borderBottom: '1px solid var(--borderColor-default)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
            <span style={{ fontWeight: 600, color: 'var(--fgColor-default)' }}>{comment.authorName}</span>
            <span style={{ color: 'var(--fgColor-muted)' }}>commented {formatDate(comment.createdAt)}</span>
            {isOriginalPoster && (
              <span style={{
                fontSize: '11px', padding: '0 6px', borderRadius: '12px',
                border: '1px solid var(--borderColor-default)', color: 'var(--fgColor-muted)',
                fontWeight: 500,
              }}>
                Owner
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            {/* Reaction Toggle */}
            <button
              onClick={() => setShowReactionPicker(!showReactionPicker)}
              style={{
                background: 'none', border: 'none', color: 'var(--fgColor-muted)', cursor: 'pointer',
                padding: '4px', borderRadius: '4px', display: 'flex',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--fgColor-accent)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--fgColor-muted)'; }}
            >
              <SmileyIcon size={16} />
            </button>

            {/* Kebab Menu */}
            {isEditable && (
              <ActionMenu>
                <ActionMenu.Button
                  variant="invisible"
                  size="small"
                  aria-label="Comment actions"
                  style={{ padding: '4px', color: 'var(--fgColor-muted)' }}
                >
                  <KebabHorizontalIcon size={16} />
                </ActionMenu.Button>
                <ActionMenu.Overlay>
                  <ActionList>
                    {onEdit && (
                      <ActionList.Item onSelect={() => setIsEditing(true)}>
                        <ActionList.LeadingVisual>
                          <PencilIcon size={16} />
                        </ActionList.LeadingVisual>
                        Edit
                      </ActionList.Item>
                    )}
                    {onDelete && (
                      <ActionList.Item variant="danger" onSelect={() => onDelete(comment.id)}>
                        <ActionList.LeadingVisual>
                          <TrashIcon size={16} />
                        </ActionList.LeadingVisual>
                        Delete
                      </ActionList.Item>
                    )}
                  </ActionList>
                </ActionMenu.Overlay>
              </ActionMenu>
            )}
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '16px' }}>
          {isEditing ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                style={{
                  width: '100%', minHeight: '100px', padding: '8px 12px',
                  backgroundColor: 'var(--bgColor-canvas-default)', color: 'var(--fgColor-default)',
                  border: '1px solid var(--borderColor-default)', borderRadius: '6px',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif',
                  fontSize: '14px', resize: 'vertical',
                }}
              />
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button
                  onClick={handleCancelEdit}
                  style={{
                    padding: '5px 16px', borderRadius: '6px', fontSize: '14px', fontWeight: 500,
                    backgroundColor: 'transparent', color: 'var(--fgColor-default)',
                    border: '1px solid var(--borderColor-default)', cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  style={{
                    padding: '5px 16px', borderRadius: '6px', fontSize: '14px', fontWeight: 500,
                    backgroundColor: 'var(--bgColor-success-emphasis)', color: '#fff',
                    border: 'none', cursor: 'pointer',
                  }}
                >
                  Update comment
                </button>
              </div>
            </div>
          ) : (
            <div className="markdown-body" style={{ fontSize: '14px', lineHeight: 1.5, color: 'var(--fgColor-default)' }}>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {comment.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {/* Reactions */}
        {comment.reactions && comment.reactions.length > 0 && (
          <div style={{ padding: '8px 16px 12px' }}>
            <ReactionPicker
              existingReactions={aggregateReactions(comment.reactions, currentUserId)}
              onReact={(emoji) => onReaction?.(comment.id, emoji)}
            />
          </div>
        )}

        {/* Floating reaction picker */}
        {showReactionPicker && (
          <div style={{ position: 'absolute', top: '40px', right: '16px', zIndex: 10 }}>
            <ReactionPicker
              existingReactions={aggregateReactions(comment.reactions || [], currentUserId)}
              onReact={(emoji) => { onReaction?.(comment.id, emoji); setShowReactionPicker(false); }}
              compact
            />
          </div>
        )}
      </div>
    </div>
  );
}
