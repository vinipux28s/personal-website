import { recordExploration } from '../../../lib/exploration';
import { Navigation } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { AttributionControl, MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useSiteLocale } from '../../../i18n/locale-context';
import { usePageVisibility } from '../../../hooks/usePageVisibility';
import mapPreview from '../../../assets/burgas-map.webp';

const localeToIntl: Record<string, string> = {
  en: 'en-US',
  bg: 'bg-BG',
  de: 'de-DE',
  uk: 'uk-UA',
  ru: 'ru-RU',
};

// Meden Rudnik, Burgas, Bulgaria coordinates
const LOCATION = {
  lat: 42.4621219,
  lng: 27.4100024,
};

const cartoBasemapKey = import.meta.env.VITE_CARTO_BASEMAP_KEY?.trim() ?? '';

// Custom marker icon
const customIcon = L.divIcon({
  className: 'custom-marker',
  html: `
    <div class="marker-container">
      <div class="marker-pulse"></div>
      <div class="marker-pulse delay-1"></div>
      <div class="marker-pulse delay-2"></div>
      <div class="marker-dot"></div>
    </div>
  `,
  iconSize: [60, 60],
  iconAnchor: [30, 30],
});

function ExplorationMapEvents({ intent }: { intent: { current: boolean } }) {
  useMapEvents({
    dragend: () => recordExploration('map.move'),
    zoomend: () => { if (intent.current) recordExploration('map.move'); },
  });
  return null;
}
export function InteractiveMap({ active = true }: { active?: boolean }) {
  const { locale, copy } = useSiteLocale();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [tilesReady, setTilesReady] = useState(false);
  const hasLoadedTile = useRef(false);
  const userIntent = useRef(false);
  const interact = () => { userIntent.current = true; recordExploration('map.open'); };
  const visible = usePageVisibility();

  // Update time every second
  useEffect(() => {
    if (!active || !visible) return;
    setCurrentTime(new Date());
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, [active, visible]);

  const formattedTime = currentTime.toLocaleTimeString(localeToIntl[locale] ?? 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Europe/Sofia',
  });

  return (
    <div onPointerDown={interact} onKeyDown={interact} data-animating={active && visible} className="portfolio-map-interactive relative w-full h-full min-h-[160px] rounded-xl overflow-hidden">
      {/* Preserve the local preview while remote tiles load or fail. */}
      {!tilesReady && <img src={mapPreview} width={377} height={225} alt="" className="portfolio-map-fallback absolute inset-0 h-full w-full object-cover" />}

      {/* Leaflet Map */}
      <MapContainer
        center={[LOCATION.lat, LOCATION.lng]}
        zoom={12}
        className="w-full h-full"
        zoomControl={true}
        attributionControl={false}
        scrollWheelZoom={true}
        dragging={true}
        doubleClickZoom={true}
      >
        <ExplorationMapEvents intent={userIntent} />
        <TileLayer
          url={`https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(cartoBasemapKey)}`}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, &copy; <a href="https://carto.com/attribution/">CARTO</a>'
          maxZoom={20}
          keepBuffer={1}
          updateWhenIdle={true}
          updateWhenZooming={false}
          eventHandlers={{
            tileloadstart: event => {
              // Reserve the tile's intrinsic size as well as Leaflet's CSS size.
              const size = (event.target as L.TileLayer).getTileSize();
              event.tile.width = size.x;
              event.tile.height = size.y;
            },
            tileload: () => { hasLoadedTile.current = true; },
            load: () => { if (hasLoadedTile.current) setTilesReady(true); },
          }}
        />
        <AttributionControl position="topright" prefix={false} />
        <Marker position={[LOCATION.lat, LOCATION.lng]} icon={customIcon} interactive={false} keyboard={false} />
      </MapContainer>

      <div className="map-preview-overlay absolute inset-0 pointer-events-none" />
      <div className="map-side-overlay absolute inset-0 pointer-events-none" />

      {/* Blue accent glow */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(0,112,243,0.08)_0%,transparent_70%)]" />

      {/* Bottom info bar */}
      <div className="map-preview-info absolute bottom-0 left-0 right-0 z-[1000] pt-12 pb-3 px-4 pointer-events-none">
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-center gap-1.5 mb-0.5">
              <Navigation className="h-3 w-3 text-[#0070f3]" />
              <p className="font-medium text-sm">{copy.map.city}, {copy.map.country}</p>
            </div>
            <p className="map-preview-muted text-xs font-mono">
              {LOCATION.lat.toFixed(2)}°N, {LOCATION.lng.toFixed(2)}°E
            </p>
          </div>
          <div className="text-right">
            <p className="map-preview-muted text-[10px] uppercase tracking-wider mb-0.5">{copy.map.localTime}</p>
            <p className="text-sm font-mono tabular-nums">
              {formattedTime}
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
