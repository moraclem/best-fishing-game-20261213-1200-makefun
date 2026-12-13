// The four waters of the harbor and the five turns of the fishing day.
// A spot changes the backdrop, the water color, how deep the cast can sink,
// and (through species.js) what can bite. A phase changes the sky, the light,
// and which species are feeding. Both are shown big in the HUD and spot panel.

export const PHASES = [
  { id: 'dawn', name: 'DAWN', clock: '05:40', skyTop: '#2e3a63', skyMid: '#c96a4a', skyLow: '#f2b26b',
    sun: '#ffd9a0', sunY: 0.62, waterTop: '#3d6e8e', waterDeep: '#17384f', glow: 0.9 },
  { id: 'morning', name: 'MORNING', clock: '08:15', skyTop: '#5ea8d8', skyMid: '#a8d4ec', skyLow: '#eaf6fb',
    sun: '#fff3c4', sunY: 0.3, waterTop: '#3f9db8', waterDeep: '#1a5a78', glow: 0.35 },
  { id: 'noon', name: 'NOON', clock: '12:30', skyTop: '#3f96d8', skyMid: '#8fd0f0', skyLow: '#e8f8ff',
    sun: '#ffffff', sunY: 0.14, waterTop: '#35a8c4', waterDeep: '#16607e', glow: 0.2 },
  { id: 'dusk', name: 'DUSK', clock: '18:20', skyTop: '#3a3260', skyMid: '#b84a5e', skyLow: '#f28a4a',
    sun: '#ffb37a', sunY: 0.66, waterTop: '#4a5e8e', waterDeep: '#1c2c4e', glow: 0.95 },
  { id: 'night', name: 'NIGHT', clock: '21:45', skyTop: '#0a1226', skyMid: '#16264a', skyLow: '#2a4066',
    sun: '#e8eef8', sunY: 0.24, waterTop: '#1c3a5e', waterDeep: '#08182e', glow: 0.5 },
];

export const SPOTS = [
  { id: 'pier', name: 'PIER STEPS', tag: 'calm harbor water · learn the line',
    depthMeters: 6, castBonus: 0, backdrop: 'pier',
    blurb: 'Sprat, mullet and bream under the stairs. Gentle fights, honest coins.' },
  { id: 'reef', name: 'CORAL REEF', tag: 'bright shallows · rich and snaggy',
    depthMeters: 11, castBonus: 0.06, backdrop: 'reef',
    blurb: 'Parrot wrasse, snapper and grouper. The reef edge eats careless line.' },
  { id: 'mangrove', name: 'MANGROVE SHADE', tag: 'dark roots · long shapes',
    depthMeters: 8, castBonus: -0.04, backdrop: 'mangrove',
    blurb: 'Eels, snakeheads and the moon arowana. Short casts, deep shade.' },
  { id: 'lighthouse', name: 'LIGHTHOUSE DEEP', tag: 'cold open water · big money',
    depthMeters: 18, castBonus: 0.12, backdrop: 'lighthouse',
    blurb: 'Tuna, swordfish and lanternfish. Bring the strong line or watch it part.' },
];

export const spotById = (id) => SPOTS.find((s) => s.id === id);
export const phaseById = (id) => PHASES.find((p) => p.id === id);

/** Casts that fit in one phase before the light turns. */
export const CASTS_PER_PHASE = 6;

/** What each light is known for, shown when the phase turns. */
export const PHASE_FEEDING = {
  dawn: 'Swordfish leap and bream rise in the first gold.',
  morning: 'The harbor wakes hungry — shrimp and shallow lures shine.',
  noon: 'Deep, slow water. Jig the bottom for grouper and halibut.',
  dusk: 'Ember light: snapper, kingfish and eels start to hunt.',
  night: 'Lamp-light fishing: catfish, lanternfish and the moon arowana.',
};

/** Advance the day clock; returns the next phase index and whether the day rolled over. */
export function nextPhase(phaseIndex) {
  const next = phaseIndex + 1;
  return next >= PHASES.length
    ? { phaseIndex: 0, newDay: true }
    : { phaseIndex: next, newDay: false };
}
