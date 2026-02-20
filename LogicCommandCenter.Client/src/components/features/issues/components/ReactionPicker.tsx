/**
 * ReactionPicker - GitHub-style emoji reaction picker
 * Shows a floating panel with common reaction emojis
 */
import { useState, useRef, useEffect } from 'react';
import { SmileyIcon } from '@primer/octicons-react';

interface ReactionPickerProps {
  onReact: (emoji: string) => void;
  existingReactions?: { emoji: string; count: number; hasReacted: boolean }[];
  compact?: boolean;
}

const REACTION_EMOJIS = ['👍', '👎', '😄', '🎉', '😕', '❤️', '🚀', '👀'];

export function ReactionPicker({ onReact, existingReactions = [], compact = false }: ReactionPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen]);

  return (
    <div ref={pickerRef} style={{ position: 'relative', display: 'inline-flex' }}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: 'flex', alignItems: 'center', gap: '4px',
          padding: compact ? '2px 6px' : '4px 8px',
          borderRadius: '20px',
          border: '1px solid var(--borderColor-default)',
          backgroundColor: 'var(--bgColor-canvas-default)',
          color: 'var(--fgColor-muted)',
          cursor: 'pointer',
          fontSize: '12px',
          transition: 'all 0.15s',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = 'var(--fgColor-muted)';
          e.currentTarget.style.color = 'var(--fgColor-default)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = 'var(--borderColor-default)';
          e.currentTarget.style.color = 'var(--fgColor-muted)';
        }}
      >
        <SmileyIcon size={compact ? 14 : 16} />
        {!compact && '+'}
      </button>

      {/* Existing Reactions */}
      {existingReactions.length > 0 && (
        <div style={{ display: 'flex', gap: '4px', marginLeft: '4px', flexWrap: 'wrap' }}>
          {existingReactions.map((reaction) => (
            <button
              key={reaction.emoji}
              onClick={() => onReact(reaction.emoji)}
              style={{
                display: 'flex', alignItems: 'center', gap: '4px',
                padding: '2px 8px', borderRadius: '20px',
                border: `1px solid ${reaction.hasReacted ? '#1f6feb' : 'var(--borderColor-default)'}`,
                backgroundColor: reaction.hasReacted ? 'rgba(31, 111, 235, 0.1)' : 'var(--bgColor-canvas-default)',
                color: 'var(--fgColor-default)',
                cursor: 'pointer', fontSize: '12px',
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bgColor-canvas-subtle)'; }}
              onMouseLeave={(e) => { 
                e.currentTarget.style.backgroundColor = reaction.hasReacted ? 'rgba(31, 111, 235, 0.1)' : 'var(--bgColor-canvas-default)';
              }}
            >
              <span>{reaction.emoji}</span>
              <span style={{ fontWeight: 500, color: reaction.hasReacted ? '#58a6ff' : 'var(--fgColor-muted)' }}>
                {reaction.count}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Emoji Picker Dropdown */}
      {isOpen && (
        <div style={{
          position: 'absolute',
          bottom: '100%',
          left: 0,
          marginBottom: '4px',
          padding: '8px',
          backgroundColor: 'var(--bgColor-canvas-default)',
          border: '1px solid var(--borderColor-default)',
          borderRadius: '6px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '4px',
          zIndex: 100,
          minWidth: '160px',
        }}>
          {REACTION_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => { onReact(emoji); setIsOpen(false); }}
              style={{
                padding: '6px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: 'transparent',
                cursor: 'pointer',
                fontSize: '20px',
                lineHeight: 1,
                transition: 'background-color 0.1s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bgColor-canvas-subtle)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
