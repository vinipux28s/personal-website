import { useEffect, useState } from 'react';
import type { ComponentType } from 'react';
import type { MascotChatState } from './types';

type Props = { open: boolean; chat: MascotChatState; label: string };

export function MascotLoader(props: Props) {
  const [Overlay, setOverlay] = useState<ComponentType<Props> | null>(null);
  useEffect(() => {
    let cancelled = false;
    const load = () => { void import('./MascotOverlay').then(module => { if (!cancelled) setOverlay(() => module.default); }).catch(() => { /* Decorative enhancement: chat remains usable if the chunk is offline. */ }); };
    const idle = window.requestIdleCallback?.(load, { timeout: 1500 });
    const fallback = idle === undefined ? setTimeout(load, 1500) : undefined;
    return () => { cancelled = true; if (idle !== undefined) window.cancelIdleCallback(idle); clearTimeout(fallback); };
  }, []);
  return Overlay ? <Overlay {...props} /> : null;
}
