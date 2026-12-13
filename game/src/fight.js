// The fight: a fish with stamina and moods. It runs, rests, dives and leaps;
// the angler reads the mood arrow and chooses — reel (gain line, tension
// climbs) or give line (tension falls, fish recovers a little). Reeling into
// a run spikes tension toward the line's limit; reeling a resting or just-
// landed-from-a-leap fish is how ground is won. Mashing loses. Reading wins.

import { rollWeightKg, catchValue } from './species.js';
import { equippedGear } from './state.js';
import { WATER_Y, FLOOR_Y, ROD_TIP } from './cast.js';

export const MOODS = {
  run: { label: 'RUNNING — give line!', color: '#ff5a4a' },
  rest: { label: 'RESTING — reel now!', color: '#7fe08a' },
  dive: { label: 'DIVING — ease off!', color: '#ffb04a' },
  leap: { label: 'LEAPING — hold steady!', color: '#6ad2ff' },
  tired: { label: 'TIRED — bring it in!', color: '#ffe27a' },
};

/** Hook set: build the fight from the species that bit and where the lure was. */
export function beginFight(state, species) {
  const kg = rollWeightKg(species, state.rng);
  const strength = species.fight * (0.7 + kg / species.kg[1] * 0.7);
  state.mode = 'fight';
  state.fight = {
    species, kg, value: catchValue(species, kg),
    distance: 0.72,               // 1 = far water, 0 = at the pier
    tension: 18,
    stamina: 1,
    mood: 'run',
    moodTime: 0,
    moodLength: 1.6,
    fishX: state.cast ? state.cast.lureX : 900,
    fishY: state.cast ? state.cast.lureY : WATER_Y + 90,
    fishVX: 0, fishVY: 0,
    leapT: -1,
    strainTime: 0,
    strength,
    splashCooldown: 0,
  };
  state.hint = 'Hold SPACE to reel, release to give line. Watch the mood!';
  return state.fight;
}

function pickMood(state, fight) {
  const r = state.rng();
  if (fight.stamina < 0.22) return { mood: 'tired', length: 2.6 };
  if (r < 0.38) return { mood: 'run', length: 1.2 + state.rng() * 1.4 };
  if (r < 0.62) return { mood: 'rest', length: 1.4 + state.rng() * 1.6 };
  if (r < 0.82) return { mood: 'dive', length: 1.1 + state.rng() * 1.1 };
  return { mood: 'leap', length: 0.95 };
}

/**
 * One fight step. input.reel is the held button.
 * Returns 'landed' | 'snapped' | 'escaped' | 'leap-splash' | null.
 */
export function stepFight(state, dt, input) {
  const fight = state.fight;
  if (!fight) return null;
  const line = equippedGear(state, 'line');
  const limit = line.tensionLimit;
  let event = null;

  fight.moodTime += dt;
  if (fight.moodTime >= fight.moodLength) {
    const next = pickMood(state, fight);
    fight.mood = next.mood;
    fight.moodLength = next.length;
    fight.moodTime = 0;
    if (fight.mood === 'leap') { fight.leapT = 0; event = 'leap'; }
  }

  const s = fight.strength;
  const moodPull = { run: 26, dive: 18, leap: 6, rest: -4, tired: -10 }[fight.mood] * s;
  if (input.reel) {
    // Reeling gains line, but against a run or dive the tension climbs fast.
    const gain = fight.mood === 'rest' || fight.mood === 'tired' ? 0.145
      : fight.mood === 'leap' ? 0.055 : 0.034;
    fight.distance -= gain * dt * (1.3 - s * 0.32);
    fight.tension += (11 + Math.max(0, moodPull) * 1.35) * dt;
    fight.stamina -= dt * (fight.mood === 'rest' || fight.mood === 'tired' ? 0.07 : 0.036);
  } else {
    fight.tension -= 34 * dt;
    fight.distance += (fight.mood === 'run' ? 0.038 : fight.mood === 'dive' ? 0.02 : 0.004) * s * dt;
    fight.stamina += dt * 0.012; // a rested fish recovers a breath
  }
  fight.tension += moodPull * 0.35 * dt;
  fight.tension = Math.max(0, Math.min(limit + 30, fight.tension));
  fight.stamina = Math.max(0, Math.min(1, fight.stamina));
  fight.distance = Math.max(0, Math.min(1.05, fight.distance));

  // Sustained over-limit tension parts the line; a brief spike only warns.
  if (fight.tension > limit) {
    fight.strainTime += dt;
    if (fight.strainTime > 0.55) return 'snapped';
  } else {
    fight.strainTime = Math.max(0, fight.strainTime - dt * 2);
  }
  if (fight.distance >= 1.05) return 'escaped';
  if (fight.distance <= 0.02) return 'landed';

  // Fish position: distance maps to x, mood shapes the depth and the leap arc.
  const targetX = ROD_TIP.x + 130 + fight.distance * 700;
  let targetY = WATER_Y + 60 + (fight.mood === 'dive' ? 120 : fight.mood === 'rest' ? 40 : 75);
  if (fight.mood === 'leap' && fight.leapT >= 0) {
    fight.leapT += dt / fight.moodLength;
    const t = Math.min(1, fight.leapT);
    targetY = WATER_Y + 26 - Math.sin(t * Math.PI) * 168;
    if (t >= 1 && fight.leapT - dt / fight.moodLength < 1) event = 'leap-splash';
  }
  fight.fishX += (targetX - fight.fishX) * Math.min(1, dt * 3.2);
  fight.fishY += (targetY - fight.fishY) * Math.min(1, dt * (fight.mood === 'leap' ? 9 : 2.4));
  fight.fishY = Math.min(FLOOR_Y - 16, fight.fishY);
  return event;
}

/** Tension as a 0..1 fraction of the equipped line's limit, for the meter. */
export function tensionFraction(state) {
  if (!state.fight) return 0;
  return state.fight.tension / equippedGear(state, 'line').tensionLimit;
}
