import { useEffect, useState } from 'react';
import type { ComponentType } from 'react';
import type { MascotChatState } from './types';

type Props = { open: boolean; chat: MascotChatState; label: string };

export function MascotLoader(props: Props) {
  const [Overlay, setOverlay] = useState<ComponentType<Props> | null>(null);
  const [debug] = useState(() => import.meta.env.VITE_APP_ENV === 'development' && typeof window !== 'undefined'
    && new URLSearchParams(location.search).get('mascotDebug') === '1');
  const active = props.open || debug;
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
