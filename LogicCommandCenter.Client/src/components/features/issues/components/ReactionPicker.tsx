import { useState, useRef, useEffect } from 'react';
import { SmilePlus } from 'lucide-react';

interface ReactionPickerProps {
  onReact: (emoji: string) => void;
  existingReactions?: { emoji: string; count: number; hasReacted: boolean }[];
  compact?: boolean;
}

const REACTION_EMOJIS = ['??', '??', '??', '??', '??', '??', '??', '??'];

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
    <div ref={pickerRef} className="relative inline-flex items-center gap-1.5 flex-wrap">
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 text-white/50 hover:bg-white/10 hover:text-white/80 transition-colors ${compact ? 'px-2 py-0.5' : 'px-2.5 py-1'} text-xs font-medium`}
      >
        <SmilePlus className={compact ? "w-3.5 h-3.5" : "w-4 h-4"} />
        {!compact && '+'}
      </button>

      {/* Existing Reactions */}
      {existingReactions.length > 0 && (
        <div className="flex gap-1 flex-wrap">
          {existingReactions.map((reaction) => (
            <button
              key={reaction.emoji}
              onClick={() => onReact(reaction.emoji)}
              className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-xs transition-colors ${reaction.hasReacted ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-400' : 'border-white/10 bg-white/5 text-white/70 hover:bg-white/10'}`}
            >
              <span>{reaction.emoji}</span>
              <span className={`font-medium ${reaction.hasReacted ? 'text-cyan-400' : 'text-white/40'}`}>
                {reaction.count}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Emoji Picker Dropdown */}
      {isOpen && (
        <div className="absolute bottom-full left-0 mb-2 p-2 bg-[#0a0a0f] border border-white/10 rounded-lg shadow-xl grid grid-cols-4 gap-1 z-[100] min-w-[160px] animate-in fade-in slide-in-from-bottom-2">
          {REACTION_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => { onReact(emoji); setIsOpen(false); }}
              className="p-1.5 rounded hover:bg-white/10 transition-colors text-xl leading-none"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
