// save-state.js — the angler's persistent ledger: coins, owned and equipped
// gear, the species codex (best weight per kind), lifetime catches and the
// day counter. Stored in localStorage under one versioned key; a corrupt or
// missing save falls back to a fresh ledger instead of breaking the game.

const SAVE_KEY = 'skyhook-ledger-v1';

export function freshLedger() {
  return {
    coins: 60,
    day: 1,
    lifetimeCatches: 0,
    ownedGear: ['rod-bamboo', 'line-hemp', 'lure-crumb'],
    equipped: { rod: 'rod-bamboo', line: 'line-hemp', lure: 'lure-crumb' },
    codex: {},
    bestDayCoins: 0,
  };
}

export function loadLedger(storage) {
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return freshLedger();
    const parsed = JSON.parse(raw);
    const base = freshLedger();
    return {
      ...base,
      ...parsed,
      equipped: { ...base.equipped, ...(parsed.equipped || {}) },
      ownedGear: Array.isArray(parsed.ownedGear) ? parsed.ownedGear : base.ownedGear,
      codex: parsed.codex && typeof parsed.codex === 'object' ? parsed.codex : {},
    };
  } catch {
    return freshLedger();
  }
}

export function storeLedger(storage, ledger) {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(ledger));
  } catch {
    // Private mode or a full store: the day still plays, it just won't persist.
  }
}

export function recordCatchInCodex(ledger, speciesName, weightKg) {
  const previous = ledger.codex[speciesName];
  const isNewSpecies = previous === undefined;
  const isRecord = isNewSpecies || weightKg > previous.bestKg;
  ledger.codex[speciesName] = {
    count: (previous ? previous.count : 0) + 1,
    bestKg: Math.max(previous ? previous.bestKg : 0, weightKg),
  };
  ledger.lifetimeCatches += 1;
  return { isNewSpecies, isRecord };
}

export function codexProgress(ledger, totalSpecies) {
  const found = Object.keys(ledger.codex).length;
  return { found, total: totalSpecies, share: totalSpecies ? found / totalSpecies : 0 };
}
