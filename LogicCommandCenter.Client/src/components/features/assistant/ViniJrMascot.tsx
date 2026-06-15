import type { ReactNode } from 'react';
import { Bot, Lightbulb, Sparkles } from 'lucide-react';
import type { AssistantPhase } from '../../../types/assistant';

type ViniJrMascotVariant = 'compact' | 'expanded';

interface ViniJrMascotProps {
  phase: AssistantPhase;
  variant?: ViniJrMascotVariant;
  className?: string;
  children?: ReactNode;
}

const VARIANT_CONFIG: Record<
  ViniJrMascotVariant,
  {
    containerClassName: string;
    contentClassName: string;
  }
> = {
  compact: {
    containerClassName: 'overflow-hidden',
    contentClassName: 'items-end justify-center',
  },
  expanded: {
    containerClassName: 'overflow-visible',
    contentClassName: 'items-end justify-end pl-10 pr-1 pb-3 sm:pl-16 sm:pr-2 sm:pb-4',
  },
};

export function ViniJrMascot({
  phase,
  variant = 'expanded',
  className = '',
  children,
}: ViniJrMascotProps) {
  const isThinking = phase === 'thinking';
  const isSpeaking = phase === 'speaking';
  const glowClass = isThinking ? 'bg-sky-400/30' : isSpeaking ? 'bg-amber-300/25' : 'bg-[#0070f3]/20';

  return (
    <div className={`relative isolate ${VARIANT_CONFIG[variant].containerClassName} ${className}`}>
      <div className="pointer-events-none absolute inset-0 z-10 vini-jr-float" aria-hidden="true">
        {variant === 'compact' ? (
          <>
            <div className={`absolute left-1/2 top-[12%] h-[54%] w-[54%] -translate-x-1/2 rounded-full ${glowClass} blur-3xl`} />
            <div className="absolute left-1/2 top-[18%] flex h-[44%] w-[44%] -translate-x-1/2 items-center justify-center rounded-full border border-cyan-300/25 bg-[linear-gradient(180deg,rgba(12,24,42,0.9),rgba(8,14,26,0.96))] text-cyan-100 shadow-[0_28px_80px_rgba(0,0,0,0.35)]">
              <MascotFace isThinking={isThinking} isSpeaking={isSpeaking} compact />
            </div>
          </>
        ) : (
          <>
            <div className={`absolute left-1/2 top-4 h-[58%] w-[58%] -translate-x-1/2 rounded-[34px] ${glowClass} blur-3xl`} />
            <div className="absolute left-1/2 top-6 flex h-[56%] w-[56%] -translate-x-1/2 items-start justify-center rounded-[34px] border border-cyan-300/25 bg-[linear-gradient(180deg,rgba(12,24,42,0.9),rgba(8,14,26,0.96))] pt-7 text-cyan-100 shadow-[0_28px_80px_rgba(0,0,0,0.35)]">
              <div className="absolute left-1/2 top-4 h-3 w-3 -translate-x-1/2 rounded-full bg-cyan-200 shadow-[0_0_18px_rgba(125,211,252,0.9)]" />
              <MascotFace isThinking={isThinking} isSpeaking={isSpeaking} />
            </div>
          </>
        )}
      </div>

      {children ? <div className={`relative z-20 flex h-full ${VARIANT_CONFIG[variant].contentClassName}`}>{children}</div> : null}

      {variant === 'expanded' ? (
        <div className="pointer-events-none absolute inset-0 z-30 vini-jr-float" aria-hidden="true">
          <div className="absolute left-[16%] top-[34%] h-16 w-16 rounded-full border border-cyan-200/30 bg-cyan-200/10 shadow-[0_0_28px_rgba(125,211,252,0.18)]" />
          <div className="absolute right-[16%] top-[34%] h-16 w-16 rounded-full border border-cyan-200/30 bg-cyan-200/10 shadow-[0_0_28px_rgba(125,211,252,0.18)]" />
          {isThinking && (
            <div className="absolute right-[21%] top-[28%] rounded-full border border-white/10 bg-black/40 p-2 text-cyan-100 backdrop-blur">
              <Sparkles className="h-4 w-4" />
            </div>
          )}
          {isSpeaking && (
            <div className="absolute right-[18%] top-[18%] rounded-full border border-amber-200/40 bg-amber-300/15 p-2 text-amber-100 shadow-[0_0_24px_rgba(252,211,77,0.55)] backdrop-blur">
              <Lightbulb className="h-5 w-5" />
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function MascotFace({
  isThinking,
  isSpeaking,
  compact = false,
}: {
  isThinking: boolean;
  isSpeaking: boolean;
  compact?: boolean;
}) {
  const eyeGlow = isThinking ? 'shadow-[0_0_16px_rgba(125,211,252,0.6)]' : isSpeaking ? 'shadow-[0_0_16px_rgba(251,191,36,0.5)]' : '';

  return (
    <div className={`relative flex ${compact ? 'h-9 w-9' : 'h-16 w-16'} items-center justify-center`}>
      <div className="absolute inset-[7%] rounded-[28%] bg-[radial-gradient(circle_at_35%_30%,rgba(125,211,252,0.22),transparent_52%),linear-gradient(180deg,rgba(10,20,36,0.98),rgba(4,10,18,1))] ring-1 ring-cyan-200/20" />
      <div className="absolute inset-[16%] rounded-[24%] border border-cyan-200/15 bg-[linear-gradient(180deg,rgba(17,31,51,0.9),rgba(7,13,24,0.95))]" />
      <div className={`absolute ${compact ? 'top-[38%] h-1.5 w-1.5' : 'top-[36%] h-2.5 w-2.5'} left-[31%] rounded-full bg-cyan-100 ${eyeGlow}`} />
      <div className={`absolute ${compact ? 'top-[38%] h-1.5 w-1.5' : 'top-[36%] h-2.5 w-2.5'} right-[31%] rounded-full bg-cyan-100 ${eyeGlow}`} />
      <div
        className={`absolute ${compact ? 'bottom-[26%] h-1.5 w-[42%]' : 'bottom-[24%] h-2 w-[44%]'} rounded-full border border-cyan-100/25 bg-cyan-100/10`}
      />
      {!compact ? (
        <div className="absolute -bottom-3 left-1/2 h-6 w-10 -translate-x-1/2 rounded-b-[18px] rounded-t-[4px] border border-cyan-200/20 bg-[linear-gradient(180deg,rgba(12,24,42,0.95),rgba(6,11,20,1))] shadow-[0_12px_24px_rgba(0,0,0,0.35)]" />
      ) : null}
      <Bot className={`${compact ? 'h-5 w-5' : 'h-8 w-8'} relative z-10 text-cyan-100/90`} strokeWidth={1.6} />
    </div>
  );
}
