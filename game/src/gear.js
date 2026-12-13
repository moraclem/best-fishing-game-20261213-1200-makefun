// The tackle shop: rods change the cast, lures change what bites, line changes
// how much tension a fight can hold. Every item is a real lever in cast.js and
// fight.js, priced so a good day buys the next tier and a great day buys two.

export const RODS = [
  { id: 'rod-bamboo', kind: 'rod', name: 'Bamboo Cane', price: 0, castRange: 0.62, powerControl: 0.8,
    blurb: 'Grandfather\'s cane. Short cast, soft tip, zero shame.' },
  { id: 'rod-harbor', kind: 'rod', name: 'Harbor Glass Rod', price: 140, castRange: 0.8, powerControl: 1.0,
    blurb: 'Fiberglass with a forgiving bend. Casts past the moored boats.' },
  { id: 'rod-carbon', kind: 'rod', name: 'Carbon Ledger Rod', price: 420, castRange: 1.0, powerControl: 1.25,
    blurb: 'Feather-light carbon. Full-water casts, power meter crawls.' },
];

export const LURES = [
  { id: 'lure-bread', kind: 'lure', name: 'Bread Ball', price: 0, bias: 'none', biteSpeed: 1.0,
    blurb: 'Yesterday\'s loaf. Everything nibbles, nothing commits.' },
  { id: 'lure-shrimp', kind: 'lure', name: 'Live Shrimp', price: 90, bias: 'shallow', biteSpeed: 1.35,
    blurb: 'Kicks near the surface. Fast bites from shallow feeders.' },
  { id: 'lure-jig', kind: 'lure', name: 'Deep Glow Jig', price: 210, bias: 'deep', biteSpeed: 1.1,
    blurb: 'Sinks like a stone and glows. Bottom fish cannot resist.' },
  { id: 'lure-spoon', kind: 'lure', name: 'Silver Spoon', price: 340, bias: 'big', biteSpeed: 0.95,
    blurb: 'Flashes like a fleeing sprat. Big predators take the bait.' },
  { id: 'lure-moon', kind: 'lure', name: 'Moon Moth Fly', price: 560, bias: 'rare', biteSpeed: 0.85,
    blurb: 'Tied from pale moth wing. Rare fish rise for it at any hour.' },
];

export const LINES = [
  { id: 'line-cotton', kind: 'line', name: 'Cotton Twine', price: 0, tensionLimit: 62,
    blurb: 'Snaps if you look at it sternly. Reel with manners.' },
  { id: 'line-nylon', kind: 'line', name: 'Harbor Nylon', price: 120, tensionLimit: 82,
    blurb: 'Honest nylon. Holds a snapper, argues with a grouper.' },
  { id: 'line-braid', kind: 'line', name: 'Ledger Braid', price: 380, tensionLimit: 110,
    blurb: 'Braided cord rated for tuna. The rod bends before it parts.' },
];

export const ALL_GEAR = [...RODS, ...LURES, ...LINES];
export const gearById = (id) => ALL_GEAR.find((g) => g.id === id);

/** The three shop shelves in display order, each with its heading. */
export const SHELVES = [
  { kind: 'rod', title: 'RODS — change the cast', items: RODS },
  { kind: 'lure', title: 'LURES — change what bites', items: LURES },
  { kind: 'line', title: 'LINE — change the fight', items: LINES },
];

/** One-line stat summary shown on a shop card. */
export function gearStat(item) {
  if (item.kind === 'rod') return `reach ${Math.round(item.castRange * 100)}% · control x${item.powerControl}`;
  if (item.kind === 'lure') return `${item.bias} bias · bites x${item.biteSpeed}`;
  return `holds tension to ${item.tensionLimit}`;
}
