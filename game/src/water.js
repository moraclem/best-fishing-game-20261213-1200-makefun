// Sky, water and backdrop painting. The phase owns the light (dawn gold,
// noon glare, dusk ember, night lamp-glow), the spot owns the scenery (pier
// posts and boats, reef coral, mangrove roots, the lighthouse and its beam).
// Everything is drawn from seeded shapes so a screenshot frame is stable.

import { WATER_Y, FLOOR_Y } from './cast.js';

export const STAGE_W = 1280;
export const STAGE_H = 720;

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawSky(ctx, phaseData, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, phaseData.skyTop);
  grad.addColorStop(0.55, phaseData.skyMid);
  grad.addColorStop(1, phaseData.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE_W, WATER_Y);

  // Sun or moon with a halo that carries the phase mood.
  const sunX = 980;
  const sunY = 60 + phaseData.sunY * (WATER_Y - 140);
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, phaseData.sun);
  halo.addColorStop(0.25, phaseData.sun + '55');
  halo.addColorStop(1, phaseData.sun + '00');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = phaseData.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, phaseData.id === 'night' ? 26 : 34, 0, Math.PI * 2);
  ctx.fill();
  if (phaseData.id === 'night') {
    ctx.fillStyle = phaseData.skyTop;
    ctx.beginPath();
    ctx.arc(sunX + 14, sunY - 8, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const x = hash(i * 3 + 1) * STAGE_W;
      const y = hash(i * 7 + 2) * (WATER_Y - 90);
      const tw = 0.5 + 0.5 * Math.sin(time * 2 + i);
      ctx.globalAlpha = 0.35 + tw * 0.6;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Drifting cloud banks, tinted by the light.
  ctx.fillStyle = phaseData.id === 'night' ? 'rgba(30,48,80,0.8)' : 'rgba(255,244,230,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((hash(i * 13 + 5) * 1500 + time * (4 + i)) % 1500) - 120;
    const cy = 46 + hash(i * 17 + 3) * 150;
    const s = 0.7 + hash(i * 19) * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 86 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 52 * s, cy + 6, 60 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 58 * s, cy + 8, 54 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far headland silhouette so the horizon is never empty.
  ctx.fillStyle = 'rgba(16,34,52,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= STAGE_W; x += 64) {
    ctx.lineTo(x, WATER_Y - 26 - hash(x * 0.37) * 58 - Math.max(0, Math.sin(x * 0.004)) * 40);
  }
  ctx.lineTo(STAGE_W, WATER_Y);
  ctx.closePath();
  ctx.fill();
}

export function drawWater(ctx, phaseData, time) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, STAGE_H);
  grad.addColorStop(0, phaseData.waterTop);
  grad.addColorStop(1, phaseData.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, STAGE_W, STAGE_H - WATER_Y);

  // Sun glitter path on the surface.
  const glitter = ctx.createLinearGradient(860, WATER_Y, 1100, WATER_Y);
  glitter.addColorStop(0, 'rgba(255,220,160,0)');
  glitter.addColorStop(0.5, `rgba(255,220,160,${0.34 * phaseData.glow})`);
  glitter.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = glitter;
  ctx.fillRect(860, WATER_Y, 240, 120);

  // Foam line where sky meets water, so the surface always reads.
  ctx.strokeStyle = 'rgba(240,250,255,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= STAGE_W; x += 22) {
    const yy = WATER_Y + Math.sin(x * 0.02 + time * 1.6) * 2.2;
    if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  }
  ctx.stroke();

  // Layered wave strokes, nearer rows brighter and slower.
  for (let row = 0; row < 9; row++) {
    const y = WATER_Y + 12 + row * 27;
    const amp = 2 + row * 0.7;
    ctx.strokeStyle = `rgba(220,242,255,${0.1 + row * 0.035})`;
    ctx.lineWidth = 1.6 + row * 0.22;
    ctx.beginPath();
    for (let x = 0; x <= STAGE_W; x += 26) {
      const yy = y + Math.sin(x * 0.018 + time * (1.1 - row * 0.06) + row * 1.7) * amp;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Light shafts under the surface at bright phases.
  if (phaseData.id === 'morning' || phaseData.id === 'noon') {
    ctx.fillStyle = 'rgba(190,235,255,0.07)';
    for (let i = 0; i < 5; i++) {
      const x = 480 + i * 170 + Math.sin(time * 0.4 + i) * 14;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y);
      ctx.lineTo(x + 54, WATER_Y);
      ctx.lineTo(x + 130, FLOOR_Y);
      ctx.lineTo(x + 30, FLOOR_Y);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Harbor floor: sand shelf, stones, weed tufts.
  ctx.fillStyle = 'rgba(12,30,44,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y + 8);
  for (let x = 0; x <= STAGE_W; x += 80) ctx.lineTo(x, FLOOR_Y + hash(x * 0.11) * 14);
  ctx.lineTo(STAGE_W, STAGE_H);
  ctx.lineTo(0, STAGE_H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,150,110,0.65)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const x = 380 + hash(i * 23 + 4) * 880;
    const sway = Math.sin(time * 1.3 + i * 1.9) * 6;
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y + 16);
    ctx.quadraticCurveTo(x + sway, FLOOR_Y - 12, x + sway * 1.7, FLOOR_Y - 30 - hash(i * 29) * 26);
    ctx.stroke();
  }
}

/** Spot scenery behind and around the angler: the place must read at a glance. */
export function drawBackdrop(ctx, spotData, phaseData, time) {
  const kind = spotData.backdrop;
  if (kind === 'lighthouse') {
    // Striped tower on the far rocks + rotating beam at low light.
    const lx = 1136;
    ctx.fillStyle = '#22364a';
    ctx.beginPath();
    ctx.moveTo(lx - 70, WATER_Y + 6);
    ctx.lineTo(lx - 26, WATER_Y - 44);
    ctx.lineTo(lx + 66, WATER_Y - 30);
    ctx.lineTo(lx + 92, WATER_Y + 6);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#c94f38' : '#f2ead8';
      const w = 44 - i * 4;
      ctx.fillRect(lx - w / 2, WATER_Y - 44 - (i + 1) * 42, w, 42);
    }
    ctx.fillStyle = '#1c2c3e';
    ctx.fillRect(lx - 17, WATER_Y - 44 - 5 * 42 - 26, 34, 26);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(lx - 10, WATER_Y - 44 - 5 * 42 - 20, 20, 15);
    if (phaseData.id === 'dusk' || phaseData.id === 'night' || phaseData.id === 'dawn') {
      const sweep = Math.sin(time * 0.45) * 0.5;
      const beam = ctx.createLinearGradient(lx, WATER_Y - 272, lx - 560, WATER_Y - 190 + sweep * 160);
      beam.addColorStop(0, 'rgba(255,233,168,0.4)');
      beam.addColorStop(1, 'rgba(255,233,168,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(lx - 8, WATER_Y - 272);
      ctx.lineTo(lx - 580, WATER_Y - 250 + sweep * 170);
      ctx.lineTo(lx - 580, WATER_Y - 130 + sweep * 170);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (kind === 'mangrove') {
    // Root arches and a heavy canopy fringe from the top corners.
    ctx.strokeStyle = '#2c3a2c';
    ctx.lineWidth = 13;
    for (let i = 0; i < 5; i++) {
      const x = 60 + i * 74;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y - 210);
      ctx.quadraticCurveTo(x + 26, WATER_Y - 70, x - 12, WATER_Y + 66);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 8, WATER_Y - 120);
      ctx.quadraticCurveTo(x + 58, WATER_Y - 40, x + 66, WATER_Y + 58);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(24,52,34,0.92)';
    for (let i = 0; i < 12; i++) {
      const x = hash(i * 31 + 2) * 560 - 40;
      const y = hash(i * 37 + 6) * 110 - 26;
      ctx.beginPath();
      ctx.ellipse(x, y, 96, 44, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fireflies in the shade.
    ctx.fillStyle = '#ffe98a';
    for (let i = 0; i < 22; i++) {
      const x = 40 + hash(i * 41) * 620 + Math.sin(time * 0.9 + i * 2.3) * 16;
      const y = 190 + hash(i * 43) * 240 + Math.cos(time * 1.1 + i) * 12;
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.7 + i * 1.3));
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (kind === 'reef') {
    // Coral heads under the surface + a moored dive boat.
    const corals = ['#e2703a', '#d85a7a', '#f2a03a', '#b85ad8'];
    for (let i = 0; i < 16; i++) {
      const x = 430 + hash(i * 47 + 1) * 800;
      const y = FLOOR_Y + 4 - hash(i * 53) * 26;
      ctx.strokeStyle = corals[i % corals.length];
      ctx.lineWidth = 5;
      for (let b = -2; b <= 2; b++) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + b * 12, y - 24, x + b * 20, y - 40 - hash(i * 59 + b) * 22);
        ctx.stroke();
      }
    }
    drawBoat(ctx, 1060, WATER_Y - 6 + Math.sin(time * 1.2) * 3, '#2e7a8e', 'REEF RUNNER');
  }
  if (kind === 'pier') {
    drawBoat(ctx, 1010, WATER_Y - 4 + Math.sin(time * 1.1 + 2) * 3, '#8e4a2e', 'SS LEDGER');
    drawBoat(ctx, 1180, WATER_Y - 2 + Math.sin(time * 1.3) * 2.4, '#3a6e8e', '');
    // Harbor lamps along the far quay.
    for (let i = 0; i < 4; i++) {
      const x = 620 + i * 150;
      ctx.strokeStyle = '#1c2c3e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y - 6);
      ctx.lineTo(x, WATER_Y - 58);
      ctx.stroke();
      const lampGlow = phaseData.id === 'morning' || phaseData.id === 'noon' ? 0.25 : 1;
      ctx.fillStyle = `rgba(255,214,130,${lampGlow})`;
      ctx.beginPath();
      ctx.arc(x, WATER_Y - 64, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBoat(ctx, x, y, hull, name) {
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(x - 74, y);
  ctx.lineTo(x + 78, y);
  ctx.lineTo(x + 52, y + 30);
  ctx.lineTo(x - 48, y + 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2ead8';
  ctx.fillRect(x - 30, y - 30, 58, 30);
  ctx.fillStyle = '#274b61';
  ctx.fillRect(x - 22, y - 24, 16, 14);
  ctx.fillRect(x + 2, y - 24, 16, 14);
  ctx.strokeStyle = '#1c2c3e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 40, y);
  ctx.lineTo(x + 40, y - 66);
  ctx.stroke();
  ctx.fillStyle = '#c94f38';
  ctx.beginPath();
  ctx.moveTo(x + 40, y - 66);
  ctx.lineTo(x + 66, y - 58);
  ctx.lineTo(x + 40, y - 50);
  ctx.closePath();
  ctx.fill();
  if (name) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name, x, y + 22);
  }
}

/** The pier the angler stands on, with posts going into the water. */
export function drawPier(ctx, time) {
  ctx.fillStyle = '#4a3826';
  for (let i = 0; i < 4; i++) {
    const x = 60 + i * 92;
    ctx.fillRect(x, WATER_Y - 26, 17, 150);
  }
  ctx.fillStyle = '#6e5136';
  ctx.fillRect(0, WATER_Y - 44, 392, 20);
  ctx.fillStyle = '#7d5f40';
  for (let x = 6; x < 392; x += 34) ctx.fillRect(x, WATER_Y - 44, 29, 7);
  // Tackle crate + lantern beside the angler.
  ctx.fillStyle = '#8e6a42';
  ctx.fillRect(96, WATER_Y - 84, 62, 40);
  ctx.strokeStyle = '#5e452a';
  ctx.lineWidth = 3;
  ctx.strokeRect(96, WATER_Y - 84, 62, 40);
  ctx.beginPath();
  ctx.moveTo(96, WATER_Y - 64);
  ctx.lineTo(158, WATER_Y - 64);
  ctx.stroke();
  const flicker = 0.85 + Math.sin(time * 9) * 0.15;
  ctx.fillStyle = `rgba(255,196,96,${0.9 * flicker})`;
  ctx.beginPath();
  ctx.arc(196, WATER_Y - 66, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 3;
  ctx.strokeRect(186, WATER_Y - 82, 20, 30);
}
