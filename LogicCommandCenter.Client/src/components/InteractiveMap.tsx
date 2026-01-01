import { motion } from 'motion/react';
import { MapPin, Navigation } from 'lucide-react';

// Burgas, Bulgaria coordinates
const LOCATION = {
  lat: 42.5048,
  lng: 27.4626,
  city: 'Burgas',
  country: 'Bulgaria',
};

// Pre-calculated tile coordinates for zoom level 12
const TILE_X = 2396;
const TILE_Y = 1469;

export function InteractiveMap() {
  return (
    <div className="relative w-full h-full min-h-[160px] rounded-xl overflow-hidden bg-[#1a1a2e]">
      {/* Real map tiles from CartoDB Dark */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 grid grid-cols-3 grid-rows-2 scale-150">
          {/* Load multiple tiles to cover the area */}
          {[-1, 0, 1].map((dx) =>
            [-1, 0].map((dy) => (
              <img
                key={`${dx}-${dy}`}
                src={`https://cartodb-basemaps-a.global.ssl.fastly.net/dark_all/12/${TILE_X + dx}/${TILE_Y + dy}.png`}
                alt=""
                className="w-full h-full object-cover opacity-70"
                loading="lazy"
              />
            ))
          )}
        </div>
      </div>

      {/* Blue tint overlay */}
      <div className="absolute inset-0 bg-[#0070f3]/10 mix-blend-overlay" />

      {/* Animated rings around location */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative">
          {/* Pulsing rings */}
          {[1, 2, 3].map((ring) => (
            <motion.div
              key={ring}
              className="absolute rounded-full border border-[#0070f3]/40"
              style={{
                width: `${ring * 30}px`,
                height: `${ring * 30}px`,
                left: `${-ring * 15}px`,
                top: `${-ring * 15}px`,
              }}
              animate={{
                scale: [1, 1.3, 1],
                opacity: [0.4, 0.1, 0.4],
              }}
              transition={{
                duration: 2.5,
                repeat: Infinity,
                delay: ring * 0.2,
              }}
            />
          ))}
          
          {/* Location pin */}
          <motion.div
            className="relative z-10"
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0070f3] shadow-[0_0_25px_rgba(0,112,243,0.6)] border-2 border-white/20">
              <MapPin className="h-4 w-4 text-white" />
            </div>
          </motion.div>
        </div>
      </div>

      {/* Bottom info bar with better contrast */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#0a0a12] via-[#0a0a12]/95 to-transparent pt-8 pb-3 px-4">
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
              {new Date().toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit', 
                timeZone: 'Europe/Sofia' 
              })}
            </p>
          </div>
        </div>
      </div>

      {/* Top fade */}
      <div className="absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-[#0a0a12]/50 to-transparent pointer-events-none" />
    </div>
  );
}
