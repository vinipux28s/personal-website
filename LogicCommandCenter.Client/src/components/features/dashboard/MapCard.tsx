import { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowUpRight, Map as MapIcon, Navigation, X } from 'lucide-react';
import { useSiteLocale } from '../../../i18n/locale-context';
import mapPreview from '../../../assets/burgas-map.webp';
import { usePageVisibility } from '../../../hooks/usePageVisibility';
import { useViewportVisibility } from '../../../hooks/useViewportVisibility';

// Preserve the local map and clock until a visitor chooses to pan or zoom.
const InteractiveMap = import.meta.env.SSR ? null : lazy(() => import('./InteractiveMap').then(module => ({ default: module.InteractiveMap })));

function LocalTime({ active }: { active: boolean }) {
  const { locale } = useSiteLocale();
  const [time, setTime] = useState('');
  useEffect(() => {
    if (!active) return;
    const formatter = new Intl.DateTimeFormat(locale, {
      hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Sofia',
    });
    const update = () => setTime(formatter.format(new Date()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [active, locale]);
  return <p className="ml-auto w-[12ch] font-mono text-sm tabular-nums">
    {time ? <time>{time}</time> : <span>Europe/Sofia</span>}
  </p>;
}

function MapPreview() {
  return <div className="portfolio-map-preview absolute inset-0">
    <img src={mapPreview} width={525} height={300} loading="lazy" alt="" className="absolute inset-0 h-full w-full object-cover" />
    <div className="absolute right-1 top-1 z-10 rounded bg-white/90 px-1 text-[10px] text-slate-700">
      © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, © <a href="https://carto.com/attribution/">CARTO</a>
    </div>
    <span className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[#0070f3] shadow-[0_0_20px_#0070f3]" />
  </div>;
}

export function MapCard() {
  const { copy: { map } } = useSiteLocale();
  const viewport = useViewportVisibility<HTMLDivElement>();
  const visible = usePageVisibility() && viewport.visible;
  const [open, setOpen] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  return <div ref={viewport.ref} className="portfolio-map-preview relative h-full min-h-[160px] overflow-hidden rounded-xl"
    role="region" aria-label={map.city + ', ' + map.country}
    onKeyDown={event => {
      if (open && event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        event.currentTarget.querySelector<HTMLButtonElement>('.map-toggle')?.focus({ preventScroll: true });
      }
    }}>
    {open && InteractiveMap ? <Suspense fallback={<MapPreview />}>
      <InteractiveMap active={visible} onUnavailable={() => { setOpen(false); setUnavailable(true); }} />
    </Suspense> : <MapPreview />}
    <div className="map-preview-overlay pointer-events-none absolute inset-0" />
    {unavailable ? <a className="map-toggle" href="https://www.openstreetmap.org/#map=11/42.50/27.47" target="_blank" rel="noopener noreferrer">
      {map.explore}<ArrowUpRight size={15} aria-hidden="true" />
    </a> : <button className="map-toggle" type="button" onClick={() => setOpen(!open)} aria-expanded={open}>
      {open ? <X size={15} /> : <MapIcon size={15} />}{open ? map.close : map.explore}
    </button>}
    <div className="map-preview-info pointer-events-none absolute bottom-0 left-0 right-0 z-[1000] px-4 pb-3 pt-12">
      <div className="flex items-end justify-between">
        <div>
          <div className="mb-0.5 flex items-center gap-1.5"><Navigation className="h-3 w-3 text-[#0070f3]" /><p className="text-sm font-medium">{map.city}, {map.country}</p></div>
          <p className="map-preview-muted font-mono text-xs">42.50°N, 27.47°E</p>
        </div>
        <div className="text-right">
          <p className="map-preview-muted mb-0.5 text-[10px] uppercase tracking-wider">{map.localTime}</p>
          <LocalTime active={visible} />
        </div>
      </div>
    </div>
  </div>;
}
