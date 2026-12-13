// The 24 species of the harbor ledger. Each one names where it lives (spot ids),
// when it feeds (phase ids), the depth band it cruises, how hard it fights, what a
// kilo of it is worth, and the silhouette + palette the fish painter draws it with.
// shape: 'round' | 'long' | 'flat' | 'deep' | 'eel' | 'spike'
// pattern: 'plain' | 'stripes' | 'spots' | 'bands' | 'speckle' | 'glow'

export const SPECIES = [
  // --- Pier Steps: the forgiving water by the harbor stairs ---
  { id: 'sprat', name: 'Glass Sprat', spots: ['pier'], phases: ['dawn', 'morning', 'noon'], depth: [0.05, 0.35],
    kg: [0.05, 0.3], coinsPerKg: 14, fight: 0.25, rarity: 1, shape: 'long', pattern: 'plain',
    body: '#b9d6e2', belly: '#eef7fa', fin: '#7fa8bc', note: 'A silver flicker that schools under the steps.' },
  { id: 'mullet', name: 'Harbor Mullet', spots: ['pier', 'mangrove'], phases: ['morning', 'noon', 'dusk'], depth: [0.1, 0.45],
    kg: [0.4, 1.6], coinsPerKg: 11, fight: 0.45, rarity: 1, shape: 'round', pattern: 'stripes',
    body: '#8fa3a8', belly: '#dfe6e2', fin: '#5d7378', note: 'Grazes the algae line, bolts sideways when hooked.' },
  { id: 'bream', name: 'Lantern Bream', spots: ['pier', 'reef'], phases: ['dawn', 'dusk'], depth: [0.25, 0.6],
    kg: [0.5, 2.2], coinsPerKg: 16, fight: 0.55, rarity: 2, shape: 'deep', pattern: 'bands',
    body: '#d9a441', belly: '#f4dc9a', fin: '#a8742a', note: 'Gold flanks that catch the first and last light.' },
  { id: 'catfish', name: 'Mudwhisker Catfish', spots: ['pier', 'mangrove'], phases: ['dusk', 'night'], depth: [0.6, 0.95],
    kg: [1.2, 5.5], coinsPerKg: 9, fight: 0.8, rarity: 2, shape: 'round', pattern: 'speckle',
    body: '#5c5a4e', belly: '#a49e86', fin: '#3e3c33', whiskers: true, note: 'All muscle and moustache; hugs the bottom mud.' },
  { id: 'seahorse', name: 'Copper Seahorse', spots: ['pier'], phases: ['morning'], depth: [0.3, 0.55],
    kg: [0.02, 0.08], coinsPerKg: 900, fight: 0.1, rarity: 5, shape: 'spike', pattern: 'bands',
    body: '#c47b3a', belly: '#e8b877', fin: '#8f5525', note: 'A living coin. The ledger pays absurdly for one.' },
  { id: 'perch', name: 'Breakwater Perch', spots: ['pier', 'lighthouse'], phases: ['morning', 'noon'], depth: [0.2, 0.5],
    kg: [0.3, 1.4], coinsPerKg: 15, fight: 0.5, rarity: 1, shape: 'deep', pattern: 'stripes',
    body: '#7d9b6a', belly: '#e3e8c8', fin: '#c25e3a', note: 'Red fins, striped sides, temper like a kettle.' },

  // --- Coral Reef: bright, deep, and honest about it ---
  { id: 'parrot', name: 'Parrot Wrasse', spots: ['reef'], phases: ['morning', 'noon'], depth: [0.2, 0.55],
    kg: [0.6, 2.8], coinsPerKg: 22, fight: 0.65, rarity: 2, shape: 'round', pattern: 'spots',
    body: '#2fa8a0', belly: '#bfe8d8', fin: '#e2703a', note: 'Crunches coral; wears every color it has eaten.' },
  { id: 'snapper', name: 'Ember Snapper', spots: ['reef', 'lighthouse'], phases: ['dawn', 'dusk', 'night'], depth: [0.4, 0.8],
    kg: [1.0, 4.5], coinsPerKg: 26, fight: 0.85, rarity: 3, shape: 'deep', pattern: 'plain',
    body: '#c94f38', belly: '#f2b28a', fin: '#8f3122', note: 'Runs for the reef edge the second it feels steel.' },
  { id: 'grouper', name: 'Stone Grouper', spots: ['reef'], phases: ['noon', 'dusk'], depth: [0.65, 1.0],
    kg: [3.0, 14.0], coinsPerKg: 18, fight: 1.25, rarity: 3, shape: 'round', pattern: 'speckle',
    body: '#6e6250', belly: '#b8ab90', fin: '#4a4234', note: 'A boulder with opinions. Give line or lose it.' },
  { id: 'lionfish', name: 'Banner Lionfish', spots: ['reef'], phases: ['dusk', 'night'], depth: [0.35, 0.7],
    kg: [0.3, 1.1], coinsPerKg: 55, fight: 0.4, rarity: 4, shape: 'spike', pattern: 'stripes',
    body: '#e8ddc8', belly: '#f7f1de', fin: '#a83a2e', note: 'All banners and warning. Handle with the net.' },
  { id: 'turtlefish', name: 'Old Ledger Turtle', spots: ['reef', 'mangrove'], phases: ['morning'], depth: [0.15, 0.4],
    kg: [6.0, 18.0], coinsPerKg: 30, fight: 1.1, rarity: 5, shape: 'flat', pattern: 'spots',
    body: '#4e7a52', belly: '#cdbb8a', fin: '#37593b', shell: true, note: 'Older than the harbor. Tag it, log it, let it go rich.' },
  { id: 'angelfish', name: 'Crown Angelfish', spots: ['reef'], phases: ['morning', 'noon', 'dusk'], depth: [0.25, 0.5],
    kg: [0.2, 0.9], coinsPerKg: 48, fight: 0.35, rarity: 3, shape: 'deep', pattern: 'bands',
    body: '#f2c531', belly: '#fdf3c0', fin: '#274b8f', note: 'A coin with wings, banded blue and gold.' },

  // --- Mangrove Shade: dark water, long shapes ---
  { id: 'eel', name: 'Root Eel', spots: ['mangrove'], phases: ['dusk', 'night'], depth: [0.5, 0.9],
    kg: [0.8, 3.6], coinsPerKg: 20, fight: 0.9, rarity: 3, shape: 'eel', pattern: 'speckle',
    body: '#3f4a3a', belly: '#8a9478', fin: '#2a3327', note: 'Ties itself in knots around the roots. Reel steady.' },
  { id: 'archer', name: 'Archerfish', spots: ['mangrove'], phases: ['morning', 'noon'], depth: [0.05, 0.3],
    kg: [0.15, 0.7], coinsPerKg: 34, fight: 0.4, rarity: 3, shape: 'deep', pattern: 'bands',
    body: '#cfd6cf', belly: '#f4f6ee', fin: '#4a4a42', note: 'Spits at flies; strikes at anything that ripples.' },
  { id: 'snakehead', name: 'Shade Snakehead', spots: ['mangrove'], phases: ['dawn', 'dusk'], depth: [0.2, 0.55],
    kg: [1.5, 6.0], coinsPerKg: 17, fight: 1.0, rarity: 3, shape: 'long', pattern: 'spots',
    body: '#55663f', belly: '#c9cfa4', fin: '#39482a', note: 'Ambushes from the root shadow, then bulldogs deep.' },
  { id: 'goby', name: 'Mudskip Goby', spots: ['mangrove', 'pier'], phases: ['noon'], depth: [0.05, 0.25],
    kg: [0.05, 0.25], coinsPerKg: 26, fight: 0.2, rarity: 2, shape: 'round', pattern: 'spots',
    body: '#a8845c', belly: '#e6d3ae', fin: '#7a5c3c', note: 'Half fish, half rumor; walks the mud at low tide.' },
  { id: 'arowana', name: 'Moon Arowana', spots: ['mangrove'], phases: ['night'], depth: [0.1, 0.4],
    kg: [1.0, 4.0], coinsPerKg: 95, fight: 1.15, rarity: 5, shape: 'long', pattern: 'glow',
    body: '#d8dee8', belly: '#ffffff', fin: '#9fb4cc', note: 'Silver scales lit like a row of windows at night.' },
  { id: 'puffer', name: 'Lantern Puffer', spots: ['mangrove', 'reef'], phases: ['dusk', 'night'], depth: [0.3, 0.65],
    kg: [0.4, 1.8], coinsPerKg: 28, fight: 0.5, rarity: 3, shape: 'round', pattern: 'spots',
    body: '#d8c25e', belly: '#f6ecc0', fin: '#a8923e', spikes: true, note: 'Inflates into a spiky lantern when annoyed.' },

  // --- Lighthouse Deep: cold water, big money, snapped lines ---
  { id: 'mackerel', name: 'Storm Mackerel', spots: ['lighthouse', 'pier'], phases: ['dawn', 'morning'], depth: [0.15, 0.5],
    kg: [0.5, 2.4], coinsPerKg: 19, fight: 0.75, rarity: 2, shape: 'long', pattern: 'stripes',
    body: '#3e6e8e', belly: '#dfeef4', fin: '#274a61', note: 'A blue torpedo; the first run is always the fastest.' },
  { id: 'tuna', name: 'Ledger Tuna', spots: ['lighthouse'], phases: ['morning', 'noon'], depth: [0.35, 0.75],
    kg: [4.0, 22.0], coinsPerKg: 24, fight: 1.5, rarity: 4, shape: 'long', pattern: 'plain',
    body: '#2c4a6e', belly: '#cfdde8', fin: '#e8c33a', note: 'The fish the whole ledger is named for. Bring strong line.' },
  { id: 'swordfish', name: 'Dawn Swordfish', spots: ['lighthouse'], phases: ['dawn'], depth: [0.2, 0.6],
    kg: [8.0, 40.0], coinsPerKg: 38, fight: 1.8, rarity: 5, shape: 'long', pattern: 'plain',
    body: '#4a5e8e', belly: '#e2e8f2', fin: '#2e3c5e', bill: true, note: 'Leaps at first light with a sword for a face.' },
  { id: 'lanternfish', name: 'Abyss Lanternfish', spots: ['lighthouse'], phases: ['night'], depth: [0.7, 1.0],
    kg: [0.1, 0.5], coinsPerKg: 140, fight: 0.45, rarity: 4, shape: 'round', pattern: 'glow',
    body: '#232c44', belly: '#3a4666', fin: '#161d30', note: 'Carries its own lamp up from the black water.' },
  { id: 'halibut', name: 'Pale Halibut', spots: ['lighthouse', 'reef'], phases: ['noon', 'dusk'], depth: [0.75, 1.0],
    kg: [2.5, 12.0], coinsPerKg: 21, fight: 1.05, rarity: 3, shape: 'flat', pattern: 'speckle',
    body: '#8a7a5e', belly: '#efe8d8', fin: '#63563f', note: 'A living doormat that fights like a sail in a gale.' },
  { id: 'kingfish', name: 'Crown Kingfish', spots: ['lighthouse'], phases: ['dusk'], depth: [0.25, 0.65],
    kg: [3.0, 15.0], coinsPerKg: 33, fight: 1.45, rarity: 4, shape: 'long', pattern: 'bands',
    body: '#7a8a4a', belly: '#eef0d0', fin: '#4e5c2c', note: 'Rules the dusk current; jumps three times, always.' },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

/** Rarity label + star count for catch cards and the log. */
export function rarityLabel(rarity) {
  return ['common', 'common', 'uncommon', 'rare', 'epic', 'legendary'][rarity] || 'common';
}

/**
 * Which species can bite right now: spot, phase and depth band all filter,
 * rarity weights the draw, and the lure can bias a depth band or a rarity tier.
 * Returns a weighted list of {species, weight} (empty means dead water).
 */
export function biteTable(spotId, phaseId, depth01, lure) {
  const rows = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spotId)) continue;
    if (!sp.phases.includes(phaseId)) continue;
    const [lo, hi] = sp.depth;
    if (depth01 < lo - 0.16 || depth01 > hi + 0.16) continue;
    let weight = [0, 30, 16, 7, 2.6, 0.8][sp.rarity];
    if (lure && lure.bias === 'rare') weight *= sp.rarity >= 3 ? 2.4 : 0.7;
    if (lure && lure.bias === 'big') weight *= sp.kg[1] > 4 ? 2.2 : 0.8;
    if (lure && lure.bias === 'shallow' && hi < 0.55) weight *= 1.8;
    if (lure && lure.bias === 'deep' && lo > 0.4) weight *= 1.8;
    rows.push({ species: sp, weight });
  }
  return rows;
}

/** Pick one species from a bite table with the seeded rng. */
export function drawSpecies(rows, rng) {
  const total = rows.reduce((sum, r) => sum + r.weight, 0);
  let roll = rng() * total;
  for (const row of rows) {
    roll -= row.weight;
    if (roll <= 0) return row.species;
  }
  return rows[rows.length - 1].species;
}

/** Weight in kg: skewed toward small, with the odd trophy near the top of the range. */
export function rollWeightKg(species, rng) {
  const t = Math.pow(rng(), 1.6);
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  return Math.round(kg * 100) / 100;
}

/** Ledger value of a catch, with a trophy bonus past 80% of the species' range. */
export function catchValue(species, kg) {
  const span = species.kg[1] - species.kg[0];
  const frac = span > 0 ? (kg - species.kg[0]) / span : 0;
  const trophy = frac > 0.8 ? 1.6 : frac > 0.6 ? 1.25 : 1;
  return Math.max(1, Math.round(kg * species.coinsPerKg * trophy));
}
