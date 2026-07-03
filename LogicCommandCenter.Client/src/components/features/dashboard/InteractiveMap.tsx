import { motion } from 'motion/react';
import { Navigation } from 'lucide-react';
import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useSiteLocale } from '../../../i18n/locale-context';

const localeToIntl: Record<string, string> = {
  en: 'en-US',
  bg: 'bg-BG',
  de: 'de-DE',
  uk: 'uk-UA',
  ru: 'ru-RU',
};

// Meden Rudnik, Burgas, Bulgaria coordinates
const LOCATION = {
  lat: 42.4642834,
  lng: 27.4077246,
};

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

export function InteractiveMap() {
  const { locale, copy } = useSiteLocale();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isMapReady, setIsMapReady] = useState(false);

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = currentTime.toLocaleTimeString(localeToIntl[locale] ?? 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Europe/Sofia',
  });

  return (
    <div className="relative w-full h-full min-h-[160px] rounded-xl overflow-hidden bg-[#0d1117]">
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
          border: 3px solid rgba(255, 255, 255, 0.9);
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
          background: #0d1117 !important;
          font-family: inherit;
        }
        .leaflet-control-zoom {
          border: none !important;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3) !important;
        }
        .leaflet-control-zoom a {
          background: rgba(13, 17, 23, 0.9) !important;
          color: #fff !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          backdrop-filter: blur(8px);
        }
        .leaflet-control-zoom a:hover {
          background: rgba(0, 112, 243, 0.8) !important;
        }
        .leaflet-control-attribution {
          display: none !important;
        }
        .leaflet-tile {
          filter: brightness(0.6) contrast(1.2) saturate(0.3) hue-rotate(180deg) invert(1);
        }
      `}</style>

      {/* Leaflet Map */}
      <MapContainer
        center={[50.5, 15.0]}
        zoom={4}
        className="w-full h-full"
        zoomControl={true}
        scrollWheelZoom={true}
        dragging={true}
        doubleClickZoom={true}
        whenReady={() => setIsMapReady(true)}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        <Marker position={[LOCATION.lat, LOCATION.lng]} icon={customIcon} />
        <MapAnimator />
      </MapContainer>

      {/* Gradient overlays for aesthetics */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#0a0a12] via-transparent to-[#0a0a12]/30" />
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-r from-[#0a0a12]/20 via-transparent to-[#0a0a12]/20" />
      
      {/* Blue accent glow */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(0,112,243,0.08)_0%,transparent_70%)]" />

      {/* Bottom info bar */}
      <div className="absolute bottom-0 left-0 right-0 z-[1000] bg-gradient-to-t from-[#0a0a12] via-[#0a0a12]/95 to-transparent pt-12 pb-3 px-4 pointer-events-none">
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-center gap-1.5 mb-0.5">
              <Navigation className="h-3 w-3 text-[#0070f3]" />
              <p className="text-white font-medium text-sm">{copy.map.city}, {copy.map.country}</p>
            </div>
            <p className="text-gray-400 text-xs font-mono">
              {LOCATION.lat.toFixed(2)}°N, {LOCATION.lng.toFixed(2)}°E
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-0.5">{copy.map.localTime}</p>
            <p className="text-white text-sm font-mono tabular-nums">
              {formattedTime}
            </p>
          </div>
        </div>
      </div>

      {/* Loading state */}
      {!isMapReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0d1117]">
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
