import * as React from 'react';

export type TypewriterPhase = 'typing' | 'holding' | 'deleting' | 'gap';

interface TypewriterOptions {
  typeMs?: number;
  deleteMs?: number;
  holdMs?: number;
  gapMs?: number;
  enabled?: boolean;
}

export function useTypewriter(
  prompts: string[],
  {
    typeMs = 48,
    deleteMs = 14,
    holdMs = 3400,
    gapMs = 900,
    enabled = true,
  }: TypewriterOptions = {},
) {
  const [promptIndex, setPromptIndex] = React.useState(0);
  const [text, setText] = React.useState('');
  const [phase, setPhase] = React.useState<TypewriterPhase>('typing');
  const currentPrompt = prompts[promptIndex] ?? '';

  React.useEffect(() => {
    if (!enabled || prompts.length === 0) return;

    const delay =
      phase === 'typing'
        ? typeMs
        : phase === 'deleting'
          ? deleteMs
          : phase === 'holding'
            ? holdMs
            : gapMs;

    const timeout = window.setTimeout(() => {
      if (phase === 'typing') {
        if (text.length < currentPrompt.length) {
          setText(currentPrompt.slice(0, text.length + 1));
        } else {
          setPhase('holding');
        }
        return;
      }

      if (phase === 'holding') {
        setPhase('deleting');
        return;
      }

      if (phase === 'deleting') {
        if (text.length > 0) {
          setText((value) => value.slice(0, -1));
        } else {
          setPhase('gap');
        }
        return;
      }

      setPromptIndex((index) => (index + 1) % prompts.length);
      setPhase('typing');
    }, delay);

    return () => window.clearTimeout(timeout);
  }, [currentPrompt, deleteMs, enabled, gapMs, holdMs, phase, prompts.length, text, typeMs]);

  return { text, phase };
}
