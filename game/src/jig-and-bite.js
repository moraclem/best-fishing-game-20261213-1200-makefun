// jig-and-bite.js — one job: the tease. A shadow fish sizes up your jig;
// depth match and a steady jigging rhythm build its interest, frantic
// mashing spooks it, and a full interest meter becomes a bite you must read.

export function createAttraction(species, rng) {
  const depthBand = species.depth;
  return {
    species,
    interest: 0.08,
    spook: 0,
    // The curious fish cruises in from one side at its preferred depth.
    fishX: rng() < 0.5 ? 140 : 1140,
    fishVelX: 0,
    fishDepth: (depthBand[0] + depthBand[1]) / 2,
    fishDir: 1,
    wag: rng() * 6,
    lastTapAt: -10,
    rhythm: 0,        // 0..1, how metronome-steady recent taps were
    taps: 0,
    state: 'circling', // circling -> closing -> bite
    biteTimer: 0,
  };
}

// One jig tap: lift the lure. Returns 'good' | 'frantic' | 'plain' so the
// caller can tick the right sound and flash the rhythm read.
export function jigTap(att, nowSec, jigDepthFrac) {
  const gap = nowSec - att.lastTapAt;
  att.lastTapAt = nowSec;
  att.taps += 1;
  if (gap < 0.24) {
    att.spook = Math.min(1, att.spook + 0.34);
    att.rhythm = Math.max(0, att.rhythm - 0.3);
    return 'frantic';
  }
  // Sweet rhythm: a lift roughly every 0.7–1.3 seconds reads as wounded prey.
  const sweet = gap >= 0.55 && gap <= 1.45;
  att.rhythm = Math.min(1, att.rhythm + (sweet ? 0.34 : 0.1));
  const depthGap = Math.abs(jigDepthFrac - att.fishDepth);
  const depthMatch = Math.max(0, 1 - depthGap * 2.6);
  att.pendingGain = (0.05 + 0.16 * att.rhythm) * (0.25 + 0.75 * depthMatch);
  return sweet && depthMatch > 0.55 ? 'good' : 'plain';
}

// Advance the tease. env: { jigDepthFrac, jigX, attractMul, biteMul, dt, rng }
// Returns 'bite' on the frame the fish commits, else null.
export function updateAttraction(att, env) {
  const dt = env.dt;
  att.wag += dt * (4 + att.interest * 5);
  att.spook = Math.max(0, att.spook - dt * 0.22);
  att.rhythm = Math.max(0, att.rhythm - dt * 0.10);

  const depthGap = Math.abs(env.jigDepthFrac - att.fishDepth);
  const depthMatch = Math.max(0, 1 - depthGap * 2.6);

  if (att.pendingGain) {
    att.interest += att.pendingGain * env.attractMul * env.biteMul;
    att.pendingGain = 0;
  }
  // Just holding the jig at the right depth earns a slow trickle.
  att.interest += dt * 0.016 * depthMatch * env.attractMul * env.biteMul;
  // Spooked fish lose interest fast; bored fish drift off slowly.
  att.interest -= dt * (att.spook > 0.45 ? 0.16 : 0.012);
  att.interest = Math.max(0, Math.min(1.15, att.interest));

  // The shadow closes the distance as interest grows, backs off when spooked.
  const standoff = 330 - att.interest * 265 + att.spook * 190;
  const side = att.fishX < env.jigX ? -1 : 1;
  const targetX = env.jigX + side * Math.max(46, standoff);
  const swimSpeed = 60 + att.interest * 150;
  const dx = targetX - att.fishX;
  // Inertia: the shadow accelerates and glides instead of snapping to target.
  const desiredVel = Math.sign(dx) * Math.min(swimSpeed, Math.abs(dx) * 1.6);
  att.fishVelX += (desiredVel - att.fishVelX) * Math.min(1, dt * 2.4);
  att.fishX += att.fishVelX * dt;
  if (Math.abs(att.fishVelX) > 6) att.fishDir = att.fishVelX >= 0 ? 1 : -1;
  // It also rises/sinks toward the jig's depth when curious.
  const depthPull = att.interest > 0.35 ? 0.25 : 0.05;
  att.fishDepth += (env.jigDepthFrac - att.fishDepth) * depthPull * dt;

  att.state = att.interest > 0.72 ? 'closing' : 'circling';
  if (att.interest >= 1 && att.spook < 0.6) {
    att.state = 'bite';
    return 'bite';
  }
  return null;
}

// How the moment reads to the player, for the hint line and interest label.
export function attractionRead(att, jigDepthFrac) {
  if (att.spook > 0.55) return 'Spooked! Ease off the jigging…';
  const gap = jigDepthFrac - att.fishDepth;
  if (Math.abs(gap) > 0.24) return gap < 0 ? 'Shadow is deeper — drop the jig (S)' : 'Shadow is higher — lift the jig (W)';
  if (att.interest > 0.75) return 'It is locked on. Get ready…';
  if (att.interest > 0.42) return 'Closing in — keep the rhythm steady';
  if (att.rhythm > 0.5) return 'Good rhythm. It noticed the jig';
  return 'Jig with SPACE in a steady rhythm';
}
