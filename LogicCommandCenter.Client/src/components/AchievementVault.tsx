import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Award, Code, Search, Medal, Target, Zap } from 'lucide-react';

interface Achievement {
  id: number;
  title: string;
  category: 'Academic' | 'Tech' | 'Olympiads';
  year: string;
  context?: string;
  impact?: string;
  featured?: boolean;
}

const achievements: Achievement[] = [
  {
    id: 1,
    title: '3rd Place, National Physics Olympiad',
    category: 'Olympiads',
    year: '2023',
    context: 'Outperformed 500+ students in regional finals',
    impact: 'Proof of Logic',
    featured: true,
  },
  {
    id: 2,
    title: 'Co-founder of Synthi',
    category: 'Tech',
    year: '2024',
    context: 'Building AI-native collaborative IDE',
    impact: 'Leading Innovation',
    featured: true,
  },
  {
    id: 3,
    title: 'Clean Architecture Expert',
    category: 'Tech',
    year: '2024',
    context: 'Implemented enterprise-scale .NET solutions',
    impact: 'Engineering Excellence',
    featured: true,
  },
  {
    id: 4,
    title: 'Regional Mathematics Competition Winner',
    category: 'Olympiads',
    year: '2022',
    context: 'First place in Burgas regional mathematics olympiad',
  },
  {
    id: 5,
    title: 'Advanced Computer Programming Certificate',
    category: 'Academic',
    year: '2024',
    context: 'VSCPI Burgas - Top of class performance',
  },
  {
    id: 6,
    title: 'Open Source Contributor',
    category: 'Tech',
    year: '2023-2024',
    context: 'Active contributions to .NET ecosystem projects',
  },
  {
    id: 7,
    title: 'Physics & Math Lyceum Honor Graduate',
    category: 'Academic',
    year: '2023',
    context: 'Kharkiv Physics & Math Lyceum No. 27 - Distinction honors',
  },
  {
    id: 8,
    title: 'Hackathon Finalist',
    category: 'Tech',
    year: '2023',
    context: 'Built real-time collaboration system in 48 hours',
  },
  {
    id: 9,
    title: 'Advanced Algorithms Certification',
    category: 'Academic',
    year: '2023',
    context: 'Complex data structures and optimization techniques',
  },
  {
    id: 10,
    title: 'School Physics Olympiad Gold Medal',
    category: 'Olympiads',
    year: '2022',
    context: 'Perfect score in theoretical physics section',
  },
];

const categoryIcons = {
  Academic: Award,
  Tech: Code,
  Olympiads: Medal,
};

const categoryColors = {
  Academic: '#00c3ff',
  Tech: '#0070f3',
  Olympiads: '#9333ea',
};

export function AchievementVault() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [hoveredAchievement, setHoveredAchievement] = useState<number | null>(null);

  const featuredAchievements = achievements.filter((a) => a.featured);
  const regularAchievements = achievements.filter((a) => !a.featured);

  const filteredAchievements = regularAchievements.filter((achievement) => {
    const matchesSearch = achievement.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || achievement.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = ['All', 'Academic', 'Tech', 'Olympiads'];

  return (
    <div className="space-y-12">
      {/* Featured Achievements - Bento Grid */}
      <div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-8"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 mb-4 backdrop-blur-sm">
            <Trophy className="h-4 w-4 text-[#0070f3]" />
            <span className="text-sm text-gray-400">Hall of Excellence</span>
          </div>
          <h2 className="text-white" style={{ fontSize: '2.5rem', fontWeight: 600 }}>
            Top Achievements
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 auto-rows-[minmax(180px,auto)]">
          {featuredAchievements.map((achievement, index) => {
            const Icon = categoryIcons[achievement.category];
            const color = categoryColors[achievement.category];
            const isPrimary = index === 0;

            return (
              <motion.div
                key={achievement.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -8 }}
                className={`group relative overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-6 backdrop-blur-xl transition-all hover:border-[#0070f3]/50 hover:shadow-[0_0_30px_rgba(0,112,243,0.15)] ${
                  isPrimary ? 'md:col-span-2 md:row-span-2' : 'md:col-span-2 md:row-span-1'
                }`}
              >
                <div className="relative z-10 h-full flex flex-col">
                  <div className="mb-4 flex items-start justify-between">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: `${color}15`,
                        border: `1px solid ${color}30`,
                      }}
                    >
                      <Icon className="h-6 w-6" style={{ color }} />
                    </div>
                    <span className="text-xs text-gray-500 font-mono">{achievement.year}</span>
                  </div>

                  <h3 className={`mb-3 text-white leading-snug ${isPrimary ? 'text-2xl' : 'text-lg'}`}>
                    {achievement.title}
                  </h3>

                  {achievement.context && (
                    <p className="mb-4 text-sm text-gray-400 leading-relaxed flex-grow">
                      {achievement.context}
                    </p>
                  )}

                  {achievement.impact && (
                    <div
                      className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs w-fit"
                      style={{
                        backgroundColor: `${color}10`,
                        border: `1px solid ${color}30`,
                        color: color,
                      }}
                    >
                      <Zap className="h-3 w-3" />
                      {achievement.impact}
                    </div>
                  )}
                </div>

                {/* Glow effect */}
                <div
                  className="absolute -bottom-20 -right-20 h-40 w-40 rounded-full blur-[80px] opacity-0 transition-opacity group-hover:opacity-100"
                  style={{ backgroundColor: `${color}30` }}
                />
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* The Ledger */}
      <div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 mb-4 backdrop-blur-sm">
            <Target className="h-4 w-4 text-[#0070f3]" />
            <span className="text-sm text-gray-400 font-mono">achievement.ledger</span>
          </div>
          <h3 className="text-white" style={{ fontSize: '2rem', fontWeight: 600 }}>
            Complete Archive
          </h3>
        </motion.div>

        {/* Search and Filter Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-6 flex flex-col sm:flex-row gap-4"
        >
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="Search achievements..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-white/5 py-3 pl-11 pr-4 text-sm text-white placeholder:text-gray-500 backdrop-blur-sm transition-all focus:border-[#0070f3]/50 focus:bg-white/10 focus:outline-none"
            />
          </div>

          {/* Category Filter */}
          <div className="flex gap-2">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`rounded-lg px-4 py-3 text-sm transition-all ${
                  selectedCategory === category
                    ? 'border border-[#0070f3]/50 bg-[#0070f3]/20 text-[#0070f3]'
                    : 'border border-white/10 bg-white/5 text-gray-400 hover:border-white/20 hover:bg-white/10'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Achievement Table/Ledger */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] backdrop-blur-xl"
        >
          <div className="overflow-x-auto max-h-[400px] overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent hover:scrollbar-thumb-white/20">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="px-6 py-4 text-left text-xs text-gray-500 font-mono uppercase tracking-wider">
                    Achievement
                  </th>
                  <th className="px-6 py-4 text-left text-xs text-gray-500 font-mono uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-4 text-left text-xs text-gray-500 font-mono uppercase tracking-wider">
                    Year
                  </th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence mode="popLayout">
                  {filteredAchievements.map((achievement, index) => {
                    const Icon = categoryIcons[achievement.category];
                    const color = categoryColors[achievement.category];
                    const isHovered = hoveredAchievement === achievement.id;

                    return (
                      <motion.tr
                        key={achievement.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ delay: index * 0.05 }}
                        onMouseEnter={() => setHoveredAchievement(achievement.id)}
                        onMouseLeave={() => setHoveredAchievement(null)}
                        className="group border-b border-white/5 transition-all hover:bg-white/[0.02] cursor-pointer"
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1">
                            <span className="text-sm text-white group-hover:text-[#0070f3] transition-colors">
                              {achievement.title}
                            </span>
                            <AnimatePresence>
                              {isHovered && achievement.context && (
                                <motion.p
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="text-xs text-gray-500 leading-relaxed"
                                >
                                  {achievement.context}
                                </motion.p>
                              )}
                            </AnimatePresence>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="inline-flex items-center gap-2">
                            <Icon className="h-4 w-4" style={{ color }} />
                            <span className="text-sm" style={{ color }}>
                              {achievement.category}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-400 font-mono">{achievement.year}</span>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>

            {filteredAchievements.length === 0 && (
              <div className="py-12 text-center text-gray-500">
                No achievements found matching your criteria.
              </div>
            )}
          </div>
        </motion.div>

        {/* Footer stats */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-4 flex items-center justify-between text-xs text-gray-600 font-mono"
        >
          <span>
            <span className="text-[#0070f3]">$</span> achievements.count: <span className="text-white">{filteredAchievements.length}</span>
          </span>
          <span className="text-gray-600">Scroll for context tooltips</span>
        </motion.div>
      </div>
    </div>
  );
}
