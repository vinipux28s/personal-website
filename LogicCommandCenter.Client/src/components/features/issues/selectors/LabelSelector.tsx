import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, MessageSquare, Bug, Lightbulb, HelpCircle, Sparkles } from 'lucide-react';
import type { CommentLabel } from '../../../../types/guestbook';
import { LABEL_CONFIG } from '../../../../types/guestbook';

export const LABEL_ICONS: Record<CommentLabel, React.ReactNode> = {
  feedback: <MessageSquare className="h-3 w-3" />,
  bug: <Bug className="h-3 w-3" />,
  suggestion: <Lightbulb className="h-3 w-3" />,
  question: <HelpCircle className="h-3 w-3" />,
  feature: <Sparkles className="h-3 w-3" />,
};

interface LabelSelectorProps {
  selectedLabels: CommentLabel[];
  onChange: (labels: CommentLabel[]) => void;
  trigger?: React.ReactNode;
}

export function LabelSelector({ selectedLabels, onChange, trigger }: LabelSelectorProps) {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleLabel = (l: CommentLabel) => {
    const isSelected = selectedLabels.includes(l);
    let newLabels;
    if (isSelected) {
      newLabels = selectedLabels.filter(label => label !== l);
    } else {
      newLabels = [...selectedLabels, l];
    }
    onChange(newLabels);
  };

  return (
    <div className="relative">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={() => setShowMenu(!showMenu)}
          className="text-xs font-semibold text-gray-400 hover:text-gray-300 transition-colors"
        >
          Labels
        </button>
        {trigger ? (
          <div onClick={() => setShowMenu(!showMenu)} className="cursor-pointer">
            {trigger}
          </div>
        ) : (
          <button 
            type="button" 
            onClick={() => setShowMenu(!showMenu)}
            className="text-gray-500 hover:text-gray-400"
          >
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 16 16">
              <path d="M8 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM1.5 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm13 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>
            </svg>
          </button>
        )}
      </div>
      
      {/* Selected Labels Display */}
      {selectedLabels.length > 0 ? (
        <div className="flex flex-wrap gap-2 mb-2">
          {selectedLabels.map((l) => (
            <span
              key={l}
              className={`flex items-center gap-1.5 px-2 py-1 text-xs rounded-full ${LABEL_CONFIG[l].bgColor} ${LABEL_CONFIG[l].color} border border-transparent`}
            >
              {LABEL_ICONS[l]}
              <span className="capitalize">{l}</span>
            </span>
          ))}
        </div>
      ) : (
        <div className="text-xs text-gray-500 mb-2">
          None yet
        </div>
      )}
      
      {/* Label Selection Modal */}
      <AnimatePresence>
        {showMenu && (
          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ duration: 0.1 }}
            className="absolute right-0 z-50 w-72 mt-1 rounded-lg border border-[#30363d] bg-[#161b22] shadow-2xl"
            style={{ maxHeight: '400px', overflowY: 'auto' }}
          >
            <div className="p-2">
              <div className="px-2 py-1.5 text-xs font-semibold text-gray-400 border-b border-[#30363d]">
                Apply labels to this issue
              </div>
              <div className="mt-2">
                <input
                  type="text"
                  placeholder="Filter labels"
                  className="w-full px-2 py-1.5 text-xs bg-[#0d1117] border border-[#30363d] rounded text-white placeholder-gray-500 focus:border-[#58a6ff] focus:outline-none"
                />
              </div>
              <div className="mt-2 max-h-60 overflow-y-auto">
                {(Object.keys(LABEL_CONFIG) as CommentLabel[]).map((l) => {
                  const isSelected = selectedLabels.includes(l);
                  return (
                    <button
                      key={l}
                      type="button"
                      onClick={() => toggleLabel(l)}
                      className="w-full flex items-start gap-3 px-4 py-2.5 text-xs hover:bg-[#21262d] border-b border-[#30363d] last:border-0 text-left group transition-colors"
                    >
                      <div className={`w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5 border rounded ${isSelected ? 'bg-[#0070f3] border-[#0070f3]' : 'border-gray-600 bg-[#161b22]'}`}>
                        {isSelected && <Check className="h-3 w-3 text-white" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <div className={`${LABEL_CONFIG[l].color}`}>
                            {LABEL_ICONS[l]}
                          </div>
                          <span className="font-medium text-white capitalize">{l}</span>
                        </div>
                        <div className="text-gray-500 mt-1 leading-relaxed">
                          {LABEL_CONFIG[l].description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
