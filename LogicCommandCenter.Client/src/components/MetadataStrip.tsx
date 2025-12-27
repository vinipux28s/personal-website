import { motion } from 'motion/react';
import { MapPin, GraduationCap, Briefcase, Terminal } from 'lucide-react';

export function MetadataStrip() {
  const metadata = [
    {
      icon: MapPin,
      label: 'Location',
      value: 'Burgas, Bulgaria',
      color: '#0070f3',
    },
    {
      icon: GraduationCap,
      label: 'Education',
      value: 'VSCPI Burgas | Computer Programming',
      secondary: 'Kharkiv Physics & Math Lyceum No. 27',
      color: '#00c3ff',
    },
    {
      icon: Briefcase,
      label: 'Status',
      value: 'Co-founder @ Synthi',
      secondary: 'Open to .NET/React Roles',
      color: '#0070f3',
      highlight: true,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.9 }}
      className="relative"
    >
      {/* Terminal-style header */}
      <div className="mb-4 flex items-center gap-2 text-xs text-gray-500">
        <Terminal className="h-3 w-3" />
        <span className="font-mono">system.profile --verbose</span>
      </div>

      {/* Metadata grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {metadata.map((item, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1 + index * 0.1 }}
            className={`group relative overflow-hidden rounded-lg border backdrop-blur-sm transition-all ${
              item.highlight
                ? 'border-[#0070f3]/30 bg-[#0070f3]/5 hover:border-[#0070f3]/50 hover:bg-[#0070f3]/10'
                : 'border-white/10 bg-white/[0.02] hover:border-white/20'
            }`}
          >
            <div className="p-4">
              <div className="flex items-start gap-3">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                  style={{ 
                    backgroundColor: `${item.color}15`,
                    border: `1px solid ${item.color}30`
                  }}
                >
                  <item.icon className="h-4 w-4" style={{ color: item.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="mb-1 flex items-center gap-2">
                    <span className="text-xs text-gray-500 font-mono">{item.label.toLowerCase()}</span>
                    {item.highlight && (
                      <motion.div
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="h-1.5 w-1.5 rounded-full bg-[#0070f3]"
                      />
                    )}
                  </div>
                  <p className="text-sm text-white leading-snug break-words">
                    {item.value}
                  </p>
                  {item.secondary && (
                    <p className="mt-1 text-xs text-gray-500 leading-snug break-words">
                      {item.secondary}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Subtle hover glow */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.02] to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
          </motion.div>
        ))}
      </div>

      {/* Terminal-style footer */}
      <div className="mt-4 text-xs text-gray-600 font-mono">
        <span className="text-[#0070f3]">$</span> profile.status: <span className="text-emerald-500">operational</span>
      </div>
    </motion.div>
  );
}
