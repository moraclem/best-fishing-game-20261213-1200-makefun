// The cast: charge power, throw the lure on a real arc, sink it to a chosen
// depth, then wait for a bite that must be read — nibbles tease, the true bite
// dips the bobber hard and opens a short hook window. Hooking early or late
// spooks the fish; depth, spot, phase and lure decide who is down there.

import { biteTable, drawSpecies } from './species.js';
import { equippedGear, phase } from './state.js';

export const WATER_Y = 452;          // surface line in the 1280x720 stage
export const FLOOR_Y = 688;          // harbor floor
export const ROD_TIP = { x: 392, y: 254 };
export const CAST_MIN_X = 430;
export const CAST_MAX_X = 1210;

/** Start charging: power sweeps up and down until release (control slows the sweep). */
export function beginCharge(state) {
  const rod = equippedGear(state, 'rod');
  state.mode = 'charging';
  state.cast = {
    power: 0, powerDir: 1, sweepSpeed: 1.15 / rod.powerControl,
    aim: 0.55, depthTarget: 0.35, lureX: ROD_TIP.x, lureY: ROD_TIP.y,
    vx: 0, vy: 0, depth01: 0, waitTime: 0, biteAt: 0, nibbleAt: 0,
    biteWindow: 0, species: null, splash: 0,
  };
  state.hint = 'Release SPACE to throw — W/S sets the sink depth.';
}

/** Throw: power + rod reach + spot bonus set the landing point on a gravity arc. */
export function releaseCast(state) {
  const cast = state.cast;
  const rod = equippedGear(state, 'rod');
  const reach = Math.min(1, rod.castRange + (state.spotId === 'lighthouse' ? 0.08 : 0));
  const landX = CAST_MIN_X + (CAST_MAX_X - CAST_MIN_X) * reach * (0.25 + 0.75 * cast.power);
  const flight = 0.85 + cast.power * 0.55;
  cast.vx = (landX - ROD_TIP.x) / flight;
  cast.vy = (WATER_Y - ROD_TIP.y) / flight - 0.5 * 900 * flight;
  cast.landX = landX;
  state.mode = 'flying';
  state.hint = 'Lure away… W/S while it sinks to pick the depth.';
  return cast;
}

/** One simulation step for flying / sinking / waiting / bite. Returns an event or null. */
export function stepCast(state, dt, input) {
  const cast = state.cast;
  if (!cast) return null;

  if (state.mode === 'charging') {
    cast.power += cast.powerDir * cast.sweepSpeed * dt;
    if (cast.power >= 1) { cast.power = 1; cast.powerDir = -1; }
    if (cast.power <= 0) { cast.power = 0; cast.powerDir = 1; }
    if (input.depthDown) cast.depthTarget = Math.min(1, cast.depthTarget + dt * 0.7);
    if (input.depthUp) cast.depthTarget = Math.max(0.02, cast.depthTarget - dt * 0.7);
    return null;
  }

  if (state.mode === 'flying') {
    cast.vy += 900 * dt;
    cast.lureX += cast.vx * dt;
    cast.lureY += cast.vy * dt;
    if (cast.lureY >= WATER_Y && cast.vy > 0) {
      cast.lureY = WATER_Y;
      cast.splash = 1;
      state.mode = 'sinking';
      return 'splash';
    }
    return null;
  }

  if (state.mode === 'sinking') {
    if (input.depthDown) cast.depthTarget = Math.min(1, cast.depthTarget + dt * 0.8);
    if (input.depthUp) cast.depthTarget = Math.max(0.02, cast.depthTarget - dt * 0.8);
    const sinkSpeed = 0.34;
    if (cast.depth01 < cast.depthTarget) cast.depth01 = Math.min(cast.depthTarget, cast.depth01 + sinkSpeed * dt);
    else cast.depth01 = Math.max(cast.depthTarget, cast.depth01 - sinkSpeed * dt);
    cast.lureY = WATER_Y + cast.depth01 * (FLOOR_Y - WATER_Y);
    if (Math.abs(cast.depth01 - cast.depthTarget) < 0.01) {
      armBite(state);
      state.mode = 'waiting';
      state.hint = 'Watch the bobber. Nibbles tease — hook only on the hard dip!';
    }
    return null;
  }

  if (state.mode === 'waiting') {
    cast.waitTime += dt;
    cast.lureY = WATER_Y + cast.depth01 * (FLOOR_Y - WATER_Y) + Math.sin(state.time * 2.1) * 2;
    if (input.depthDown || input.depthUp) {
      // Reeling the depth up or down re-arms the bite table for the new band.
      cast.depthTarget = Math.max(0.02, Math.min(1, cast.depthTarget + (input.depthDown ? dt * 0.6 : -dt * 0.6)));
      cast.depth01 += (cast.depthTarget - cast.depth01) * Math.min(1, dt * 3);
      armBite(state);
    }
    if (cast.waitTime >= cast.biteAt) {
      if (!cast.species) return 'dead-water';
      state.mode = 'bite';
      cast.biteWindow = 0.85;
      state.hint = 'BITE! Press SPACE now to set the hook!';
      return 'bite';
    }
    if (cast.waitTime >= cast.nibbleAt) {
      cast.nibbleAt = cast.waitTime + 0.7 + state.rng() * 1.6;
      return 'nibble';
    }
    return null;
  }

  if (state.mode === 'bite') {
    cast.biteWindow -= dt;
    cast.lureY += dt * 46; // the fish pulls the bobber under
    if (cast.biteWindow <= 0) return 'missed';
    return null;
  }
  return null;
}

/** Decide who bites and when, from spot + phase + depth + lure. */
function armBite(state) {
  const cast = state.cast;
  const lure = equippedGear(state, 'lure');
  const rows = biteTable(state.spotId, phase(state).id, cast.depth01, lure);
  cast.species = rows.length ? drawSpecies(rows, state.rng) : null;
  const base = cast.species ? 2.2 + state.rng() * 4.5 : 5 + state.rng() * 3;
  cast.waitTime = 0;
  cast.biteAt = base / lure.biteSpeed;
  cast.nibbleAt = 0.8 + state.rng() * 1.4;
}

/** Depth readout in meters for the HUD, scaled by the spot's water depth. */
export function depthMeters(state, spotDepthMeters) {
  if (!state.cast) return 0;
  return Math.round(state.cast.depth01 * spotDepthMeters * 10) / 10;
}
