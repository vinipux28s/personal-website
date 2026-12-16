import assert from 'node:assert/strict';
import { getBackgroundItems } from '../src/i18n/data/background.ts';

const expected = ['atomity', 'vectant', 'technologica-2026', 'technologica-2025', 'coding-kids'];
const expectedLabels = { en: 'Expected 2027', bg: 'Очаквано 2027', de: 'Voraussichtlich 2027', uk: 'Очікується 2027', ru: 'Ожидается 2027' };
for (const locale of Object.keys(expectedLabels)) {
  const work = getBackgroundItems(locale, 'work');
  const schools = getBackgroundItems(locale, 'education');
  assert.deepEqual(work.map(entry => entry.id), expected, locale);
  assert.deepEqual(schools.map(entry => entry.id), ['vscpi', 'kharkiv-lyceum']);
  assert.equal(schools[0].date, expectedLabels[locale]);
  for (const entry of [...work, ...schools]) {
    assert(entry.title.trim() && entry.date.trim() && entry.organization.trim(), entry.id);
    assert(entry.details.length && entry.details.every(detail => detail.trim()), entry.id);
  }
  for (const entry of work) {
    assert(entry.context.trim(), entry.id);
    assert.equal(new Set(entry.details).size, 2);
    assert.equal(entry.details.length, 2);
  }
  assert.match(work[2].details.join(' '), /ASP\.NET Core/);
  assert.match(work[3].title, /C\+\+/);
  assert.match(work[1].details.join(' '), /WebRTC/);
}
console.log('Background data checks passed in all five locales.');
