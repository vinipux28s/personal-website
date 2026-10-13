import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Award, Code2, Medal, Search, Sparkles, Star, Target, Trophy } from 'lucide-react';
import { ShowcaseDetailModal } from '../showcase/ShowcaseDetailModal';
import {
  achievementCategories,
  type AchievementCategory,
  type AchievementRecord,
} from './achievement-data';
import { useSiteLocale } from '../../../i18n/locale-context';
import {
  getAchievementCategoryLabel,
  getAchievementScopeLabel,
  getAchievementsData,
} from '../../../i18n/localized-data';
import { useThemeMode } from '../../../hooks/useThemeMode';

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
  const { locale, copy } = useSiteLocale();
  const { isLightTheme } = useThemeMode();
  const achievementsData = getAchievementsData(locale);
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
  }, [achievementsData, featuredOnly, searchQuery, selectedCategory]);

  const titleClass = isLightTheme ? 'text-slate-950' : 'text-white';
  const mutedClass = isLightTheme ? 'text-slate-600' : 'text-gray-500';
  const chipIdleClass = isLightTheme
    ? 'border-slate-200/80 bg-white/80 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
    : 'border-white/10 bg-white/5 text-gray-400 hover:border-white/20 hover:bg-white/10';
  const panelClass = isLightTheme
    ? 'border-slate-200/80 bg-gradient-to-br from-white via-slate-50/95 to-white shadow-[0_24px_70px_rgba(15,23,42,0.08)]'
    : 'border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c]';
  const inputClass = isLightTheme
    ? 'border-slate-200/80 bg-white/90 text-slate-950 placeholder:text-slate-400 focus:border-[#0070f3]/50 focus:bg-white'
    : 'border-white/10 bg-white/5 text-white placeholder:text-gray-500 focus:border-[#0070f3]/50 focus:bg-white/10';
  const rowBorderClass = isLightTheme ? 'border-slate-200/70' : 'border-white/5';
  const rowHoverClass = isLightTheme ? 'hover:bg-slate-50' : 'hover:bg-white/[0.02]';
  const rowTitleClass = isLightTheme
    ? 'text-slate-900 transition-colors group-hover:text-[#0070f3]'
    : 'text-white transition-colors group-hover:text-[#66b3ff]';
  const tagClass = isLightTheme
    ? 'border-slate-200 bg-slate-50 text-slate-600'
    : 'border-white/10 bg-white/5 text-gray-400';
  const featuredChipClass = isLightTheme
    ? 'border-amber-400/50 bg-amber-400/15 text-amber-700'
    : 'border-amber-400/40 bg-amber-400/15 text-amber-200';
  const statsValueClass = isLightTheme ? 'text-slate-950' : 'text-white';
  const ledgerChipClass = isLightTheme
    ? 'border-slate-200/80 bg-white/80'
    : 'border-white/10 bg-white/5';
  const scopeTextClass = isLightTheme ? 'text-slate-600' : 'text-gray-400';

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
            <h3 className={titleClass} style={{ fontSize: '2rem', fontWeight: 600 }}>
              {copy.vault.title}
            </h3>
            <div className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 backdrop-blur-sm ${ledgerChipClass}`}>
              <Target className="h-4 w-4 text-[#0070f3]" />
              <span className={`font-mono text-sm ${mutedClass}`}>achievement.ledger</span>
            </div>
          </div>
          <p className={`max-w-2xl text-sm ${mutedClass}`}>
            {copy.vault.subtitle}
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
                placeholder={copy.vault.searchPlaceholder}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className={`w-full rounded-lg border py-3 pl-11 pr-4 text-sm backdrop-blur-sm transition-all focus:outline-none ${inputClass}`}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setFeaturedOnly((current) => !current)}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-3 text-sm transition-all ${
                  featuredOnly
                    ? featuredChipClass
                    : chipIdleClass
                }`}
              >
                <Star className={`h-4 w-4 ${featuredOnly ? 'fill-current' : ''}`} />
                {copy.vault.featured}
              </button>
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className={`rounded-lg px-4 py-3 text-sm transition-all ${
                  selectedCategory === 'All'
                    ? 'border border-[#0070f3]/50 bg-[#0070f3]/20 text-[#66b3ff]'
                    : chipIdleClass
                }`}
              >
                {copy.vault.all}
              </button>
              {achievementCategories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-lg px-4 py-3 text-sm transition-all ${
                    selectedCategory === category
                      ? 'border border-[#0070f3]/50 bg-[#0070f3]/20 text-[#66b3ff]'
                      : chipIdleClass
                  }`}
                >
                  {getAchievementCategoryLabel(locale, category)}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className={`overflow-hidden rounded-xl border backdrop-blur-xl ${panelClass}`}
        >
          <div className={`max-h-[480px] overflow-x-auto overflow-y-auto scrollbar-thin scrollbar-track-transparent ${isLightTheme ? 'scrollbar-thumb-slate-300 hover:scrollbar-thumb-slate-400' : 'scrollbar-thumb-white/10 hover:scrollbar-thumb-white/20'}`}>
            <table className="w-full min-w-[760px]">
              <thead>
                <tr className={`border-b ${rowBorderClass}`}>
                  <th className={`px-6 py-4 text-left font-mono text-xs uppercase tracking-wider ${mutedClass}`}>
                    {copy.vault.columnAchievement}
                  </th>
                  <th className={`px-6 py-4 text-left font-mono text-xs uppercase tracking-wider ${mutedClass}`}>
                    {copy.vault.columnCategory}
                  </th>
                  <th className={`px-6 py-4 text-left font-mono text-xs uppercase tracking-wider ${mutedClass}`}>
                    {copy.vault.columnScope}
                  </th>
                  <th className={`px-6 py-4 text-left font-mono text-xs uppercase tracking-wider ${mutedClass}`}>
                    {copy.vault.columnYear}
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
                        className={`group cursor-pointer border-b transition-all ${rowBorderClass} ${rowHoverClass} ${
                          achievement.featured ? (isLightTheme ? 'bg-amber-400/10' : 'bg-amber-500/[0.03]') : ''
                        }`}
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2">
                              {achievement.featured && (
                                <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                              )}
                              <span className={`text-sm ${rowTitleClass}`}>
                                {achievement.title}
                              </span>
                              {achievement.bundleCount && (
                                <span className={`rounded-full border px-2 py-0.5 text-[11px] ${tagClass}`}>
                                  {achievement.bundleCount} {copy.vault.items}
                                </span>
                              )}
                            </div>
                            <p className={`text-xs leading-relaxed ${mutedClass}`}>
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
                                      className={`rounded-full border px-2 py-0.5 text-[11px] ${tagClass}`}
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
                            <span className="text-sm">{getAchievementCategoryLabel(locale, achievement.category)}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`text-sm ${scopeTextClass}`}>{getAchievementScopeLabel(locale, achievement.scope)}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`font-mono text-sm ${scopeTextClass}`}>{achievement.yearLabel}</span>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>

            {filteredAchievements.length === 0 && (
              <div className={`py-12 text-center ${mutedClass}`}>
                {copy.vault.empty}
              </div>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className={`mt-4 flex items-center justify-between font-mono text-xs ${mutedClass}`}
        >
          <span>
            <span className="text-[#0070f3]">$</span> achievements.visible:{' '}
            <span className={statsValueClass}>{filteredAchievements.length}</span>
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
            descriptionTitle={copy.vault.context}
            bulletsTitle={copy.vault.notes}
            tagsTitle={copy.vault.tags}
            primaryLinkLabel={copy.vault.open}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
