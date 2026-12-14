// save-state.js — one job: remember the angler between visits.
// Coins, gear tiers, the codex of landed species and the day counter live in
// localStorage under a versioned key; a corrupt or old save falls back clean.

const SAVE_KEY = 'glacierline-save-v1';

export function freshSave() {
  return {
    version: 1,
    coins: 40,
    day: 1,
    gear: { rod: 0, line: 0, jig: 0, auger: 0, sonar: 0, heater: 0 },
    codex: {},          // speciesId -> { count, bestKg }
    totalCaught: 0,
    totalEarned: 0,
    bestDayWorth: 0,
  };
}

export function loadSave(storage) {
  try {
    const raw = (storage || window.localStorage).getItem(SAVE_KEY);
    if (!raw) return freshSave();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1) return freshSave();
    const base = freshSave();
    const merged = {
      ...base,
      ...parsed,
      gear: { ...base.gear, ...(parsed.gear || {}) },
      codex: parsed.codex && typeof parsed.codex === 'object' ? parsed.codex : {},
    };
    // Clamp anything a hand-edited save could break the economy with.
    merged.coins = Math.max(0, Math.floor(merged.coins) || 0);
    merged.day = Math.max(1, Math.floor(merged.day) || 1);
    for (const key of Object.keys(merged.gear)) {
      merged.gear[key] = Math.max(0, Math.min(2, Math.floor(merged.gear[key]) || 0));
    }
    return merged;
  } catch (err) {
    return freshSave();
  }
}

export function storeSave(save, storage) {
  try {
    (storage || window.localStorage).setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch (err) {
    return false; // private mode etc. — the day still plays, it just forgets
  }
}

// Record a landed fish into the codex. Returns true when it is a new species.
export function recordCatch(save, speciesId, kg, coins) {
  const slot = save.codex[speciesId];
  const isNew = !slot;
  if (isNew) save.codex[speciesId] = { count: 1, bestKg: kg };
  else {
    slot.count += 1;
    if (kg > slot.bestKg) slot.bestKg = kg;
  }
  save.totalCaught += 1;
  save.totalEarned += coins;
  save.coins += coins;
  return isNew;
}

export function codexProgress(save, speciesTotal) {
  return { found: Object.keys(save.codex).length, total: speciesTotal };
}
