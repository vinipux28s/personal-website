import { motion } from 'motion/react';
import { Activity, TrendingUp, Info } from 'lucide-react';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer } from 'recharts';

export function CircularProgress({ value, label }: { value: number; label: string }) {
  const circumference = 2 * Math.PI * 45;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative h-32 w-32">
        <svg className="h-32 w-32 -rotate-90 transform">
          <circle
            cx="64"
            cy="64"
            r="45"
            stroke="rgba(255,255,255,0.05)"
            strokeWidth="8"
            fill="none"
          />
          <motion.circle
            cx="64"
            cy="64"
            r="45"
            stroke="#0070f3"
            strokeWidth="8"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.5, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-white">{value}%</span>
          <span className="text-xs text-gray-500">velocity</span>
        </div>
      </div>
      <p className="mt-4 text-sm text-gray-400">{label}</p>
    </div>
  );
}

export function StatusBar({ label, status, percentage }: { label: string; status: string; percentage: number }) {
  return (
    <div className="w-full space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#0070f3]" />
          <span className="text-gray-400">{label}</span>
        </div>
        <span className="text-white">{status}</span>
      </div>
      <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/5">
        <motion.div
          className="absolute left-0 top-0 h-full bg-gradient-to-r from-[#0070f3] to-[#00c3ff]"
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 1.5, ease: "easeOut" }}
        />
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-500">Daily consistency</span>
        <span className="text-[#0070f3]">{percentage}%</span>
      </div>
    </div>
  );
}

// Tech expertise data - can be moved to config/API later
const defaultTechData = [
  { technology: '.NET', expertise: 95 },
  { technology: 'React', expertise: 90 },
  { technology: 'Azure', expertise: 85 },
  { technology: 'Python', expertise: 75 },
  { technology: 'AI/ML', expertise: 80 },
];

export function TechRadar({ data = defaultTechData }: { data?: { technology: string; expertise: number }[] }) {
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={280}>
        <RadarChart data={data}>
          <PolarGrid stroke="rgba(255,255,255,0.1)" />
          <PolarAngleAxis 
            dataKey="technology" 
            tick={{ fill: '#9ca3af', fontSize: 12 }}
          />
          <Radar
            name="Expertise"
            dataKey="expertise"
            stroke="#0070f3"
            fill="#0070f3"
            fillOpacity={0.3}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MetricCard({ 
  title, 
  value, 
  icon, 
  trend,
  tooltip
}: { 
  title: string; 
  value: string; 
  icon: React.ReactNode; 
  trend?: string;
  tooltip?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      className="group relative rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-6 backdrop-blur-xl"
    >
      {tooltip && (
        <div className="absolute right-2 top-2 opacity-0 transition-opacity group-hover:opacity-100">
          <div className="group/tooltip relative">
            <Info className="h-4 w-4 text-gray-500 hover:text-gray-300 cursor-help" />
            <div className="absolute right-0 top-6 z-50 w-48 rounded-lg border border-white/10 bg-[#1a1a24] p-2 text-xs text-gray-300 shadow-xl backdrop-blur-xl">
              {tooltip}
            </div>
          </div>
        </div>
      )}
      <div className="flex items-start justify-between mb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0070f3]/10 ring-1 ring-[#0070f3]/20">
          {icon}
        </div>
        {trend && (
          <div className="flex items-center gap-1 text-xs text-emerald-400">
            <TrendingUp className="h-3 w-3" />
            {trend}
          </div>
        )}
      </div>
      <div className="space-y-1">
        <p className="text-xs text-gray-500">{title}</p>
        <p className="text-white">{value}</p>
      </div>
    </motion.div>
  );
}
