import { motion } from 'motion/react';
import { Navigation } from 'lucide-react';
import { useState, useEffect } from 'react';
import { AttributionControl, MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useSiteLocale } from '../../../i18n/locale-context';
import { useThemeMode } from '../../../hooks/useThemeMode';
import { usePageVisibility } from '../../../hooks/usePageVisibility';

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

// Component to animate map on load
function MapAnimator() {
  const map = useMap();
  
  useEffect(() => {
    // Start from zoomed out Europe view
    map.setView([50.5, 15.0], 4, { animate: false });
    
    // Wait 3 seconds, then zoom to location
    const timer = setTimeout(() => {
      map.flyTo([LOCATION.lat, LOCATION.lng], 12, {
        duration: 2.5,
        easeLinearity: 0.25
      });
    }, 3000);

    return () => clearTimeout(timer);
  }, [map]);
  
  return null;
}

export function InteractiveMap({ active = true }: { active?: boolean }) {
  const { locale, copy } = useSiteLocale();
  const { isLightTheme } = useThemeMode();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isMapReady, setIsMapReady] = useState(false);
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
    <div className={`relative w-full h-full min-h-[160px] rounded-xl overflow-hidden ${isLightTheme ? 'bg-slate-100' : 'bg-[#0d1117]'}`}>
      {/* Custom marker styles */}
      <style>{`
        .custom-marker {
          background: transparent !important;
          border: none !important;
        }
        .marker-container {
          position: relative;
          width: 60px;
          height: 60px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .marker-dot {
          width: 16px;
          height: 16px;
          background: #0070f3;
          border-radius: 50%;
          border: 3px solid ${isLightTheme ? 'rgba(255, 255, 255, 1)' : 'rgba(255, 255, 255, 0.9)'};
          box-shadow: 0 0 20px rgba(0, 112, 243, 0.8), 0 0 40px rgba(0, 112, 243, 0.4);
          z-index: 10;
          position: relative;
        }
        .marker-pulse {
          position: absolute;
          width: 16px;
          height: 16px;
          background: rgba(0, 112, 243, 0.4);
          border-radius: 50%;
          animation: pulse 2s ease-out infinite;
          animation-play-state: ${active && visible ? 'running' : 'paused'};
        }
        .marker-pulse.delay-1 {
          animation-delay: 0.5s;
        }
        .marker-pulse.delay-2 {
          animation-delay: 1s;
        }
        @keyframes pulse {
          0% {
            transform: scale(1);
            opacity: 0.6;
          }
          100% {
            transform: scale(4);
            opacity: 0;
          }
        }
        .leaflet-container {
          background: ${isLightTheme ? '#e2e8f0' : '#0d1117'} !important;
          font-family: inherit;
        }
        .leaflet-control-zoom {
          border: none !important;
          box-shadow: 0 4px 12px rgba(15, 23, 42, ${isLightTheme ? '0.12' : '0.3'}) !important;
        }
        .leaflet-control-zoom a {
          background: ${isLightTheme ? 'rgba(255, 255, 255, 0.95)' : 'rgba(13, 17, 23, 0.9)'} !important;
          color: ${isLightTheme ? '#0f172a' : '#fff'} !important;
          border: 1px solid ${isLightTheme ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.1)'} !important;
          backdrop-filter: blur(8px);
        }
        .leaflet-control-zoom a:hover {
          background: rgba(0, 112, 243, ${isLightTheme ? '0.12' : '0.8'}) !important;
          color: ${isLightTheme ? '#0070f3' : '#fff'} !important;
        }
        .leaflet-container .leaflet-control-attribution {
          background: ${isLightTheme ? 'rgba(255, 255, 255, 0.85)' : 'rgba(13, 17, 23, 0.85)'};
          color: ${isLightTheme ? '#475569' : '#cbd5e1'};
          font-size: 9px;
          border-radius: 4px;
        }
        .leaflet-container .leaflet-control-attribution a {
          color: ${isLightTheme ? '#0064da' : '#66b3ff'};
        }
        .leaflet-tile {
          filter: ${isLightTheme ? 'none' : 'brightness(0.6) contrast(1.2) saturate(0.3) hue-rotate(180deg) invert(1)'};
        }
      `}</style>

      {/* Leaflet Map */}
      <MapContainer
        center={[50.5, 15.0]}
        zoom={4}
        className="w-full h-full"
        zoomControl={true}
        attributionControl={false}
        scrollWheelZoom={true}
        dragging={true}
        doubleClickZoom={true}
        whenReady={() => setIsMapReady(true)}
      >
        <TileLayer
          url={`https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(cartoBasemapKey)}`}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, &copy; <a href="https://carto.com/attribution/">CARTO</a>'
          maxZoom={20}
          keepBuffer={1}
          updateWhenIdle={true}
          updateWhenZooming={false}
        />
        <AttributionControl position="topright" prefix={false} />
        <Marker position={[LOCATION.lat, LOCATION.lng]} icon={customIcon} />
        <MapAnimator />
      </MapContainer>

      {/* Gradient overlays for aesthetics */}
      {isLightTheme ? (
        <>
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-white/70 via-transparent to-white/20" />
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-r from-white/30 via-transparent to-white/30" />
        </>
      ) : (
        <>
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#0a0a12] via-transparent to-[#0a0a12]/30" />
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-r from-[#0a0a12]/20 via-transparent to-[#0a0a12]/20" />
        </>
      )}
      
      {/* Blue accent glow */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(0,112,243,0.08)_0%,transparent_70%)]" />

      {/* Bottom info bar */}
      <div className={`absolute bottom-0 left-0 right-0 z-[1000] pt-12 pb-3 px-4 pointer-events-none ${isLightTheme ? 'bg-gradient-to-t from-white via-white/95 to-transparent' : 'bg-gradient-to-t from-[#0a0a12] via-[#0a0a12]/95 to-transparent'}`}>
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-center gap-1.5 mb-0.5">
              <Navigation className="h-3 w-3 text-[#0070f3]" />
              <p className={`font-medium text-sm ${isLightTheme ? 'text-slate-900' : 'text-white'}`}>{copy.map.city}, {copy.map.country}</p>
            </div>
            <p className={`text-xs font-mono ${isLightTheme ? 'text-slate-500' : 'text-gray-400'}`}>
              {LOCATION.lat.toFixed(2)}°N, {LOCATION.lng.toFixed(2)}°E
            </p>
          </div>
          <div className="text-right">
            <p className={`text-[10px] uppercase tracking-wider mb-0.5 ${isLightTheme ? 'text-slate-500' : 'text-gray-500'}`}>{copy.map.localTime}</p>
            <p className={`text-sm font-mono tabular-nums ${isLightTheme ? 'text-slate-900' : 'text-white'}`}>
              {formattedTime}
            </p>
          </div>
        </div>
      </div>

      {/* Loading state */}
      {!isMapReady && (
        <div className={`absolute inset-0 flex items-center justify-center ${isLightTheme ? 'bg-slate-100' : 'bg-[#0d1117]'}`}>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="w-8 h-8 border-2 border-[#0070f3] border-t-transparent rounded-full"
          />
        </div>
      )}
    </div>
  );
}
