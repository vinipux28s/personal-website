import { lazy, Suspense, useEffect, useRef, useState, type Ref } from 'react';
import { Navigation } from 'lucide-react';
import { useSiteLocale } from '../../../i18n/locale-context';
import { useHydrated } from '../../../lib/render-state';
import mapPreview from '../../../assets/burgas-map.webp';
import { useViewportVisibility } from '../../../hooks/useViewportVisibility';

// The server bundle must never import Leaflet, including through a lazy chunk.
const InteractiveMap = import.meta.env.SSR ? null : lazy(() => import('./InteractiveMap').then(module => ({ default: module.InteractiveMap })));
function MapPreview({ containerRef }: { containerRef?: Ref<HTMLDivElement> }) {
  const { copy } = useSiteLocale();
  return <div ref={containerRef} className="portfolio-map-preview relative h-full w-full min-h-[160px] overflow-hidden rounded-xl">
    <img src={mapPreview} width={377} height={225} loading="lazy" alt="" className="absolute inset-0 h-full w-full object-cover" />
    <div className="absolute right-1 top-0 z-10 rounded bg-white/80 px-1 text-[10px] text-slate-700">© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, © <a href="https://carto.com/attribution/">CARTO</a></div>
    <div className="absolute inset-0 map-preview-overlay" />
    <span className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[#0070f3] shadow-[0_0_20px_#0070f3]" />
    <div className="map-preview-info absolute bottom-0 left-0 right-0 px-4 pb-3 pt-12">
      <div className="flex items-end justify-between"><div>
        <div className="mb-0.5 flex items-center gap-1.5"><Navigation className="h-3 w-3 text-[#0070f3]" /><p className="text-sm font-medium">{copy.map.city}, {copy.map.country}</p></div>
        <p className="map-preview-muted font-mono text-xs">42.46°N, 27.41°E</p>
      </div><div className="text-right"><p className="map-preview-muted mb-0.5 text-[10px] uppercase tracking-wider">{copy.map.localTime}</p><p className="font-mono text-sm tabular-nums">--:--:--</p></div></div>
    </div>
  </div>;
}
export function MapCard({ active }: { active: boolean }) {
  const { copy } = useSiteLocale();
  const viewport = useViewportVisibility<HTMLDivElement>();
  const hydrated = useHydrated();
  const preview = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!preview.current || near) return;
    // Keep the preview until the map itself enters the viewport.
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setNear(true); observer.disconnect(); }
    });
    observer.observe(preview.current);
    return () => observer.disconnect();
  }, [near]);
  return <div ref={viewport.ref} className="h-full" tabIndex={0} role="region" aria-label={`${copy.map.city}, ${copy.map.country}`}>{hydrated && near && InteractiveMap ? <Suspense fallback={<MapPreview />}><InteractiveMap active={active && viewport.visible} /></Suspense> : <MapPreview containerRef={preview} />}</div>;
}
