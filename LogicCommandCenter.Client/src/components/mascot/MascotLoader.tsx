import { useEffect, useState } from 'react';
import type { ComponentType } from 'react';
import type { MascotChatState } from './types';

type Props = { open: boolean; chat: MascotChatState; label: string };

export function MascotLoader(props: Props) {
  const [Overlay, setOverlay] = useState<ComponentType<Props> | null>(null);
  const [debug] = useState(() => import.meta.env.VITE_APP_ENV === 'development' && typeof window !== 'undefined'
    && new URLSearchParams(location.search).get('mascotDebug') === '1');
  // The card, mascot and completion indicator all need to clear the site header.
  const [room, setRoom] = useState(false);
  useEffect(() => {
    if (!props.open) return;
    const height = matchMedia('(min-height: 760px)');
    const update = () => setRoom(height.matches);
    update();
    height.addEventListener('change', update);
    return () => height.removeEventListener('change', update);
  }, [props.open]);
  const active = (props.open && room) || debug;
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
