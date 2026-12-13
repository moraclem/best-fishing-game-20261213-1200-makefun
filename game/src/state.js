// One object holds the whole harbor day: coins, gear, the catch log, the day
// clock, daily orders, and the live cast/fight. Save data is versioned and
// written on every catch and purchase, so closing the tab loses nothing.

import { PHASES, SPOTS, CASTS_PER_PHASE, nextPhase } from './spots.js';
import { SPECIES, speciesById } from './species.js';
import { gearById } from './gear.js';

export const SAVE_KEY = 'tideledger-save-v1';

/** Deterministic rng (mulberry32) so screenshot scenes and tests replay exactly. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function freshState(seed = 20261213) {
  return {
    rng: makeRng(seed),
    seed,
    day: 1,
    phaseIndex: 0,
    castsLeftInPhase: CASTS_PER_PHASE,
    spotId: 'pier',
    coins: 60,
    owned: ['rod-bamboo', 'lure-bread', 'line-cotton'],
    equipped: { rod: 'rod-bamboo', lure: 'lure-bread', line: 'line-cotton' },
    log: [],            // {speciesId, kg, value, day, phaseId, spotId, stars}
    seenSpecies: {},    // speciesId -> best kg
    dayCatchCount: 0,
    dayValue: 0,
    totalCasts: 0,
    orders: [],
    mode: 'idle',       // idle | charging | flying | sinking | waiting | bite | fight | landed | message
    overlay: null,      // null | 'spots' | 'shop' | 'log' | 'help'
    paused: false,
    muted: false,
    cast: null,         // live cast object from cast.js
    fight: null,        // live fight object from fight.js
    lastCatch: null,
    message: null,      // {title, body, until}
    hint: 'Hold SPACE to charge the cast — release to throw.',
    shake: 0,
    particles: [],
    time: 0,
  };
}

export const phase = (state) => PHASES[state.phaseIndex];
export const spot = (state) => SPOTS.find((s) => s.id === state.spotId);
export const equippedGear = (state, kind) => gearById(state.equipped[kind]);

/** Three daily orders from the harbor kitchen: species + count, bonus on completion. */
export function rollOrders(state) {
  const pool = SPECIES.filter((s) => s.rarity <= 3);
  const orders = [];
  const used = new Set();
  while (orders.length < 3) {
    const sp = pool[Math.floor(state.rng() * pool.length)];
    if (used.has(sp.id)) continue;
    used.add(sp.id);
    const need = sp.rarity >= 3 ? 1 : 2;
    orders.push({ speciesId: sp.id, need, got: 0, bonus: 40 + sp.rarity * 35, done: false });
  }
  state.orders = orders;
  return orders;
}

/** Record a landed catch: coins, log, species record, order progress. Returns a summary. */
export function recordCatch(state, species, kg, value) {
  const isNew = !(species.id in state.seenSpecies);
  const isRecord = !isNew && kg > state.seenSpecies[species.id];
  if (isNew || isRecord) state.seenSpecies[species.id] = kg;
  const stars = kg >= species.kg[0] + (species.kg[1] - species.kg[0]) * 0.8 ? 3
    : kg >= species.kg[0] + (species.kg[1] - species.kg[0]) * 0.5 ? 2 : 1;
  const entry = {
    speciesId: species.id, kg, value, stars,
    day: state.day, phaseId: phase(state).id, spotId: state.spotId,
  };
  state.log.push(entry);
  state.coins += value;
  state.dayCatchCount += 1;
  state.dayValue += value;
  let orderBonus = 0;
  for (const order of state.orders) {
    if (order.done || order.speciesId !== species.id) continue;
    order.got += 1;
    if (order.got >= order.need) {
      order.done = true;
      orderBonus += order.bonus;
      state.coins += order.bonus;
      state.dayValue += order.bonus;
    }
  }
  state.lastCatch = { ...entry, species, isNew, isRecord, orderBonus };
  saveGame(state);
  return state.lastCatch;
}

/** Spend one cast; turn the light when the phase runs out. Returns an event string or null. */
export function spendCast(state) {
  state.totalCasts += 1;
  state.castsLeftInPhase -= 1;
  if (state.castsLeftInPhase > 0) return null;
  const { phaseIndex, newDay } = nextPhase(state.phaseIndex);
  state.phaseIndex = phaseIndex;
  state.castsLeftInPhase = CASTS_PER_PHASE;
  if (newDay) {
    state.day += 1;
    state.dayCatchCount = 0;
    state.dayValue = 0;
    rollOrders(state);
    saveGame(state);
    return 'new-day';
  }
  return 'phase';
}

/** Buy or equip a shop item. Returns 'bought' | 'equipped' | 'poor'. */
export function buyOrEquip(state, item) {
  if (!state.owned.includes(item.id)) {
    if (state.coins < item.price) return 'poor';
    state.coins -= item.price;
    state.owned.push(item.id);
    state.equipped[item.kind] = item.id;
    saveGame(state);
    return 'bought';
  }
  state.equipped[item.kind] = item.id;
  saveGame(state);
  return 'equipped';
}

export function saveGame(state) {
  try {
    const data = {
      v: 1, day: state.day, coins: state.coins, owned: state.owned,
      equipped: state.equipped, log: state.log.slice(-200),
      seenSpecies: state.seenSpecies, muted: state.muted,
      phaseIndex: state.phaseIndex, spotId: state.spotId,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch { /* private mode: the day still plays, it just does not persist */ }
}

export function loadGame(state) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (data.v !== 1) return false;
    state.day = data.day || 1;
    state.coins = data.coins ?? 60;
    state.owned = data.owned || state.owned;
    state.equipped = data.equipped || state.equipped;
    state.log = (data.log || []).filter((e) => speciesById(e.speciesId));
    state.seenSpecies = data.seenSpecies || {};
    state.muted = !!data.muted;
    if (Number.isInteger(data.phaseIndex) && data.phaseIndex >= 0 && data.phaseIndex < PHASES.length) {
      state.phaseIndex = data.phaseIndex;
    }
    if (SPOTS.some((s) => s.id === data.spotId)) state.spotId = data.spotId;
    return true;
  } catch {
    return false;
  }
}

/** Ledger totals for the HUD and log panel. */
export function ledgerTotals(state) {
  const speciesCount = Object.keys(state.seenSpecies).length;
  const logValue = state.log.reduce((sum, e) => sum + e.value, 0);
  const best = state.log.reduce((top, e) => (top && top.value >= e.value ? top : e), null);
  return { speciesCount, logValue, best, catches: state.log.length };
}
