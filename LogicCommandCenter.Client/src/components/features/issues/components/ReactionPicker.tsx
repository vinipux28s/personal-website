import { useState, useRef, useEffect } from 'react';
import { SmilePlus } from 'lucide-react';

interface ReactionPickerProps {
  onReact: (emoji: string) => void;
  existingReactions?: { emoji: string; count: number; hasReacted: boolean }[];
  compact?: boolean;
}

const REACTION_EMOJIS = ['👍', '🎯', '🔥', '🚀', '💡', '👏', '🤝', '👀'];

export function ReactionPicker({ onReact, existingReactions = [], compact = false }: ReactionPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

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
    <div ref={pickerRef} className="relative inline-flex flex-wrap items-center gap-1.5">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 text-white/50 transition-colors hover:border-[#0070f3]/25 hover:bg-white/10 hover:text-white/80 ${compact ? 'px-2 py-0.5' : 'px-2.5 py-1'} text-xs font-medium`}
      >
        <SmilePlus className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
        {!compact && '+'}
      </button>

      {existingReactions.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {existingReactions.map((reaction) => (
            <button
              key={reaction.emoji}
              onClick={() => onReact(reaction.emoji)}
              className={`flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs transition-colors ${
                reaction.hasReacted
                  ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-400'
                  : 'border-white/10 bg-white/5 text-white/70 hover:border-[#0070f3]/25 hover:bg-white/10'
              }`}
            >
              <span>{reaction.emoji}</span>
              <span className={`font-medium ${reaction.hasReacted ? 'text-cyan-400' : 'text-white/40'}`}>
                {reaction.count}
              </span>
            </button>
          ))}
        </div>
      )}

      {isOpen && (
        <div className="feedback-panel absolute bottom-full left-0 z-[100] mb-2 grid min-w-[180px] grid-cols-4 gap-1 rounded-2xl p-2">
          {REACTION_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => { onReact(emoji); setIsOpen(false); }}
              className="rounded-xl p-1.5 text-xl leading-none transition-colors hover:bg-white/10"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
