import { motion } from 'motion/react';
import { ArrowUpRight, Zap, Database, Brain } from 'lucide-react';

interface ProjectCardProps {
  title: string;
  description: string;
  features: string[];
  icon: 'zap' | 'database' | 'brain';
  metrics?: string;
}

const iconMap = {
  zap: Zap,
  database: Database,
  brain: Brain,
};

export function ProjectCard({ title, description, features, icon, metrics }: ProjectCardProps) {
  const Icon = iconMap[icon];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -8 }}
      transition={{ duration: 0.3 }}
      className="group relative"
    >
      <div className="relative overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-8 backdrop-blur-xl transition-all hover:border-[#0070f3]/50 hover:shadow-[0_0_30px_rgba(0,112,243,0.15)]">
        {/* Glassmorphism overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
        
        {/* Content */}
        <div className="relative z-10">
          <div className="flex items-start justify-between mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#0070f3]/10 ring-1 ring-[#0070f3]/20">
              <Icon className="h-6 w-6 text-[#0070f3]" />
            </div>
            <motion.div
              whileHover={{ scale: 1.1, rotate: 45 }}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 transition-colors group-hover:bg-[#0070f3]/20"
            >
              <ArrowUpRight className="h-4 w-4 text-gray-400 group-hover:text-[#0070f3]" />
            </motion.div>
          </div>

          <h3 className="mb-3 text-white">{title}</h3>
          <p className="mb-6 text-gray-400 leading-relaxed">
            {description}
          </p>

          <div className="space-y-2 mb-6">
            {features.map((feature, index) => (
              <div key={index} className="flex items-center gap-2 text-gray-500">
                <div className="h-1 w-1 rounded-full bg-[#0070f3]" />
                <span className="text-sm">{feature}</span>
              </div>
            ))}
          </div>

          {metrics && (
            <div className="rounded-lg border border-white/5 bg-white/[0.02] px-4 py-3">
              <div className="text-xs text-gray-500 mb-1">Performance</div>
              <div className="text-[#0070f3]">{metrics}</div>
            </div>
          )}
        </div>

        {/* Glow effect */}
        <div className="absolute -bottom-20 -right-20 h-40 w-40 rounded-full bg-[#0070f3]/20 blur-[80px] opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
    </motion.div>
  );
}
