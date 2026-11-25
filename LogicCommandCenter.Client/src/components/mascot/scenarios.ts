import type { MascotScenario } from './types';

export const scenarios: readonly MascotScenario[] = [
  { id: 'thruster_fly_perch', weight: 4, minimumAnchors: 1, steps: [
    { action: 'fly', duration: 850 }, { action: 'perch', duration: 3500 }, { action: 'depart', duration: 650 },
  ] },
  { id: 'card_edge_peek', weight: 3, minimumAnchors: 1, steps: [{ action: 'peek', duration: 2500 }] },
  { id: 'vanish_and_reappear', weight: 2, minimumAnchors: 2, steps: [
    { action: 'peek', duration: 1200 }, { action: 'hide', duration: 2700 }, { action: 'peek', duration: 2500 },
  ] },
  { id: 'multi_card_hop', weight: 2, minimumAnchors: 2, adjacent: true, steps: [
    { action: 'fly', duration: 750 }, { action: 'perch', duration: 1600 }, { action: 'hop', duration: 550 },
    { action: 'perch', duration: 1800 }, { action: 'depart', duration: 650 },
  ] },
  { id: 'curious_hover', weight: 2, minimumAnchors: 1, steps: [
    { action: 'fly', duration: 750 }, { action: 'hover', duration: 2200 }, { action: 'depart', duration: 550 },
  ] },
];

export function pickScenario(available: readonly MascotScenario[], previous: string | null, random = Math.random): MascotScenario | undefined {
  const pool = available.filter(scenario => scenario.id !== previous);
  let ticket = random() * pool.reduce((sum, scenario) => sum + scenario.weight, 0);
  return pool.find(scenario => (ticket -= scenario.weight) < 0) ?? pool[0];
}
