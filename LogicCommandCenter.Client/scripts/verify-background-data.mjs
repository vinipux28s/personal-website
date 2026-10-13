import assert from 'node:assert/strict';
import { getBackgroundItems, getBackgroundTimelineItems } from '../src/i18n/data/background.ts';

const expected = ['vscpi', 'technologica-2026', 'kharkiv-lyceum', 'vectant', 'technologica-2025'];
const expectedLabels = { en: 'Expected 2027', bg: 'Очаквано 2027', de: 'Voraussichtlich 2027', uk: 'Очікується 2027', ru: 'Ожидается 2027' };
for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
  const entries = getBackgroundTimelineItems(locale);
  assert.deepEqual(entries.map((entry) => entry.id), expected, `${locale}: chronological order`);
  assert.equal(new Set(entries.map((entry) => entry.id)).size, 5, `${locale}: unique identities`);
  assert.equal(entries.filter((entry) => entry.category === 'work').length, 3);
  assert.equal(entries.filter((entry) => entry.category === 'education').length, 2);
  for (const entry of entries) {
    for (const key of ['date', 'title', 'organization', 'description']) {
      assert.equal(typeof entry[key], 'string');
      assert(entry[key].trim().length > 0, `${locale}/${entry.id}: ${key}`);
    }
    assert.match(entry.sortDate, /^\d{4}(?:-\d{2})?$/);
    assert(entry.skills.length >= 2 && entry.skills.length <= 3, `${locale}/${entry.id}: concise skills`);
    assert(entry.skills.every((skill) => typeof skill === 'string' && skill.trim()), `${locale}/${entry.id}: skill labels`);
  }
  assert.equal(entries[0].sortDate, '2027', 'Year-only completion retains its precision');
  assert.equal(entries[0].date, expectedLabels[locale], 'Expected completion label retained');
  const grouped = getBackgroundItems(locale);
  assert.deepEqual(Object.keys(grouped), ['experience', 'education']);
  for (const [key, category] of [['experience', 'work'], ['education', 'education']]) {
    assert.deepEqual(grouped[key], entries.filter((entry) => entry.category === category)
      .map(({ date, title, organization, description }) => ({ date, title, organization, description })));
  }
  entries[0].description = 'A caller changed its copy';
  assert.notEqual(getBackgroundTimelineItems(locale)[0].description, entries[0].description);
  entries[0].skills.push('A caller changed its skills');
  assert(!getBackgroundTimelineItems(locale)[0].skills.includes('A caller changed its skills'));
  const internships = entries.filter((entry) => entry.id.startsWith('technologica'));
  assert(internships.every((entry) => entry.focus), `${locale}: internship focus`);
  assert.notEqual(internships[0].focus, internships[1].focus);
}
console.log('Background data checks passed in all five locales.');
