// species-catalog.js — the lake's cast list: every fish, hole and hour of GLACIERLINE.
// One job: say WHAT lives where, and when it feeds. Drawing and fighting live elsewhere.

// Six auger holes. depthMax is metres of water under the ice at that hole;
// structure names the scenery the renderer plants on the bottom there.
export const SPOTS = [
  { id: 'reeds',  name: 'Reed Shallows',   short: 'REEDS',   depthMax: 3.2,  structure: 'reeds',
    blurb: 'Warm weeds, panfish and pike on patrol.' },
  { id: 'ledge',  name: 'Drop-Off Ledge',  short: 'LEDGE',   depthMax: 7.5,  structure: 'ledge',
    blurb: 'The shelf falls away. Walleye stage on the lip.' },
  { id: 'basin',  name: 'Deep Basin',      short: 'BASIN',   depthMax: 14.0, structure: 'rocks',
    blurb: 'Cold and dark. Trout and burbot own the bottom.' },
  { id: 'inlet',  name: 'Inlet Current',   short: 'INLET',   depthMax: 5.0,  structure: 'current',
    blurb: 'Moving water carries food — and silver fish.' },
  { id: 'timber', name: 'Sunken Timber',   short: 'TIMBER',  depthMax: 6.0,  structure: 'timber',
    blurb: 'Drowned pines. Crappie hang in the branches.' },
  { id: 'ridge',  name: 'Pressure Ridge',  short: 'RIDGE',   depthMax: 9.0,  structure: 'ridge',
    blurb: 'Cracked ice slabs, deep cracks, bigger shadows.' },
];

// Four watches of the day. bite scales how fast interest builds; palette keys
// are read by the renderer so each watch paints its own sky.
export const TIMES = [
  { id: 'dawn',  name: 'Dawn',          short: 'DAWN',  bite: 1.25, sky: 'dawn'  },
  { id: 'midday', name: 'Midday',       short: 'MIDDAY', bite: 0.8,  sky: 'midday' },
  { id: 'dusk',  name: 'Dusk',          short: 'DUSK',  bite: 1.3,  sky: 'dusk'  },
  { id: 'night', name: 'Aurora Night',  short: 'AURORA', bite: 1.05, sky: 'night' },
];

// depth is the band of the water column (0 = under the ice, 1 = on bottom)
// where the species cruises. fight is stubbornness 0..1. paint drives the
// silhouette painter: back/belly/mark colours plus a pattern word.
export const SPECIES = [
  { id: 'pike', name: 'Northern Pike', kg: [1.2, 9.5], coins: 14, weight: 10, depth: [0.25, 0.6],
    spots: ['reeds', 'ledge', 'ridge'], times: ['dawn', 'dusk', 'midday'], fight: 0.85,
    shape: { len: 1.5, deep: 0.34, tail: 'fork', jaw: true }, paint: { back: '#4a6b3a', belly: '#d8e2b8', mark: '#e8f0c8', pattern: 'beans' },
    note: 'Long jaw, longer temper. Ambushes from the weeds.' },
  { id: 'perch', name: 'Yellow Perch', kg: [0.15, 0.9], coins: 9, weight: 22, depth: [0.45, 0.8],
    spots: ['reeds', 'ledge', 'timber'], times: ['dawn', 'midday', 'dusk'], fight: 0.3,
    shape: { len: 0.72, deep: 0.62, tail: 'fork' }, paint: { back: '#7a8c2e', belly: '#f2d06b', mark: '#2e3d1e', pattern: 'bars' },
    note: 'Striped, spiny, and never alone for long.' },
  { id: 'burbot', name: 'Burbot', kg: [0.8, 5.5], coins: 16, weight: 8, depth: [0.8, 1.0],
    spots: ['basin', 'ridge'], times: ['night', 'dusk'], fight: 0.7,
    shape: { len: 1.35, deep: 0.4, tail: 'eel' }, paint: { back: '#5a4a33', belly: '#cbb98f', mark: '#2f2618', pattern: 'mottle' },
    note: 'An eel in a cod coat. Feeds hardest under aurora.' },
  { id: 'char', name: 'Arctic Char', kg: [0.6, 4.2], coins: 24, weight: 7, depth: [0.35, 0.7],
    spots: ['basin', 'ridge', 'inlet'], times: ['dawn', 'night'], fight: 0.8,
    shape: { len: 1.05, deep: 0.5, tail: 'fork' }, paint: { back: '#33566b', belly: '#e2543e', mark: '#ffd9c9', pattern: 'spots' },
    note: 'Red belly like a coal. The lake\'s prize fighter.' },
  { id: 'laketrout', name: 'Lake Trout', kg: [1.0, 11.0], coins: 20, weight: 7, depth: [0.7, 1.0],
    spots: ['basin', 'ridge'], times: ['dawn', 'midday', 'dusk'], fight: 0.9,
    shape: { len: 1.25, deep: 0.48, tail: 'fork' }, paint: { back: '#4c5e57', belly: '#cfd8cc', mark: '#eef3e4', pattern: 'spots' },
    note: 'Pale spots on grey-green. Deep, slow, heavy.' },
  { id: 'walleye', name: 'Walleye', kg: [0.7, 5.0], coins: 22, weight: 10, depth: [0.55, 0.9],
    spots: ['ledge', 'ridge', 'timber'], times: ['dusk', 'night', 'dawn'], fight: 0.65,
    shape: { len: 1.15, deep: 0.46, tail: 'fork', glassEye: true }, paint: { back: '#6b6a3d', belly: '#e6e3c2', mark: '#3d3c22', pattern: 'mottle' },
    note: 'Glassy eyes built for last light on the ledge.' },
  { id: 'whitefish', name: 'Lake Whitefish', kg: [0.5, 3.0], coins: 13, weight: 11, depth: [0.6, 0.95],
    spots: ['basin', 'ledge', 'inlet'], times: ['midday', 'dawn'], fight: 0.5,
    shape: { len: 1.0, deep: 0.52, tail: 'fork' }, paint: { back: '#7d8b8f', belly: '#eef2f0', mark: '#aebbbd', pattern: 'scales' },
    note: 'Silver sides, small mouth, sips a tiny jig.' },
  { id: 'smelt', name: 'Rainbow Smelt', kg: [0.05, 0.25], coins: 6, weight: 18, depth: [0.3, 0.65],
    spots: ['inlet', 'basin'], times: ['night', 'dusk'], fight: 0.15,
    shape: { len: 0.62, deep: 0.34, tail: 'fork' }, paint: { back: '#8fb6a8', belly: '#f4f7ee', mark: '#d98cb0', pattern: 'stripe' },
    note: 'A silver ribbon that smells faintly of cucumber.' },
  { id: 'cisco', name: 'Cisco', kg: [0.3, 1.4], coins: 11, weight: 12, depth: [0.4, 0.75],
    spots: ['basin', 'inlet', 'ledge'], times: ['dawn', 'midday'], fight: 0.4,
    shape: { len: 0.9, deep: 0.44, tail: 'fork' }, paint: { back: '#5f7d8c', belly: '#e8f0f2', mark: '#9fb6c0', pattern: 'scales' },
    note: 'Suspends in schools where the sonar sings.' },
  { id: 'brook', name: 'Brook Trout', kg: [0.3, 2.2], coins: 21, weight: 6, depth: [0.3, 0.6],
    spots: ['inlet', 'reeds'], times: ['dawn', 'dusk'], fight: 0.6,
    shape: { len: 0.95, deep: 0.5, tail: 'square' }, paint: { back: '#3f5a44', belly: '#e8763d', mark: '#f6e7b8', pattern: 'worms' },
    note: 'Worm-track back, ember fins, inlet water only.' },
  { id: 'splake', name: 'Splake', kg: [0.5, 3.6], coins: 19, weight: 5, depth: [0.5, 0.85],
    spots: ['basin', 'ledge'], times: ['dawn', 'dusk', 'midday'], fight: 0.7,
    shape: { len: 1.1, deep: 0.48, tail: 'fork' }, paint: { back: '#54655e', belly: '#d9c9a8', mark: '#f3ead2', pattern: 'spots' },
    note: 'Brook meets lake trout; fights like both.' },
  { id: 'muskie', name: 'Muskellunge', kg: [3.0, 14.0], coins: 30, weight: 2.5, depth: [0.3, 0.6],
    spots: ['reeds', 'ridge'], times: ['dusk', 'dawn'], fight: 1.0,
    shape: { len: 1.65, deep: 0.36, tail: 'fork', jaw: true }, paint: { back: '#5d6e46', belly: '#e3e6c4', mark: '#33402a', pattern: 'bars' },
    note: 'The fish of ten thousand casts. Here, of one hole.' },
  { id: 'crappie', name: 'Black Crappie', kg: [0.2, 1.1], coins: 10, weight: 14, depth: [0.4, 0.7],
    spots: ['timber', 'reeds'], times: ['dusk', 'night', 'dawn'], fight: 0.35,
    shape: { len: 0.7, deep: 0.78, tail: 'round' }, paint: { back: '#5c6e5a', belly: '#e8ecd9', mark: '#26331f', pattern: 'mottle' },
    note: 'Paper mouth, speckled sides, timber tenant.' },
  { id: 'bluegill', name: 'Bluegill', kg: [0.1, 0.6], coins: 7, weight: 16, depth: [0.35, 0.65],
    spots: ['reeds', 'timber'], times: ['midday', 'dawn'], fight: 0.28,
    shape: { len: 0.62, deep: 0.85, tail: 'round' }, paint: { back: '#3e5f74', belly: '#f0b95e', mark: '#1d2f3d', pattern: 'bars' },
    note: 'A blue ear flap and a sideways grudge.' },
  { id: 'catfish', name: 'Channel Catfish', kg: [0.8, 6.5], coins: 15, weight: 5, depth: [0.8, 1.0],
    spots: ['inlet', 'timber', 'basin'], times: ['night', 'dusk'], fight: 0.75,
    shape: { len: 1.2, deep: 0.46, tail: 'fork', whiskers: true }, paint: { back: '#5a6470', belly: '#d5dade', mark: '#39414a', pattern: 'spots' },
    note: 'Whiskers tasting the current for your jig.' },
  { id: 'sturgeon', name: 'Lake Sturgeon', kg: [4.0, 22.0], coins: 34, weight: 1.6, depth: [0.85, 1.0],
    spots: ['basin', 'inlet'], times: ['night', 'dawn'], fight: 1.0,
    shape: { len: 1.7, deep: 0.4, tail: 'shark' }, paint: { back: '#6e6250', belly: '#e0d6bd', mark: '#4a4032', pattern: 'armor' },
    note: 'Armoured, ancient, and barely fits the hole.' },
  { id: 'sauger', name: 'Sauger', kg: [0.3, 1.8], coins: 17, weight: 8, depth: [0.6, 0.9],
    spots: ['ledge', 'inlet'], times: ['dusk', 'night'], fight: 0.5,
    shape: { len: 0.95, deep: 0.44, tail: 'fork', glassEye: true }, paint: { back: '#6a5f3d', belly: '#e9e2c4', mark: '#3a331f', pattern: 'saddles' },
    note: 'A walleye cousin in a saddle-pattern coat.' },
  { id: 'goldeye', name: 'Goldeye', kg: [0.25, 1.0], coins: 12, weight: 7, depth: [0.25, 0.55],
    spots: ['inlet', 'reeds'], times: ['dusk', 'midday'], fight: 0.42,
    shape: { len: 0.85, deep: 0.5, tail: 'fork', goldEye: true }, paint: { back: '#7c8a7a', belly: '#f2ecd8', mark: '#c8a83c', pattern: 'scales' },
    note: 'One gold eye on the jig, one on the exit.' },
  { id: 'rainbow', name: 'Rainbow Trout', kg: [0.4, 3.4], coins: 20, weight: 6, depth: [0.3, 0.65],
    spots: ['inlet', 'ledge', 'ridge'], times: ['dawn', 'midday'], fight: 0.72,
    shape: { len: 1.05, deep: 0.5, tail: 'square' }, paint: { back: '#4d6b63', belly: '#eef0e2', mark: '#e27a9a', pattern: 'stripe' },
    note: 'A pink river painted down its flank.' },
  { id: 'pumpkinseed', name: 'Pumpkinseed', kg: [0.08, 0.45], coins: 8, weight: 12, depth: [0.35, 0.6],
    spots: ['reeds', 'timber'], times: ['midday', 'dawn', 'dusk'], fight: 0.24,
    shape: { len: 0.6, deep: 0.88, tail: 'round' }, paint: { back: '#4a6e4f', belly: '#f2a541', mark: '#b03a2e', pattern: 'mottle' },
    note: 'Sunset colours in a fish the size of a seed.' },
];

// Human depth read for the HUD: where in the column a fraction sits.
export function depthLabel(frac, spot) {
  const metres = (frac * spot.depthMax).toFixed(1);
  const band = frac < 0.3 ? 'just under the ice' : frac < 0.62 ? 'mid-water' : 'near bottom';
  return `${metres} m · ${band}`;
}

export function spotById(id) { return SPOTS.find((s) => s.id === id) || SPOTS[0]; }
export function timeById(id) { return TIMES.find((t) => t.id === id) || TIMES[0]; }
export function speciesById(id) { return SPECIES.find((s) => s.id === id) || SPECIES[0]; }

// Who is feeding at this hole, this watch? Falls back gracefully so a hole
// is never dead — off-watch fish still wander through, just rarely.
export function feedingPool(spotId, timeId) {
  const pool = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spotId)) continue;
    const onWatch = sp.times.includes(timeId);
    pool.push({ species: sp, weight: sp.weight * (onWatch ? 1 : 0.18) });
  }
  return pool;
}

// Weighted pick from the pool; rng is injected so screenshot scenes stay seeded.
export function rollSpecies(spotId, timeId, rng) {
  const pool = feedingPool(spotId, timeId);
  let total = 0;
  for (const entry of pool) total += entry.weight;
  let needle = rng() * total;
  for (const entry of pool) {
    needle -= entry.weight;
    if (needle <= 0) return entry.species;
  }
  return pool[pool.length - 1].species;
}

// Size rolls lean small; the giants are earned. Returns kg with 2 decimals.
export function rollWeightKg(species, rng) {
  const lean = Math.pow(rng(), 1.6);
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * lean;
  return Math.round(kg * 100) / 100;
}

// What the fish is worth at the sled: per-kg rate, trophy bonus over 75% size.
export function coinValue(species, kg) {
  const span = species.kg[1] - species.kg[0];
  const frac = span > 0 ? (kg - species.kg[0]) / span : 0;
  const trophy = frac > 0.75 ? 1.6 : 1;
  return Math.max(2, Math.round(kg * species.coins * trophy));
}
