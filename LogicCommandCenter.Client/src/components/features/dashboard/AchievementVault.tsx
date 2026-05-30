import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Award, Code2, Medal, Search, Sparkles, Star, Target, Trophy } from 'lucide-react';
import { ShowcaseDetailModal } from '../showcase/ShowcaseDetailModal';
import {
  achievementCategories,
  achievementsData,
  type AchievementCategory,
  type AchievementRecord,
} from './achievement-data';

const categoryIcons: Record<AchievementCategory, typeof Trophy> = {
  Physics: Trophy,
  Mathematics: Medal,
  Programming: Code2,
  English: Award,
  Academic: Sparkles,
};

const categoryColors: Record<AchievementCategory, string> = {
  Physics: 'text-amber-300',
  Mathematics: 'text-cyan-300',
  Programming: 'text-[#66b3ff]',
  English: 'text-emerald-300',
  Academic: 'text-fuchsia-300',
};

export function AchievementVault() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | AchievementCategory>('All');
  const [featuredOnly, setFeaturedOnly] = useState(true);
  const [hoveredAchievement, setHoveredAchievement] = useState<string | null>(null);
  const [selectedAchievement, setSelectedAchievement] = useState<AchievementRecord | null>(null);

  const filteredAchievements = useMemo(() => {
    return achievementsData
      .filter((achievement) => {
        const query = searchQuery.trim().toLowerCase();
        const searchableText = [
          achievement.title,
          achievement.description,
          achievement.longDescription,
          achievement.yearLabel,
          achievement.scope,
          achievement.issuer,
          ...(achievement.tags ?? []),
          ...(achievement.bullets ?? []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        const matchesSearch = query.length === 0 || searchableText.includes(query);
        const matchesCategory =
          selectedCategory === 'All' || achievement.category === selectedCategory;
        const matchesFeatured = !featuredOnly || achievement.featured;

        return matchesSearch && matchesCategory && matchesFeatured;
      })
      .sort((left, right) => {
        if (left.featured !== right.featured) {
          return left.featured ? -1 : 1;
        }
        return right.yearLabel.localeCompare(left.yearLabel);
      });
  }, [featuredOnly, searchQuery, selectedCategory]);

  return (
    <div className="space-y-12">
      <div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-6"
        >
          <div className="mb-1 flex items-center gap-3">
            <h3 className="text-white" style={{ fontSize: '2rem', fontWeight: 600 }}>
              Achievement Ledger
            </h3>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 backdrop-blur-sm">
              <Target className="h-4 w-4 text-[#0070f3]" />
              <span className="font-mono text-sm text-gray-400">achievement.ledger</span>
            </div>
          </div>
          <p className="max-w-2xl text-sm text-gray-500">
            Featured results stay visible by default. Smaller certificates can be grouped into single archive rows and expanded only when needed.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-6 flex flex-col gap-4"
        >
          <div className="flex flex-col gap-4 lg:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                placeholder="Search titles, tags, years, or notes..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 py-3 pl-11 pr-4 text-sm text-white placeholder:text-gray-500 backdrop-blur-sm transition-all focus:border-[#0070f3]/50 focus:bg-white/10 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setFeaturedOnly((current) => !current)}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-3 text-sm transition-all ${
                  featuredOnly
                    ? 'border-amber-400/40 bg-amber-400/15 text-amber-200'
                    : 'border-white/10 bg-white/5 text-gray-400 hover:border-white/20 hover:bg-white/10'
                }`}
              >
                <Star className={`h-4 w-4 ${featuredOnly ? 'fill-current' : ''}`} />
                Featured
              </button>
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className={`rounded-lg px-4 py-3 text-sm transition-all ${
                  selectedCategory === 'All'
                    ? 'border border-[#0070f3]/50 bg-[#0070f3]/20 text-[#66b3ff]'
                    : 'border border-white/10 bg-white/5 text-gray-400 hover:border-white/20 hover:bg-white/10'
                }`}
              >
                All
              </button>
              {achievementCategories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-lg px-4 py-3 text-sm transition-all ${
                    selectedCategory === category
                      ? 'border border-[#0070f3]/50 bg-[#0070f3]/20 text-[#66b3ff]'
                      : 'border border-white/10 bg-white/5 text-gray-400 hover:border-white/20 hover:bg-white/10'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] backdrop-blur-xl"
        >
          <div className="max-h-[480px] overflow-x-auto overflow-y-auto scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10 hover:scrollbar-thumb-white/20">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="px-6 py-4 text-left font-mono text-xs uppercase tracking-wider text-gray-500">
                    Achievement
                  </th>
                  <th className="px-6 py-4 text-left font-mono text-xs uppercase tracking-wider text-gray-500">
                    Category
                  </th>
                  <th className="px-6 py-4 text-left font-mono text-xs uppercase tracking-wider text-gray-500">
                    Scope
                  </th>
                  <th className="px-6 py-4 text-left font-mono text-xs uppercase tracking-wider text-gray-500">
                    Year
                  </th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence mode="popLayout">
                  {filteredAchievements.map((achievement, index) => {
                    const Icon = categoryIcons[achievement.category];
                    const colorClassName = categoryColors[achievement.category];
                    const isHovered = hoveredAchievement === achievement.id;

                    return (
                      <motion.tr
                        key={achievement.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ delay: index * 0.04 }}
                        onMouseEnter={() => setHoveredAchievement(achievement.id)}
                        onMouseLeave={() => setHoveredAchievement(null)}
                        onClick={() => setSelectedAchievement(achievement)}
                        className={`group cursor-pointer border-b border-white/5 transition-all hover:bg-white/[0.02] ${
                          achievement.featured ? 'bg-amber-500/[0.03]' : ''
                        }`}
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2">
                              {achievement.featured && (
                                <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                              )}
                              <span className="text-sm text-white transition-colors group-hover:text-[#66b3ff]">
                                {achievement.title}
                              </span>
                              {achievement.bundleCount && (
                                <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-gray-400">
                                  {achievement.bundleCount} items
                                </span>
                              )}
                            </div>
                            <p className="text-xs leading-relaxed text-gray-500">
                              {achievement.description}
                            </p>
                            <AnimatePresence>
                              {isHovered && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="flex flex-wrap gap-2 overflow-hidden"
                                >
                                  {achievement.tags.slice(0, 4).map((tag) => (
                                    <span
                                      key={tag}
                                      className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-gray-400"
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className={`inline-flex items-center gap-2 ${colorClassName}`}>
                            <Icon className="h-4 w-4" />
                            <span className="text-sm">{achievement.category}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-400">{achievement.scope}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-mono text-sm text-gray-400">{achievement.yearLabel}</span>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>

            {filteredAchievements.length === 0 && (
              <div className="py-12 text-center text-gray-500">
                No achievements found for the current filters.
              </div>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-4 flex items-center justify-between font-mono text-xs text-gray-600"
        >
          <span>
            <span className="text-[#0070f3]">$</span> achievements.visible:{' '}
            <span className="text-white">{filteredAchievements.length}</span>
          </span>
          <span>{featuredOnly ? 'featured_only=true' : 'featured_only=false'}</span>
        </motion.div>
      </div>

      <AnimatePresence>
        {selectedAchievement && (
          <ShowcaseDetailModal
            item={selectedAchievement}
            icon={categoryIcons[selectedAchievement.category]}
            onClose={() => setSelectedAchievement(null)}
            accentColorClassName={categoryColors[selectedAchievement.category]}
            descriptionTitle="Context"
            bulletsTitle="Notes"
            tagsTitle="Tags"
            primaryLinkLabel="Open"
          />
        )}
      </AnimatePresence>
    </div>
  );
}
