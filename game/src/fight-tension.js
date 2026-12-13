// fight-tension.js — the heart of SKYHOOK: once hooked, a sky-fish cycles
// through moods the angler must read. It rests (reel freely), pulls (reel
// gently), surges (give line or the tension snaps it) and tires as its
// stamina drains. Steering against its run eases the line; reeling into a
// surge spikes tension toward the break point.

export const MOOD_RESTING = 'resting';
export const MOOD_PULLING = 'pulling';
export const MOOD_SURGING = 'surging';
export const MOOD_TIRED = 'tired';

export const MOOD_LABELS = {
  resting: 'RESTING — reel now!',
  pulling: 'PULLING — reel gently',
  surging: 'SURGING — give line!',
  tired: 'TIRED — bring it in!',
};

export function startFight(species, weightKg, tensionBonus) {
  const heft = Math.min(1.6, 0.35 + weightKg / 9);
  return {
    species,
    weightKg,
    distance: 1,
    stamina: 1,
    tension: 0.25,
    mood: MOOD_PULLING,
    moodTimer: 1.6,
    runDirection: 1,
    breakPoint: 1 + tensionBonus,
    strength: species.temper * heft,
    leapTimer: 2.2,
    leaping: 0,
  };
}

function nextMood(fight, roll) {
  if (fight.stamina < 0.22) return MOOD_TIRED;
  const surgeChance = 0.16 + fight.strength * 0.3;
  if (roll < surgeChance) return MOOD_SURGING;
  if (roll < surgeChance + 0.34) return MOOD_RESTING;
  return MOOD_PULLING;
}

// Advance the fight one step. input: { reeling, giving, steer } where steer
// is -1, 0 or 1. Returns 'landed', 'snapped', 'escaped' or null.
export function stepFight(fight, input, dt, roll) {
  fight.moodTimer -= dt;
  if (fight.moodTimer <= 0) {
    fight.mood = nextMood(fight, roll());
    fight.moodTimer = fight.mood === MOOD_SURGING ? 0.9 + roll() * 0.7 : 1.4 + roll() * 1.6;
    if (roll() < 0.55) fight.runDirection *= -1;
  }
  fight.leapTimer -= dt;
  if (fight.leapTimer <= 0 && fight.mood === MOOD_SURGING) {
    fight.leaping = 0.85;
    fight.leapTimer = 2.4 + roll() * 2;
  }
  if (fight.leaping > 0) fight.leaping -= dt;

  const steerHelp = input.steer === -fight.runDirection ? 0.35 : input.steer === fight.runDirection ? -0.3 : 0;
  let tensionDelta = -0.55 * dt;
  let distanceDelta = 0;
  let staminaDelta = -0.012 * dt;

  if (fight.mood === MOOD_SURGING) {
    tensionDelta += (0.55 + fight.strength * 0.75) * dt;
    distanceDelta += 0.045 * dt;
    staminaDelta -= 0.05 * dt;
    if (input.giving) { tensionDelta -= 1.15 * dt; distanceDelta += 0.05 * dt; }
    if (input.reeling) tensionDelta += 0.85 * dt;
  } else if (fight.mood === MOOD_PULLING) {
    tensionDelta += (0.16 + fight.strength * 0.3) * dt;
    if (input.reeling) { distanceDelta -= 0.075 * dt; tensionDelta += 0.22 * dt; staminaDelta -= 0.045 * dt; }
    if (input.giving) { tensionDelta -= 0.5 * dt; distanceDelta += 0.03 * dt; }
  } else if (fight.mood === MOOD_RESTING) {
    if (input.reeling) { distanceDelta -= 0.13 * dt; tensionDelta += 0.05 * dt; staminaDelta -= 0.06 * dt; }
  } else if (fight.mood === MOOD_TIRED) {
    if (input.reeling) { distanceDelta -= 0.17 * dt; staminaDelta -= 0.08 * dt; }
    tensionDelta -= 0.2 * dt;
  }
  tensionDelta -= steerHelp * dt;

  fight.tension = clamp(fight.tension + tensionDelta, 0, fight.breakPoint + 0.4);
  fight.distance = clamp(fight.distance + distanceDelta, 0, 1.25);
  fight.stamina = clamp(fight.stamina + staminaDelta, 0, 1);

  if (fight.tension >= fight.breakPoint) return 'snapped';
  if (fight.distance >= 1.24) return 'escaped';
  if (fight.distance <= 0.02) return 'landed';
  return null;
}

export function tensionDanger(fight) {
  return clamp(fight.tension / fight.breakPoint, 0, 1);
}

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}
