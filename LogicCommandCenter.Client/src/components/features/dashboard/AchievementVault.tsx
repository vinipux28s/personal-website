import { MascotPortrait } from '../../mascot/MascotPortrait';
import { recordExploration } from '../../../lib/exploration';
import { useMemo, useRef, useState, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { ArrowDown, ArrowUp, ArrowUpRight, AtSign, Award, Code2, Flag, Globe2, MapPin, Medal, Search, Sparkles, Star, Trophy, X } from 'lucide-react';
const ShowcaseDetailModal = lazy(() => import('../showcase/ShowcaseDetailModal').then(module => ({ default: module.ShowcaseDetailModal })));
import {
  achievementCategories,
  achievementSpotlightIds,
  compareAchievements,
  type AchievementCategory,
  type AchievementRecord,
} from './achievement-data';
import { useSiteLocale } from '../../../i18n/locale-context';
import {
  getAchievementCategoryLabel,
  getAchievementScopeLabel,
  getAchievementsData,
} from '../../../i18n/localized-data';

const categoryIcons: Record<AchievementCategory, typeof Trophy> = {
  Physics: Trophy,
  Mathematics: Medal,
  Programming: Code2,
  Languages: Award,
  Certifications: Award,
  Academic: Sparkles,
};

const categoryColors: Record<AchievementCategory, string> = {
  Physics: 'achievement-category--physics',
  Mathematics: 'achievement-category--mathematics',
  Programming: 'achievement-category--programming',
  Languages: 'achievement-category--languages',
  Certifications: 'achievement-category--certifications',
  Academic: 'achievement-category--academic',
};

export function AchievementVault() {
  const { locale, copy } = useSiteLocale();
  const reducedMotion = useReducedMotion();
  const achievementsData = getAchievementsData(locale);
  const searchRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | AchievementCategory>('All');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [archiveExpanded, setArchiveExpanded] = useState(false);
  const [hoveredAchievement, setHoveredAchievement] = useState<string | null>(null);
  const [selectedAchievement, setSelectedAchievement] = useState<AchievementRecord | null>(null);
  const [hoveredSpotlight, setHoveredSpotlight] = useState<number | null>(null);
  const [vaultCheerCue, setVaultCheerCue] = useState(0);
  const featuredCount = achievementsData.filter(item => item.featured).length;
  const categoryCounts = Object.fromEntries(achievementCategories.map(category => [
    category, achievementsData.filter(item => item.category === category).length,
  ]));
  const spotlightTypes = [copy.vault.competition, copy.vault.hackathon, copy.vault.certification];
  const spotlightLabels = [copy.vault.secondPlace, copy.vault.firstPlace, 'CEFR C2'];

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
          getAchievementScopeLabel(locale, achievement.scope),
          getAchievementCategoryLabel(locale, achievement.category),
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
      .sort(compareAchievements);
  }, [achievementsData, featuredOnly, locale, searchQuery, selectedCategory]);
  const visibleAchievements = archiveExpanded ? filteredAchievements : filteredAchievements.slice(0, 8);
  const archiveCounts = copy.vault.archiveCounts
    .replace('{featured}', String(featuredCount))
    .replace('{total}', String(achievementsData.length));

  const titleClass = "pf-theme-2-1";
  const mutedClass = "pf-theme-2-2";
  const chipIdleClass = "pf-theme-2-3";
  const panelClass = "pf-theme-2-4";
  const inputClass = "pf-theme-2-5";
  const rowBorderClass = "pf-theme-2-6";
  const rowHoverClass = "pf-theme-2-7";
  const rowTitleClass = "pf-theme-2-8";
  const tagClass = "pf-theme-2-9";
  const featuredChipClass = "pf-theme-2-10";
  const statsValueClass = "pf-theme-2-11";
  const ledgerChipClass = "pf-theme-2-12";
  const scopeTextClass = "pf-theme-2-13";

  return (
    <div className="achievement-ledger space-y-12">
      <div>
        <motion.div
          initial={false}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-6"
        >
          <div className="mb-1 flex flex-wrap items-center gap-3">
            <h2 id="achievements-heading" data-section-heading tabIndex={-1} className={titleClass} style={{ fontSize: '2rem', fontWeight: 600 }}>
              {copy.vault.title}
            </h2>
            <div className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 backdrop-blur-sm ${ledgerChipClass}`}>
              <AtSign aria-hidden="true" className="h-4 w-4 text-[#0070f3]" />
              <span className={`font-mono text-sm ${mutedClass}`}>achievement.ledger</span>
            </div>
          </div>
          <p className={`max-w-2xl text-sm ${mutedClass}`}>
            {copy.vault.subtitle}
          </p>
          <ul className={`mt-4 flex flex-wrap gap-x-5 gap-y-2 font-mono text-xs ${mutedClass}`}>
            {(['International', 'National'] as const).map(scope => (
              <li key={scope}><strong className={statsValueClass}>{achievementsData.filter(item => item.scope === scope).length}</strong> {getAchievementScopeLabel(locale, scope)}</li>
            ))}
            <li><strong className={statsValueClass}>{featuredCount}</strong> {copy.vault.featured}</li>
            <li><strong className={statsValueClass}>{achievementsData.length}</strong> {copy.vault.total}</li>
          </ul>
        </motion.div>

        <section aria-labelledby="achievement-highlights-heading" className="mb-8">
          <div className="achievement-highlights-heading">
            <h3 id="achievement-highlights-heading" className={`font-mono text-xs uppercase tracking-wider ${mutedClass}`}>
              {copy.vault.topHighlights}
            </h3>
            <span className="achievement-mascot" aria-hidden="true">
              <MascotPortrait
                gazeX={hoveredSpotlight === 0 ? -0.85 : hoveredSpotlight === 1 ? -0.25 : hoveredSpotlight === 2 ? 0.55 : 0}
                excited={hoveredSpotlight !== null}
                cheerCue={vaultCheerCue}
              />
            </span>
          </div>
          <div className="achievement-spotlights">
            {achievementSpotlightIds.map((id, index) => {
              const achievement = achievementsData.find(item => item.id === id)!;
              return (
                <button key={id} type="button" aria-haspopup="dialog"
                  onMouseEnter={() => setHoveredSpotlight(index)}
                  onMouseLeave={() => setHoveredSpotlight(current => current === index ? null : current)}
                  onFocus={() => setHoveredSpotlight(index)}
                  onBlur={() => setHoveredSpotlight(current => current === index ? null : current)}
                  onClick={() => { setVaultCheerCue(c => c + 1); setSelectedAchievement(achievement); }}
                  data-mascot-anchor="highlight-card" className="achievement-spotlight" data-achievement-id={id}>
                  <span className="achievement-spotlight-meta">
                    <span>{getAchievementScopeLabel(locale, achievement.scope)} • {spotlightTypes[index]}</span>
                    <span>{achievement.yearLabel}</span>
                  </span>
                  <span className="achievement-spotlight-rank">{spotlightLabels[index]}</span>
                  <span className="achievement-spotlight-title">{copy.vault.spotlights[index].title}</span>
                  <span className="achievement-spotlight-description">{copy.vault.spotlights[index].description}</span>
                  <span className="achievement-spotlight-action">{copy.vault.viewDetails}<ArrowUpRight aria-hidden="true" size={16} /></span>
                </button>
              );
            })}
          </div>
        </section>

        <motion.div
          initial={false}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-6 flex flex-col gap-4"
        >
          <div className="flex flex-col gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
              <input
                ref={searchRef}
                type="text"
                placeholder={copy.vault.searchPlaceholder}
                aria-label={copy.vault.searchPlaceholder}
                value={searchQuery}
                onChange={event => { setSearchQuery(event.target.value); if (event.target.value.trim()) recordExploration('vault.search'); }}
                className={`w-full rounded-lg border py-3 pl-11 pr-12 text-sm backdrop-blur-sm transition-colors ${inputClass}`}
              />
              {searchQuery && (
                <button type="button" aria-label={copy.vault.clearSearch}
                  onClick={() => { setSearchQuery(''); searchRef.current?.focus(); }}
                  className={`absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md ${mutedClass}`}>
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={featuredOnly}
                onClick={() => { setFeaturedOnly(current => !current); recordExploration('vault.featured'); }}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-3 text-sm transition-colors ${
                  featuredOnly
                    ? featuredChipClass
                    : chipIdleClass
                }`}
              >
                <Star className={`h-4 w-4 ${featuredOnly ? 'fill-current' : ''}`} />
                {copy.vault.featured} <span className="font-mono text-xs">({featuredCount})</span>
              </button>
              <button
                type="button"
                aria-pressed={selectedCategory === 'All'}
                onClick={() => { if (selectedCategory !== 'All') recordExploration('vault.category'); setSelectedCategory('All'); }}
                className={`rounded-lg px-4 py-3 text-sm transition-colors ${
                  selectedCategory === 'All'
                    ? 'portfolio-selected-filter border border-[#0070f3]/50 bg-[#0070f3]/20 text-[#66b3ff]'
                    : chipIdleClass
                }`}
              >
                {copy.vault.all} <span className="font-mono text-xs">({achievementsData.length})</span>
              </button>
              {achievementCategories.map((category) => (
                <button
                  key={category}
                  type="button"
                  aria-pressed={selectedCategory === category}
                  onClick={() => { if (selectedCategory !== category) recordExploration('vault.category'); setSelectedCategory(category); }}
                  className={`rounded-lg px-4 py-3 text-sm transition-colors ${
                    selectedCategory === category
                      ? 'portfolio-selected-filter border border-[#0070f3]/50 bg-[#0070f3]/20 text-[#66b3ff]'
                      : chipIdleClass
                  }`}
                >
                  {getAchievementCategoryLabel(locale, category)} <span className="font-mono text-xs">({categoryCounts[category]})</span>
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={false}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          data-mascot-anchor="achievement-ledger" className={`overflow-hidden rounded-xl border backdrop-blur-xl ${panelClass}`}
        >
          <div>
            <table id="achievement-archive" className="achievement-table w-full">
              <caption className={`px-6 py-3 text-left font-mono text-xs ${mutedClass}`}>{copy.vault.sortedByPrestige}</caption>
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
                <AnimatePresence initial={false} mode="popLayout">
                  {visibleAchievements.map((achievement, index) => {
                    const Icon = categoryIcons[achievement.category];
                    const colorClassName = categoryColors[achievement.category];
                    const isHovered = hoveredAchievement === achievement.id;

                    return (
                      <motion.tr
                        key={achievement.id}
                        initial={reducedMotion ? false : { opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: reducedMotion ? 0 : 20 }}
                        transition={{ duration: reducedMotion ? 0 : 0.2, delay: reducedMotion ? 0 : Math.min(index * 0.04, 0.16) }}
                        onMouseEnter={() => setHoveredAchievement(achievement.id)}
                        onMouseLeave={() => setHoveredAchievement(null)}
                        onFocusCapture={() => setHoveredAchievement(achievement.id)}
                        onBlurCapture={() => setHoveredAchievement(null)}
                        data-achievement-id={achievement.id}
                        className={`group border-b transition-colors ${rowBorderClass} ${rowHoverClass} ${
                          achievement.featured ? ("pf-theme-2-15") : ''
                        }`}
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2">
                              {achievement.featured && (
                                <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                              )}
                              <button type="button" aria-haspopup="dialog" onClick={() => setSelectedAchievement(achievement)} className={`min-h-11 text-left text-sm ${rowTitleClass}`}>
                                {achievement.title}
                              </button>
                              {achievement.bundleCount && (
                                <span className={`rounded-full border px-2 py-0.5 text-[11px] ${tagClass}`}>
                                  {achievement.bundleCount} {copy.vault.items}
                                </span>
                              )}
                            </div>
                            <p className={`text-xs leading-relaxed ${mutedClass}`}>
                              {achievement.description}
                            </p>
                            {/* Keep metadata space stable so hovering during document
                                navigation cannot shift its destination or restore scroll. */}
                            <div
                              aria-hidden={!isHovered}
                              className="transition-opacity"
                              style={{ opacity: isHovered ? 1 : 0, transitionDuration: reducedMotion ? '0ms' : '180ms' }}
                            >
                              <div className="flex flex-wrap gap-2">
                                {achievement.tags.slice(0, 4).map((tag) => (
                                  <span
                                    key={tag}
                                    className={`rounded-full border px-2 py-0.5 text-[11px] ${tagClass}`}
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td data-label={copy.vault.columnCategory} className="px-6 py-4">
                          <div className={`inline-flex items-center gap-2 ${colorClassName}`}>
                            <Icon className="h-4 w-4" />
                            <span className="text-sm">{getAchievementCategoryLabel(locale, achievement.category)}</span>
                          </div>
                        </td>
                        <td data-label={copy.vault.columnScope} className="px-6 py-4">
                          <span className={`achievement-scope achievement-scope--${achievement.scope.toLowerCase()}`}>
                            {achievement.scope === 'International' ? <Globe2 aria-hidden="true" /> : achievement.scope === 'National' ? <Flag aria-hidden="true" /> : <MapPin aria-hidden="true" />}
                            {getAchievementScopeLabel(locale, achievement.scope)}
                          </span>
                        </td>
                        <td data-label={copy.vault.columnYear} className="px-6 py-4">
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
          <div className={`achievement-archive-bar border-t ${rowBorderClass}`}>
            {(archiveExpanded || filteredAchievements.length > visibleAchievements.length) && (
              <button type="button" className="achievement-archive-toggle"
                aria-expanded={archiveExpanded} aria-controls="achievement-archive"
                onClick={() => setArchiveExpanded(current => !current)}>
                <span>{archiveExpanded ? copy.vault.collapseArchive : copy.vault.expandArchive}<span className={`block text-xs font-normal ${mutedClass}`}>({archiveCounts})</span></span>
                {archiveExpanded ? <ArrowUp aria-hidden="true" size={16} /> : <ArrowDown aria-hidden="true" size={16} />}
              </button>
            )}
            <span role="status" aria-live="polite" aria-atomic="true" className={`achievement-telemetry font-mono text-xs ${mutedClass}`}>
              <span><span className="text-[#0070f3]">$</span> achievements.visible: <span className={statsValueClass}>{visibleAchievements.length}</span> / {filteredAchievements.length}</span>
              <span>{featuredOnly ? 'featured_only=true' : 'featured_only=false'}</span>
            </span>
          </div>
        </motion.div>
      </div>

      <Suspense fallback={null}>
        {selectedAchievement && (
          <ShowcaseDetailModal explorationGroup="vault"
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
      </Suspense>
    </div>
  );
}
