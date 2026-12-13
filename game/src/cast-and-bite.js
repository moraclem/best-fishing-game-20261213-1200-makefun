// cast-and-bite.js — aiming and throwing the cast, the bobber's life on the
// cloud-lake surface, fish shadows gathering under it, nibbles that telegraph
// the real bite, and the short hook window the angler must answer.

export const PHASE_AIM = 'aim';
export const PHASE_FLYING = 'flying';
export const PHASE_WAITING = 'waiting';
export const PHASE_BITING = 'biting';

export function newCastState() {
  return {
    phase: PHASE_AIM,
    power: 0,
    powerDirection: 1,
    aimX: 820,
    bobber: { x: 0, y: 0, vx: 0, vy: 0, dip: 0 },
    shadows: [],
    nibbleTimer: 0,
    biteTimer: 0,
    waitSeconds: 0,
    ripples: [],
  };
}

// Power sweeps up and down while held; release throws. Rod reach stretches
// how far across the lake a full-power cast can land.
export function sweepCastPower(cast, dt) {
  cast.power += cast.powerDirection * dt * 0.85;
  if (cast.power >= 1) { cast.power = 1; cast.powerDirection = -1; }
  if (cast.power <= 0) { cast.power = 0; cast.powerDirection = 1; }
}

export function launchCast(cast, rodTip, waterY, castBonus) {
  const reach = 430 + castBonus;
  const targetX = rodTip.x + 140 + cast.power * reach;
  const flight = 0.85;
  cast.bobber.x = rodTip.x;
  cast.bobber.y = rodTip.y;
  cast.bobber.vx = (targetX - rodTip.x) / flight;
  cast.bobber.vy = (waterY - rodTip.y) / flight - 0.5 * 620 * flight;
  cast.phase = PHASE_FLYING;
  cast.shadows = [];
  cast.ripples = [];
  return targetX;
}

// Returns 'splashed' on the frame the bobber meets the water.
export function stepFlyingBobber(cast, dt, waterY) {
  const bobber = cast.bobber;
  bobber.vy += 620 * dt;
  bobber.x += bobber.vx * dt;
  bobber.y += bobber.vy * dt;
  if (bobber.y >= waterY && bobber.vy > 0) {
    bobber.y = waterY;
    cast.phase = PHASE_WAITING;
    cast.waitSeconds = 0;
    cast.nibbleTimer = 1.2;
    addRipple(cast, bobber.x, waterY, 1);
    return 'splashed';
  }
  return null;
}

export function addRipple(cast, x, y, strength) {
  cast.ripples.push({ x, y, radius: 4, strength, age: 0 });
  if (cast.ripples.length > 26) cast.ripples.shift();
}

export function stepRipples(cast, dt) {
  for (const ripple of cast.ripples) {
    ripple.age += dt;
    ripple.radius += dt * 46 * ripple.strength;
  }
  cast.ripples = cast.ripples.filter((ripple) => ripple.age < 1.6);
}

// Shadows drift in from the deep and circle the bobber; the closer the
// biggest shadow, the sooner the bite. Returns 'nibble' or 'bite' events.
export function stepWaiting(cast, dt, waterY, activity, roll) {
  cast.waitSeconds += dt;
  stepRipples(cast, dt);
  if (cast.shadows.length < 4 && roll() < dt * 0.55 * activity) {
    const fromLeft = roll() < 0.5;
    cast.shadows.push({
      x: cast.bobber.x + (fromLeft ? -1 : 1) * (190 + roll() * 190),
      y: waterY + 34 + roll() * 66,
      size: 0.5 + roll() * 1.1,
      phase: roll() * Math.PI * 2,
      boldness: 0.4 + roll() * 0.9,
    });
  }
  let nearest = Infinity;
  for (const shadow of cast.shadows) {
    shadow.phase += dt * 1.7;
    const orbitX = cast.bobber.x + Math.sin(shadow.phase) * (52 + shadow.size * 26);
    shadow.x += (orbitX - shadow.x) * Math.min(1, dt * 0.5 * shadow.boldness * activity);
    shadow.y += ((waterY + 40 + shadow.size * 30) - shadow.y) * Math.min(1, dt * 0.6);
    nearest = Math.min(nearest, Math.abs(shadow.x - cast.bobber.x));
  }
  cast.bobber.dip = Math.max(0, cast.bobber.dip - dt * 3);
  cast.nibbleTimer -= dt * activity;
  if (cast.nibbleTimer <= 0 && nearest < 130) {
    cast.nibbleTimer = 0.7 + roll() * 1.5;
    cast.bobber.dip = 0.55;
    addRipple(cast, cast.bobber.x, waterY, 0.55);
    if (cast.waitSeconds > 2.4 && roll() < 0.34 + activity * 0.16) {
      cast.phase = PHASE_BITING;
      cast.biteTimer = 0.85;
      cast.bobber.dip = 1;
      addRipple(cast, cast.bobber.x, waterY, 1.3);
      return 'bite';
    }
    return 'nibble';
  }
  return null;
}

// The hook window: answer before it closes or the fish is gone.
export function stepBiting(cast, dt, waterY) {
  cast.biteTimer -= dt;
  cast.bobber.dip = 1;
  stepRipples(cast, dt);
  if (cast.biteTimer <= 0) {
    cast.phase = PHASE_WAITING;
    cast.waitSeconds = 0;
    cast.nibbleTimer = 1.6;
    cast.shadows = cast.shadows.slice(0, 1);
    return 'missed';
  }
  return null;
}
