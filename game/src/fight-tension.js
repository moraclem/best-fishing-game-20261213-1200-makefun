// fight-tension.js — one job: the fight you read, not mash.
// The hooked fish cycles resting → pulling → surging. Reel while it rests,
// give line while it surges, steer it clear of the timber and the ice edge.
// Tension is the whole story: pin it in the red and the line parts.

export const MOODS = {
  resting: { label: 'RESTING', colour: '#57d98a' },
  pulling: { label: 'PULLING', colour: '#f2c94c' },
  surging: { label: 'SURGING!', colour: '#ff5340' },
};

export function createFight(species, kg, rng) {
  const sizeFrac = Math.min(1, kg / Math.max(0.4, species.kg[1]));
  return {
    species,
    kg,
    // Metres of line between fish and hole; land it at zero.
    dist: 4.0 + species.fight * 3.4 + sizeFrac * 2.2,
    startDist: 0,
    tension: 0.34,
    mood: 'pulling',
    moodTimer: 1.1,
    fishX: 612 + (rng() < 0.5 ? -1 : 1) * (120 + rng() * 160),
    fishVelX: 0,
    fishDepth: Math.min(0.92, (species.depth[0] + species.depth[1]) / 2 + 0.08),
    fishDir: 1,
    wag: rng() * 6,
    dangerTime: 0,     // seconds spent pinned at max tension
    slackTime: 0,      // seconds of near-zero tension while it pulls
    strength: 0.45 + species.fight * 0.75 + sizeFrac * 0.55,
    outcome: null,     // 'landed' | 'snapped' | 'shook' | 'snagged'
    reelClickAcc: 0,
  };
}

// env: { dt, reeling, steer (-1/0/1), reelSpeed, tensionCap, holeX, hazardX }
// hazardX is where the timber/ice edge waits, or null on open spots.
export function updateFight(fight, env) {
  if (fight.outcome) return fight.outcome;
  const dt = env.dt;
  if (!fight.startDist) fight.startDist = fight.dist;
  fight.wag += dt * (fight.mood === 'surging' ? 13 : fight.mood === 'pulling' ? 8 : 4.5);

  // Mood cycle: stronger fish surge oftener and rest shorter.
  fight.moodTimer -= dt;
  if (fight.moodTimer <= 0) {
    const roll = Math.random();
    if (fight.mood === 'resting') {
      fight.mood = roll < 0.62 ? 'pulling' : 'surging';
      fight.moodTimer = fight.mood === 'surging' ? 0.9 + Math.random() * 0.8 : 1.4 + Math.random() * 1.4;
    } else if (fight.mood === 'pulling') {
      fight.mood = roll < 0.42 + fight.strength * 0.22 ? 'surging' : 'resting';
      fight.moodTimer = fight.mood === 'surging' ? 0.8 + Math.random() * 0.9 : 1.5 + Math.random() * 1.6;
    } else {
      fight.mood = roll < 0.7 ? 'resting' : 'pulling';
      fight.moodTimer = 1.3 + Math.random() * 1.5;
    }
  }

  const moodLoad = fight.mood === 'surging' ? 0.62 : fight.mood === 'pulling' ? 0.30 : 0.07;
  if (env.reeling) {
    // Reeling gains line, fastest against a resting fish, and loads tension.
    const gain = env.reelSpeed * (fight.mood === 'resting' ? 1.25 : fight.mood === 'pulling' ? 0.62 : 0.16);
    fight.dist = Math.max(0, fight.dist - gain * dt);
    fight.tension += dt * (0.34 + moodLoad * fight.strength) / env.tensionCap;
    fight.reelClickAcc += gain * dt;
  } else {
    // Giving line bleeds tension; a surging fish takes line back.
    fight.tension -= dt * (fight.mood === 'surging' ? 0.55 : 0.85);
    if (fight.mood === 'surging') fight.dist += dt * 1.15 * fight.strength;
    else if (fight.mood === 'pulling') fight.dist += dt * 0.22;
  }
  // The fish's own weight keeps a floor under tension near the hole.
  const floor = 0.10 + (1 - fight.dist / Math.max(1, fight.startDist)) * 0.16 * fight.strength;
  fight.tension = Math.max(floor, Math.min(1.08, fight.tension));

  // Steering: the fish runs for cover; A/D drags it back toward open water.
  const coverPull = env.hazardX !== null && env.hazardX !== undefined
    ? Math.sign(env.hazardX - fight.fishX) * (fight.mood === 'surging' ? 95 : 34)
    : Math.sin(fight.wag * 0.35) * 40;
  // Momentum: surges carry, steering drags against real inertia.
  const accel = coverPull * 2.6 + env.steer * 420;
  fight.fishVelX += accel * dt;
  fight.fishVelX *= Math.max(0, 1 - dt * 1.9); // water drag
  fight.fishX += fight.fishVelX * dt;
  // Reeling also walks the fish toward the hole horizontally.
  if (env.reeling) fight.fishX += (env.holeX - fight.fishX) * dt * 0.35;
  fight.fishX = Math.max(90, Math.min(1190, fight.fishX));
  fight.fishDir = fight.fishX < env.holeX ? 1 : -1;
  // Depth follows line out: less line, higher fish.
  const targetDepth = 0.06 + 0.86 * (fight.dist / Math.max(1, fight.startDist));
  fight.fishDepth += (targetDepth - fight.fishDepth) * Math.min(1, dt * 1.6);

  // Failure reads: pinned tension snaps, dead slack shakes the hook,
  // and a fish that reaches cover under load snags you solid.
  if (fight.tension >= 1) {
    fight.dangerTime += dt;
    if (fight.dangerTime > 0.38) fight.outcome = 'snapped';
  } else {
    fight.dangerTime = Math.max(0, fight.dangerTime - dt * 1.6);
  }
  if (fight.tension < 0.13 && fight.mood !== 'resting') {
    fight.slackTime += dt;
    if (fight.slackTime > 2.4) fight.outcome = 'shook';
  } else {
    fight.slackTime = Math.max(0, fight.slackTime - dt);
  }
  if (env.hazardX !== null && env.hazardX !== undefined
      && Math.abs(fight.fishX - env.hazardX) < 42 && fight.tension > 0.55) {
    fight.outcome = 'snagged';
  }
  if (fight.dist <= 0.25 && !fight.outcome) fight.outcome = 'landed';
  return fight.outcome;
}

export function fightHint(fight) {
  if (fight.tension > 0.86) return 'RED LINE — release to give line!';
  if (fight.mood === 'surging') return 'Surging! Ease off, let it run';
  if (fight.mood === 'resting') return 'Resting — reel now, steady pressure';
  if (fight.slackTime > 1.1) return 'Too slack — it will shake the hook!';
  return 'Pulling — short reels, watch the gauge';
}
