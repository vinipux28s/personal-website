import { useEffect, useState } from 'react';
import type { ComponentType } from 'react';
import type { MascotChatState } from './types';

type Props = { open: boolean; chat: MascotChatState; label: string };

export function MascotLoader({ active, ...props }: Props & { active: boolean }) {
  const [Overlay, setOverlay] = useState<ComponentType<Props> | null>(null);
  useEffect(() => {
    if (!active || Overlay) return;
    let cancelled = false;
    void import('./MascotOverlay').then(module => {
      if (!cancelled) setOverlay(() => module.default);
    }).catch(() => { /* Keep chat usable without decorative assets. */ });
    return () => { cancelled = true; };
  }, [active, Overlay]);
  return active && Overlay ? <Overlay {...props} /> : null;
}
