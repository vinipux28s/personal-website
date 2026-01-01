import { motion } from 'motion/react';
import { MapPin, Navigation } from 'lucide-react';
import { useState, useEffect } from 'react';

// Burgas, Bulgaria coordinates
const LOCATION = {
  lat: 42.5048,
  lng: 27.4626,
  city: 'Burgas',
  country: 'Bulgaria',
};

// Convert lat/lng to tile coordinates for OSM
function latLngToTile(lat: number, lng: number, zoom: number) {
  const x = Math.floor((lng + 180) / 360 * Math.pow(2, zoom));
  const y = Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * Math.pow(2, zoom));
  return { x, y };
}

export function InteractiveMap() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [tilesLoaded, setTilesLoaded] = useState(0);

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = currentTime.toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Europe/Sofia' 
  });

  // Generate tile grid for the map area
  const zoom = 12;
  const centerTile = latLngToTile(LOCATION.lat, LOCATION.lng, zoom);
  
  // Create a 3x3 grid of tiles centered on location
  const tiles = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      tiles.push({
        x: centerTile.x + dx,
        y: centerTile.y + dy,
        dx,
        dy,
      });
    }
  }

  return (
    <div className="relative w-full h-full min-h-[160px] rounded-xl overflow-hidden bg-[#0d1117]">
      {/* OpenStreetMap tiles with dark filter */}
      <div className="absolute inset-0 overflow-hidden">
        <div 
          className="absolute"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 256px)',
            gridTemplateRows: 'repeat(3, 256px)',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            filter: 'invert(1) hue-rotate(180deg) brightness(0.95) contrast(1.1)',
          }}
        >
          {tiles.map((tile) => (
            <img
              key={`${tile.x}-${tile.y}`}
              src={`https://tile.openstreetmap.org/${zoom}/${tile.x}/${tile.y}.png`}
              alt=""
              className="w-64 h-64 block"
              onLoad={() => setTilesLoaded(prev => prev + 1)}
              crossOrigin="anonymous"
            />
          ))}
        </div>
      </div>
      
      {/* Dark blue overlay */}
      <div className="absolute inset-0 bg-[#0a1020]/30 mix-blend-multiply" />

      {/* Fallback stylized map background - shows if tiles don't load */}
      {tilesLoaded < 9 && (
        <div className="absolute inset-0 opacity-40">
          <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="mapGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#1e3a5f" strokeWidth="0.5"/>
              </pattern>
              <pattern id="streets" width="60" height="60" patternUnits="userSpaceOnUse">
                <line x1="0" y1="30" x2="60" y2="30" stroke="#1e3a5f" strokeWidth="1"/>
                <line x1="30" y1="0" x2="30" y2="60" stroke="#1e3a5f" strokeWidth="1"/>
                <line x1="0" y1="0" x2="60" y2="60" stroke="#162d4a" strokeWidth="0.5"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#mapGrid)" />
            <rect width="100%" height="100%" fill="url(#streets)" />
            {/* Coastline suggestion */}
            <path 
              d="M0,120 Q80,100 150,130 Q220,150 300,120 Q380,90 450,110 L450,200 L0,200 Z" 
              fill="#0a1628" 
              opacity="0.5"
            />
          </svg>
        </div>
      )}

      {/* Blue tint overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#0070f3]/5 to-[#0070f3]/10" />

      {/* Animated rings around location */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative">
          {/* Pulsing rings */}
          {[1, 2, 3].map((ring) => (
            <motion.div
              key={ring}
              className="absolute rounded-full border border-[#0070f3]/50"
              style={{
                width: `${ring * 28}px`,
                height: `${ring * 28}px`,
                left: `${-ring * 14}px`,
                top: `${-ring * 14}px`,
              }}
              animate={{
                scale: [1, 1.4, 1],
                opacity: [0.5, 0.15, 0.5],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: ring * 0.25,
              }}
            />
          ))}
          
          {/* Location pin */}
          <motion.div
            className="relative z-10"
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0070f3] shadow-[0_0_20px_rgba(0,112,243,0.7)] border-2 border-white/30">
              <MapPin className="h-4 w-4 text-white" />
            </div>
          </motion.div>
        </div>
      </div>

      {/* Bottom info bar */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#0a0a12] via-[#0a0a12]/90 to-transparent pt-10 pb-3 px-4">
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-center gap-1.5 mb-0.5">
              <Navigation className="h-3 w-3 text-[#0070f3]" />
              <p className="text-white font-medium text-sm">{LOCATION.city}, {LOCATION.country}</p>
            </div>
            <p className="text-gray-400 text-xs font-mono">
              {LOCATION.lat.toFixed(2)}°N, {LOCATION.lng.toFixed(2)}°E
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-0.5">Local time</p>
            <p className="text-white text-sm font-mono tabular-nums">
              {formattedTime}
            </p>
          </div>
        </div>
      </div>

      {/* Top fade */}
      <div className="absolute inset-x-0 top-0 h-6 bg-gradient-to-b from-[#0a0a12]/40 to-transparent pointer-events-none" />
    </div>
  );
}
