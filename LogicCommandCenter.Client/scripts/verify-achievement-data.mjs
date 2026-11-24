import assert from 'node:assert/strict';
import { achievementsData, achievementCategories, achievementSpotlightIds, compareAchievements } from '../src/components/features/dashboard/achievement-data.ts';
import { getCategoryLabel } from '../src/i18n/data/achievements.ts';

const sorted = [...achievementsData].sort(compareAchievements);
assert.equal(sorted[0].id, achievementSpotlightIds[0], 'International podium result leads');
assert(achievementSpotlightIds.every(id => achievementsData.some(item => item.id === id && item.placement)), 'Spotlights reference real ranked results');
assert.equal(new Set(sorted.map(item => item.id)).size, achievementsData.length, 'Sorting retains every record');
for (const id of ['excel-associate-2026', 'mos-bulgaria-national-2026']) {
  assert.equal(sorted.find(item => item.id === id).category, 'Certifications');
}
const example = { ...sorted[0], scope: 'National', placement: 1, yearLabel: '2024' };
assert(compareAchievements({ ...example, scope: 'International', placement: 2 }, example) < 0, 'Scope precedes placement');
assert(compareAchievements(example, { ...example, placement: 2, yearLabel: '2026' }) < 0, 'Placement precedes recency');
assert(compareAchievements({ ...example, yearLabel: '2026' }, example) < 0, 'Year resolves equal prestige');
assert(compareAchievements(example, { ...example, placement: undefined, scope: 'International' }) < 0, 'Ranked results precede unranked credentials');
const firstEight = sorted.filter(item => item.featured).slice(0, 8);
for (const category of ['Programming', 'Physics', 'Mathematics', 'English']) {
  assert(firstEight.some(item => item.category === category), `${category} appears without expansion`);
}
for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
  for (const category of achievementCategories) assert(getCategoryLabel(locale, category)?.trim(), `${locale}/${category} has a label`);
}
console.log('Achievement ranking, taxonomy, spotlights and locale checks passed.');
