import assert from 'node:assert/strict';
import { createServer } from 'vite';

// Exercise the actual store without a browser, network, or a new test dependency.
const values = new Map();
let blocked = false;
globalThis.localStorage = {
  getItem(key) { if (blocked) throw Error('Storage blocked'); return values.get(key) ?? null; },
  setItem(key, value) { if (blocked) throw Error('Storage blocked'); values.set(key, value); },
};
globalThis.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = new EventTarget();
globalThis.document = Object.assign(new EventTarget(), { hidden: true, querySelector: () => null, querySelectorAll: () => [] });
const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true }, appType: 'custom' });
try {
  const store = await server.ssrLoadModule('/src/lib/exploration.ts');
  const registry = await server.ssrLoadModule('/src/lib/exploration-registry.ts');
  const copy = await server.ssrLoadModule('/src/lib/exploration-copy.ts');
  values.set(store.EXPLORATION_KEY, '{bad json');
  store.initExploration();
  assert.equal(store.explorationCount().done, 0);
  assert.equal(registry.explorationGroups.length, 13);
  assert.equal(new Set(registry.explorationSteps.map(row => row[0])).size, registry.explorationSteps.length);
  for (const locale of ['en', 'bg', 'de', 'uk', 'ru']) {
    const localized = copy.explorationCopy(locale);
    assert.equal(localized.groups.length, 13);
    assert.equal(localized.descriptions.length, 13);
    for (const [id] of registry.explorationSteps) assert.notEqual(localized.label(id), id, `${locale}: missing ${id}`);
  }
  store.recordExploration('controls.theme', true);
  store.recordExploration('controls.theme', true);
  assert.equal(store.explorationCount().done, 1, 'Repeated actions count once');
  store.beginAssistantExploration('controls.theme');
  store.recordExploration('controls.theme', true);
  assert(store.explorationProgress().completed.includes('assistant.action'), 'A successful assistant action counts even when its destination was already explored');
  store.recordExploration('assistant.reply', true);
  assert.equal(store.explorationCount().done, 1, 'Extras cannot affect required progress');
  store.setExplorationMuted(true);
  store.resetExploration();
  assert.equal(store.explorationProgress().muted, true);
  assert.equal(store.explorationCount().done, 0);
  blocked = true;
  store.recordExploration('controls.language', true);
  assert.equal(store.explorationCount().done, 1, 'Blocked storage retains in-memory progress');
  blocked = false;
  const external = { version: 1, completed: ['controls.open', 'invented', 12], muted: false, celebrated: false };
  const event = Object.assign(new Event('storage'), { key: store.EXPLORATION_KEY, newValue: JSON.stringify(external) });
  window.dispatchEvent(event);
  assert.deepEqual([...store.explorationProgress().completed], ['controls.open']);
  for (const id of registry.requiredSteps) store.recordExploration(id, true);
  assert.equal(store.explorationCount().done, store.explorationCount().total, 'All required progress is achievable without extras');
  store.resetExploration();
  console.log(`Exploration store passed: ${registry.requiredSteps.length} required steps, ${registry.explorationSteps.length} total steps, five complete locales, deduplication, storage fallback, cross-tab validation, reset.`);
} finally { await server.close(); }
