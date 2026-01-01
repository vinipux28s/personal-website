import { motion } from 'motion/react';
import { MapPin } from 'lucide-react';

// Burgas, Bulgaria coordinates
const LOCATION = {
  lat: 42.5048,
  lng: 27.4626,
  city: 'Burgas',
  country: 'Bulgaria',
};

export function InteractiveMap() {
  return (
    <div className="relative w-full h-full min-h-[180px] rounded-2xl overflow-hidden bg-[#0a0a12]">
      {/* Map background with grid pattern */}
      <div className="absolute inset-0 opacity-30">
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e3a5f" strokeWidth="0.5"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>

      {/* Simplified map visualization */}
      <div className="absolute inset-0 flex items-center justify-center">
        {/* Europe outline approximation */}
        <svg 
          viewBox="0 0 200 150" 
          className="w-full h-full opacity-20"
          fill="none"
          stroke="#0070f3"
          strokeWidth="0.5"
        >
          {/* Simplified Europe coastline */}
          <path d="M50,20 Q60,15 80,20 L100,15 Q120,10 140,20 L150,30 Q160,40 155,60 L160,80 Q165,100 150,110 L130,115 Q110,120 90,115 L70,120 Q50,125 40,110 L35,90 Q30,70 35,50 L40,30 Q45,25 50,20" />
          {/* Black Sea */}
          <ellipse cx="145" cy="70" rx="20" ry="15" className="fill-[#0070f3]/10" />
        </svg>
      </div>

      {/* Animated rings around location */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative" style={{ transform: 'translate(30%, -10%)' }}>
          {/* Pulsing rings */}
          {[1, 2, 3].map((ring) => (
            <motion.div
              key={ring}
              className="absolute rounded-full border border-[#0070f3]/30"
              style={{
                width: `${ring * 40}px`,
                height: `${ring * 40}px`,
                left: `${-ring * 20}px`,
                top: `${-ring * 20}px`,
              }}
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.3, 0.1, 0.3],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: ring * 0.3,
              }}
            />
          ))}
          
          {/* Location pin */}
          <motion.div
            className="relative z-10"
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0070f3] shadow-[0_0_20px_rgba(0,112,243,0.5)]">
              <MapPin className="h-5 w-5 text-white" />
            </div>
            {/* Pin shadow */}
            <motion.div
              className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-6 h-2 bg-black/30 rounded-full blur-sm"
              animate={{ scale: [1, 0.8, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </motion.div>
        </div>
      </div>

      {/* Location label */}
      <div className="absolute bottom-3 left-3 right-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white font-medium text-sm">{LOCATION.city}, {LOCATION.country}</p>
            <p className="text-gray-500 text-xs">
              {LOCATION.lat.toFixed(2)}°N, {LOCATION.lng.toFixed(2)}°E
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">Local time</p>
            <p className="text-white text-sm font-mono">
              {new Date().toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit', 
                timeZone: 'Europe/Sofia' 
              })}
            </p>
          </div>
        </div>
      </div>

      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f] via-transparent to-transparent pointer-events-none" />
    </div>
  );
}
