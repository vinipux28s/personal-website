import assert from 'node:assert/strict';
import { getBackgroundItems, getBackgroundTimelineItems } from '../src/i18n/data/background.ts';
import { formatDuration, formatMonth } from '../src/components/features/background/timeline-format.ts';

const expected = ['vscpi', 'atomity', 'coding-kids', 'technologica-2026', 'kharkiv-lyceum', 'vectant', 'technologica-2025'];
const expectedLabels = { en: 'Expected 2027', bg: 'Очаквано 2027', de: 'Voraussichtlich 2027', uk: 'Очікується 2027', ru: 'Ожидается 2027' };
for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
  const entries = getBackgroundTimelineItems(locale);
  assert.deepEqual(entries.map((entry) => entry.id), expected, `${locale}: chronological order`);
  assert.equal(new Set(entries.map((entry) => entry.id)).size, 7, `${locale}: unique identities`);
  assert.equal(entries.filter((entry) => entry.category === 'work').length, 5);
  assert.equal(entries.filter((entry) => entry.category === 'education').length, 2);
  for (const entry of entries) {
    for (const key of ['date', 'title', 'organization', 'description']) {
      assert.equal(typeof entry[key], 'string');
      assert(entry[key].trim().length > 0, `${locale}/${entry.id}: ${key}`);
    }
    assert.match(entry.sortDate, /^\d{4}(?:-\d{2})?$/);
    assert(entry.skills.length >= 2 && entry.skills.length <= 5, `${locale}/${entry.id}: concise skills`);
    assert(entry.skills.every((skill) => typeof skill === 'string' && skill.trim()), `${locale}/${entry.id}: skill labels`);
    assert(entry.summary.trim() && entry.details.length > 0, `${locale}/${entry.id}: summary and details`);
    assert.equal(entry.endDate, entry.sortDate);
    assert(entry.details.includes(entry.description), `${locale}/${entry.id}: original detailed facts retained`);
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
  entries[0].details.push('A caller changed its details');
  assert(!getBackgroundTimelineItems(locale)[0].details.includes('A caller changed its details'));
  const internships = entries.filter((entry) => entry.id.startsWith('technologica'));
  assert(internships.every((entry) => entry.focus), `${locale}: internship focus`);
  assert.notEqual(internships[0].focus, internships[1].focus);
  for (const [id, endDate, organization] of [['atomity', '2026-09', 'Atomity'], ['coding-kids', '2026-07', 'Coding Kids']]) {
    const entry = entries.find((entry) => entry.id === id);
    assert.equal(entry.startDate, '2026-06');
    assert.equal(entry.endDate, endDate);
    assert.equal(entry.organization, organization);
    assert.equal(entry.details.length, 3, `${locale}/${id}: all supplied portfolio bullets`);
  }
}
assert.equal(formatMonth('2027', 'en'), '2027');
assert.equal(formatDuration(undefined, '2027', 'en'), null);
assert.equal(formatDuration('2025-12', '2026-06', 'en'), '6 mths');
assert.equal(formatDuration('2024-12', '2025-07', 'en'), '7 mths');
assert.equal(formatDuration('2026-06', '2026-06', 'en'), null);
console.log('Background data checks passed in all five locales.');
