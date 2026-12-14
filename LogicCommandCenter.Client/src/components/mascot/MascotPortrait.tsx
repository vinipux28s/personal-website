import { useEffect, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import celebrateUrl from './art/vini-celebrate.webp';
import type { MascotCanvasProps } from './MascotCanvas';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { usePageVisibility } from '../../hooks/usePageVisibility';
import './mascot-art.css';

interface MascotPortraitProps {
  /** -1..1 horizontal gaze toward a hovered spotlight card */
  gazeX?: number;
  /** True when user hovers a spotlight card or the mascot itself */
  excited?: boolean;
  /** Incrementing trigger to fire a celebratory rocket-hop */
  cheerCue?: number;
}

export function MascotPortrait({ gazeX = 0, excited = false, cheerCue = 0 }: MascotPortraitProps) {
  const reduced = !!useReducedMotion();
  const pageVisible = usePageVisibility();
  const hostRef = useRef<HTMLSpanElement>(null);
  const [inView, setInView] = useState(false);
  const [Canvas, setCanvas] = useState<ComponentType<MascotCanvasProps> | null>(null);
  const [hovered, setHovered] = useState(false);
  const [hopCue, setHopCue] = useState(0);
  const [hopping, setHopping] = useState(false);

  useEffect(() => {
    const node = hostRef.current;
    if (reduced || !node) return;
    const observer = new IntersectionObserver(
      entries => setInView(entries.some(entry => entry.isIntersecting)),
      { rootMargin: '80px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [reduced]);

  // Lazy-load the canvas renderer only after the Achievement Vault scrolls into view
  // so initial startup bundle, FCP, LCP and TBT stay completely untouched.
  useEffect(() => {
    if (!inView || reduced || Canvas) return;
    let cancelled = false;
    void import('./MascotCanvas')
      .then(module => { if (!cancelled) setCanvas(() => module.MascotCanvas); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [inView, reduced, Canvas]);

  useEffect(() => {
    if (cheerCue > 0 && !reduced) {
      setHopCue(c => c + 1);
      setHopping(true);
    }
  }, [cheerCue, reduced]);

  useEffect(() => {
    if (!hopping) return;
    const timer = window.setTimeout(() => setHopping(false), 1250);
    return () => window.clearTimeout(timer);
  }, [hopping, hopCue]);

  const triggerHop = () => {
    if (reduced) return;
    setHopCue(c => c + 1);
    setHopping(true);
  };

  const live = !!Canvas && !reduced;
  const activeClip = hopping ? 'vaultHop' : (excited || hovered) ? 'ready' : 'vault';

  return (
    <span
      ref={hostRef}
      className={`bear-portrait${live ? ' bear-portrait--live' : ''}`}
      aria-hidden="true"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={triggerHop}
    >
      {live ? (
        <span className="bear-portrait-stage">
          <Canvas
            clip={activeClip}
            after={hopping ? 'vault' : (excited || hovered) ? 'happy' : undefined}
            cue={hopCue}
            gazeX={gazeX}
            burst={hopping || excited || hovered}
            reduced={reduced}
            running={inView && pageVisible}
          />
        </span>
      ) : (
        <img src={celebrateUrl} alt="" width={72} height={72} decoding="async" loading="lazy" draggable={false} />
      )}
    </span>
  );
}
