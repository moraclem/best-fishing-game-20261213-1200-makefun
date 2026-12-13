// species-catalog.js — every sky-fish, fishing spot, time of day, gear item and
// daily order in SKYHOOK, as plain data the rest of the game reads. A species
// row carries its rarity, weight range, coin value, temperament in a fight,
// the spots and hours it favours, and the colours and fin shape the renderer
// needs to draw it true to its kind.

export const RARITY_NAMES = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
export const RARITY_COLOURS = ['#b8c7d9', '#7fd8a4', '#5db9f5', '#c792ff', '#ffc857'];

// fin: 'wing' glides on broad side fins, 'sail' carries a tall dorsal sail,
// 'ribbon' trails long fins, 'dart' is a plain torpedo, 'fan' spreads a fan tail.
function skySpecies(name, rarity, minKg, maxKg, coins, temper, spots, hours, body, belly, fin) {
  return { name, rarity, minKg, maxKg, coins, temper, spots, hours, body, belly, fin };
}

export const SKY_SPECIES = [
  skySpecies('Cloud Minnow', 0, 0.1, 0.6, 4, 0.2, [0, 1, 3], [0, 1, 2, 3], '#9fb6c9', '#e8f1f8', 'dart'),
  skySpecies('Mist Dace', 0, 0.2, 0.9, 6, 0.25, [0, 3], [0, 1], '#a8c8bc', '#eef7f0', 'dart'),
  skySpecies('Puff Perch', 0, 0.3, 1.4, 9, 0.35, [0, 1], [1, 2], '#d9a05b', '#f7e3c2', 'fan'),
  skySpecies('Zephyr Sardine', 0, 0.1, 0.5, 5, 0.3, [1, 4], [0, 2], '#8fb8d8', '#e2f0fa', 'dart'),
  skySpecies('Cumulus Carp', 0, 0.8, 3.2, 14, 0.4, [0, 3], [1, 2], '#c9b18a', '#f2e7d2', 'fan'),
  skySpecies('Drizzle Trout', 0, 0.4, 1.8, 16, 0.5, [1, 5], [0, 3], '#7a9e7e', '#dcead8', 'dart'),
  skySpecies('Glider Koi', 1, 0.6, 2.6, 34, 0.45, [0, 3], [0, 1], '#e8734a', '#fbe8d8', 'wing'),
  skySpecies('Comet Trout', 1, 0.5, 2.2, 38, 0.6, [5, 1], [3, 0], '#4a7fd9', '#d8e8fb', 'ribbon'),
  skySpecies('Ember Tetra', 1, 0.2, 0.8, 26, 0.4, [3, 0], [2, 3], '#e85a3c', '#ffd9b0', 'fan'),
  skySpecies('Stratus Pike', 1, 1.2, 4.5, 44, 0.7, [1, 2], [1, 3], '#5b7a68', '#cfdfd2', 'dart'),
  skySpecies('Halo Angelfish', 1, 0.4, 1.6, 40, 0.35, [3, 4], [0, 1], '#e8d98a', '#fdf6dc', 'sail'),
  skySpecies('Squall Mackerel', 1, 0.6, 2.4, 36, 0.65, [2, 1], [1, 2], '#3e6e8e', '#cfe4f0', 'dart'),
  skySpecies('Aurora Ribbonfish', 2, 0.8, 3.4, 95, 0.55, [4, 5], [3], '#5fd8c9', '#e0fbf4', 'ribbon'),
  skySpecies('Storm Eel', 2, 1.0, 4.8, 110, 0.85, [2], [2, 3], '#4a4a7a', '#b8b8e0', 'ribbon'),
  skySpecies('Sunspill Bream', 2, 0.9, 3.8, 88, 0.5, [3, 0], [0, 1], '#e8b84a', '#fdf0d0', 'fan'),
  skySpecies('Thunderhead Catfish', 2, 2.0, 8.5, 130, 0.75, [2, 0], [2, 3], '#5a5a6e', '#c9c9d9', 'fan'),
  skySpecies('Moonveil Ray', 2, 1.5, 6.0, 140, 0.6, [4], [3], '#8a9ec9', '#e4eafb', 'wing'),
  skySpecies('Cyclone Barracuda', 2, 1.4, 5.6, 125, 0.9, [2, 1], [1, 2], '#6e8a9e', '#dceaf2', 'dart'),
  skySpecies('Prism Tetra School', 2, 0.3, 1.1, 80, 0.45, [5, 3], [0, 1], '#b45fd8', '#f0dcfb', 'fan'),
  skySpecies('Altocumulus Salmon', 2, 1.1, 4.2, 105, 0.7, [1, 5], [0, 2], '#d97a6e', '#fbe0d8', 'dart'),
  skySpecies('Gale Marlin', 3, 3.0, 14.0, 320, 0.95, [1, 2], [1, 2], '#2e5a8e', '#c2dcf5', 'sail'),
  skySpecies('Eclipse Koi', 3, 1.2, 5.0, 350, 0.6, [4, 0], [3], '#2b2b3d', '#e8e4f5', 'wing'),
  skySpecies('Solar Flare Betta', 3, 0.5, 2.0, 300, 0.55, [3, 5], [0, 1], '#f08a2e', '#ffe3b8', 'ribbon'),
  skySpecies('Tempest Tuna', 3, 4.0, 18.0, 380, 0.9, [2], [1, 2, 3], '#33506e', '#bcd4e8', 'dart'),
  skySpecies('Starfall Sturgeon', 3, 3.5, 16.0, 410, 0.8, [5, 4], [3], '#6e5a8e', '#e0d4f5', 'sail'),
  skySpecies('Rainbow Serpent', 3, 2.0, 9.0, 360, 0.85, [5], [0, 1], '#3cb371', '#d8f5e0', 'ribbon'),
  skySpecies('Nebula Grouper', 3, 2.5, 11.0, 340, 0.7, [4, 2], [3, 2], '#7a4a8e', '#ecd8fb', 'fan'),
  skySpecies('Old Cumulus', 4, 8.0, 32.0, 1200, 1.0, [0], [0], '#e8eef5', '#ffffff', 'wing'),
  skySpecies('The Stormfather', 4, 10.0, 40.0, 1500, 1.1, [2], [2], '#23233d', '#8a9ec9', 'sail'),
  skySpecies('Comet Leviathan', 4, 9.0, 36.0, 1400, 1.05, [5], [3], '#1d3a5f', '#a8d8fb', 'ribbon'),
  skySpecies('Dawn Herald', 4, 4.0, 15.0, 1100, 0.9, [3], [0], '#f5c86e', '#fff3d8', 'wing'),
  skySpecies('Night Thermals Ghost', 4, 3.0, 12.0, 1050, 0.85, [4], [3], '#c9d4e8', '#f4f7fd', 'ribbon'),
  skySpecies('Sky-River King', 4, 6.0, 24.0, 1250, 1.0, [1], [1], '#2e7a6e', '#d2f2e8', 'sail'),
  skySpecies('Frostveil Herring', 0, 0.2, 0.7, 7, 0.3, [4, 0], [3, 0], '#b8d4e8', '#f0f8fd', 'dart'),
  skySpecies('Brassfin Roach', 0, 0.3, 1.2, 11, 0.35, [0, 1], [1], '#b08a4a', '#f2e2c2', 'fan'),
  skySpecies('Vapour Vendace', 1, 0.3, 1.3, 30, 0.5, [4, 1], [3, 0], '#a8b8d8', '#eef2fb', 'dart'),
  skySpecies('Ion Jellyfin', 1, 0.4, 1.7, 42, 0.4, [2, 4], [3], '#7ad8e8', '#e0fafd', 'ribbon'),
  skySpecies('Monsoon Mahi', 2, 1.6, 6.4, 118, 0.8, [2, 3], [2], '#3ca86e', '#d8f5e0', 'sail'),
  skySpecies('Twilight Wrasse', 1, 0.5, 2.0, 33, 0.45, [3, 4], [2, 3], '#8e5aa8', '#ecd8fb', 'fan'),
  skySpecies('High Cirrus Cod', 2, 1.8, 7.2, 98, 0.65, [0, 4], [1, 3], '#7a8a9e', '#e2eaf2', 'fan'),
];

// Six moorings above the cloud sea. Each spot has its own sky palette, water
// colour, current strength and the kind of fish it draws.
export const FISHING_SPOTS = [
  { name: 'Aurora Cloud-Lake', tag: 'calm teal water, koi at dawn', skyTop: '#2e4a7a', skyMid: '#e88a5a', skyLow: '#f7c873', water: '#14586e', waterDeep: '#0a3448', foam: '#cfeef5', current: 0.15, unlockedAt: 0 },
  { name: 'Sky-River Narrows', tag: 'fast current, strong fighters', skyTop: '#3a6ea8', skyMid: '#8fc3e8', skyLow: '#e8f2fa', water: '#1a6e8e', waterDeep: '#0d4258', foam: '#e0f4fa', current: 0.55, unlockedAt: 0 },
  { name: 'Storm Front', tag: 'dark water, eels and tuna', skyTop: '#23233d', skyMid: '#4a4a6e', skyLow: '#8a8aa8', water: '#1d3a4e', waterDeep: '#0d1f2e', foam: '#b8cdd9', current: 0.7, unlockedAt: 6 },
  { name: 'Dawn Shallows', tag: 'gold shallows, gentle bites', skyTop: '#7a4a6e', skyMid: '#e87a6e', skyLow: '#fbd38a', water: '#2e7a7a', waterDeep: '#174a4a', foam: '#f5ecd8', current: 0.1, unlockedAt: 0 },
  { name: 'Night Thermals', tag: 'starlit updrafts, ghost fish', skyTop: '#0b1026', skyMid: '#232a4e', skyLow: '#4a5a8e', water: '#12283e', waterDeep: '#081626', foam: '#a8c4e0', current: 0.3, unlockedAt: 10 },
  { name: 'Comet Falls', tag: 'falling light, comet trout', skyTop: '#1d2a5f', skyMid: '#5a4a8e', skyLow: '#c98ab8', water: '#1d4a6e', waterDeep: '#0d2a42', foam: '#e8dcfb', current: 0.45, unlockedAt: 14 },
];

// Four watches of the day; the clock advances as you fish and species care.
export const TIMES_OF_DAY = [
  { name: 'Dawn watch', tint: 'rgba(247,180,106,0.10)', activity: 1.25 },
  { name: 'Midday watch', tint: 'rgba(255,255,255,0.00)', activity: 0.85 },
  { name: 'Dusk watch', tint: 'rgba(232,106,90,0.14)', activity: 1.15 },
  { name: 'Night watch', tint: 'rgba(16,24,64,0.28)', activity: 1.0 },
];

// Twelve pieces of gear. Rods lengthen the cast, lines forgive tension,
// lures pull rarer fish and make bites come sooner.
export const GEAR_SHOP = [
  { id: 'rod-bamboo', slot: 'rod', name: 'Bamboo Sky Rod', cost: 0, castBonus: 0, tensionBonus: 0, lureBonus: 0, blurb: 'the deck rod you start with' },
  { id: 'rod-ash', slot: 'rod', name: 'Ashwood Long Rod', cost: 120, castBonus: 90, tensionBonus: 0.04, lureBonus: 0, blurb: '+90 cast reach, softer tip' },
  { id: 'rod-carbon', slot: 'rod', name: 'Carbon Gale Rod', cost: 420, castBonus: 190, tensionBonus: 0.09, lureBonus: 0.02, blurb: '+190 cast reach, springy blank' },
  { id: 'rod-comet', slot: 'rod', name: 'Cometbone Rod', cost: 1100, castBonus: 300, tensionBonus: 0.15, lureBonus: 0.05, blurb: '+300 cast reach, sings in wind' },
  { id: 'line-hemp', slot: 'line', name: 'Hemp Line', cost: 0, castBonus: 0, tensionBonus: 0, lureBonus: 0, blurb: 'honest, unforgiving' },
  { id: 'line-silk', slot: 'line', name: 'Silkspun Line', cost: 90, castBonus: 20, tensionBonus: 0.08, lureBonus: 0, blurb: 'forgives a hard surge' },
  { id: 'line-storm', slot: 'line', name: 'Stormwire Line', cost: 380, castBonus: 40, tensionBonus: 0.16, lureBonus: 0.01, blurb: 'holds eels and tuna' },
  { id: 'line-aurora', slot: 'line', name: 'Aurora Thread', cost: 950, castBonus: 70, tensionBonus: 0.24, lureBonus: 0.04, blurb: 'nearly unbreakable glow' },
  { id: 'lure-crumb', slot: 'lure', name: 'Cloud Crumb', cost: 0, castBonus: 0, tensionBonus: 0, lureBonus: 0, blurb: 'whatever the galley drops' },
  { id: 'lure-ember', slot: 'lure', name: 'Ember Moth Lure', cost: 80, castBonus: 0, tensionBonus: 0, lureBonus: 0.06, blurb: 'dusk fish rise to it' },
  { id: 'lure-prism', slot: 'lure', name: 'Prism Shard Lure', cost: 340, castBonus: 0, tensionBonus: 0, lureBonus: 0.13, blurb: 'flashes rare colours down' },
  { id: 'lure-comet', slot: 'lure', name: 'Fallen Comet Lure', cost: 900, castBonus: 0, tensionBonus: 0.03, lureBonus: 0.22, blurb: 'legends circle it slowly' },
];

// The harbourmaster's daily orders: a reason to chase a kind of fish.
export const DAILY_ORDERS = [
  { text: 'Land 3 fish before the watch ends', kind: 'count', need: 3, reward: 60 },
  { text: 'Land a fish over 4 kg', kind: 'heavy', need: 4, reward: 90 },
  { text: 'Land a rare-or-better fish', kind: 'rare', need: 2, reward: 120 },
  { text: 'Land 5 fish in one day', kind: 'count', need: 5, reward: 110 },
  { text: 'Land a fish over 9 kg', kind: 'heavy', need: 9, reward: 220 },
  { text: 'Land an epic-or-better fish', kind: 'rare', need: 3, reward: 300 },
];

export function gearById(id) {
  return GEAR_SHOP.find((item) => item.id === id) || GEAR_SHOP[0];
}

export function equippedBonuses(equipped) {
  const totals = { castBonus: 0, tensionBonus: 0, lureBonus: 0 };
  for (const slot of ['rod', 'line', 'lure']) {
    const item = gearById(equipped[slot]);
    totals.castBonus += item.castBonus;
    totals.tensionBonus += item.tensionBonus;
    totals.lureBonus += item.lureBonus;
  }
  return totals;
}

// Weighted pick: spot and hour matches multiply a species' pull, rarity
// divides it, and a good lure lifts the rare end of the table.
export function pickSpeciesForCast(spotIndex, hourIndex, lureBonus, roll) {
  let total = 0;
  const weights = SKY_SPECIES.map((species) => {
    let weight = 1 / (1 + species.rarity * species.rarity * 2.2);
    if (species.spots.includes(spotIndex)) weight *= 3.2; else weight *= 0.12;
    if (species.hours.includes(hourIndex)) weight *= 1.8; else weight *= 0.45;
    weight *= 1 + lureBonus * species.rarity * 2.4;
    total += weight;
    return weight;
  });
  let cursor = roll * total;
  for (let i = 0; i < SKY_SPECIES.length; i += 1) {
    cursor -= weights[i];
    if (cursor <= 0) return SKY_SPECIES[i];
  }
  return SKY_SPECIES[0];
}

export function rollWeightKg(species, roll) {
  const skewed = Math.pow(roll, 1.6);
  return species.minKg + (species.maxKg - species.minKg) * skewed;
}

export function coinsForCatch(species, weightKg) {
  const sizeShare = (weightKg - species.minKg) / Math.max(0.01, species.maxKg - species.minKg);
  return Math.round(species.coins * (0.7 + sizeShare * 0.9));
}
