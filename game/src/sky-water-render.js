// sky-water-render.js — draws the whole scene: gradient sky, drifting cloud
// banks, the deep teal cloud-lake with waves, foam and underwater shadows,
// the little airship and its angler, species-true sky-fish, bobber, ripples
// and the taut line. Interface panels live at the edges; the water centre
// stays clear so the bite and the fish always read.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WATER_Y = 468;
export const DECK = { x: 36, y: 424, w: 316 };
export const ANGLER = { x: 292, y: 424 };

export function roundPanel(ctx, x, y, w, h, radius, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
}

export function drawLabel(ctx, text, x, y, size, colour, align = 'left', weight = '700') {
  ctx.font = `${weight} ${size}px "Segoe UI", "Noto Sans", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

function hashName(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return hash;
}

export function drawSkyAndCloudSea(ctx, spot, hour, time, weather) {
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, spot.skyTop);
  sky.addColorStop(0.62, spot.skyMid);
  sky.addColorStop(1, spot.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, WATER_Y + 2);

  // Sun or moon disc low over the cloud sea, with a halo.
  const orbX = 1010;
  const orbY = hour === 3 ? 118 : 356;
  const halo = ctx.createRadialGradient(orbX, orbY, 8, orbX, orbY, 190);
  halo.addColorStop(0, hour === 3 ? 'rgba(220,232,255,0.55)' : 'rgba(255,214,140,0.75)');
  halo.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(orbX - 200, orbY - 200, 400, 400);
  ctx.beginPath();
  ctx.arc(orbX, orbY, hour === 3 ? 34 : 46, 0, Math.PI * 2);
  ctx.fillStyle = hour === 3 ? '#eef2fb' : weather === 'storm' ? 'rgba(232,214,178,0.55)' : '#ffd98a';
  ctx.fill();
  if (hour === 3) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 90; i += 1) {
      const sx = (i * 173 + 41) % VIEW_W;
      const sy = (i * 97 + 23) % 330;
      ctx.globalAlpha = 0.35 + ((i * 7) % 10) / 16;
      ctx.fillRect(sx, sy, 2.4, 2.4);
    }
    ctx.globalAlpha = 1;
  }

  // Distant cloud banks and far sky-islands, parallax-slow.
  drawCloudBank(ctx, ((time * 6) % 1500) - 220, 392, 1.15, 'rgba(255,255,255,0.20)');
  drawCloudBank(ctx, 1180 - ((time * 4) % 1500), 330, 0.8, 'rgba(255,255,255,0.14)');
  drawFarIsland(ctx, 880, 408, 1);
  drawFarIsland(ctx, 560, 428, 0.62);
  if (weather === 'storm') drawRainStreaks(ctx, time);
  if (weather === 'comets') drawCometStreaks(ctx, time);

  // The cloud-lake itself: deep teal, unmistakably water, with a lit surface.
  const water = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  water.addColorStop(0, spot.water);
  water.addColorStop(1, spot.waterDeep);
  ctx.fillStyle = water;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);

  // Sun path glittering on the surface.
  ctx.save();
  ctx.globalAlpha = hour === 3 ? 0.16 : 0.3;
  ctx.fillStyle = hour === 3 ? '#cfe0ff' : '#ffe2a8';
  for (let i = 0; i < 46; i += 1) {
    const gy = WATER_Y + 8 + i * 5.2;
    const spread = 26 + i * 4.4;
    const gx = orbX + Math.sin(time * 2.1 + i * 1.7) * spread * 0.5;
    ctx.fillRect(gx - spread / 2, gy, spread, 2.2);
  }
  ctx.restore();

  // Rolling wave lines and foam crests.
  for (let row = 0; row < 7; row += 1) {
    const wy = WATER_Y + 14 + row * 34;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) {
      const y = wy + Math.sin(x * 0.016 + time * (1.1 + row * 0.16) + row * 2.2) * (3 + row);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = row === 0 ? spot.foam : 'rgba(255,255,255,0.13)';
    ctx.lineWidth = row === 0 ? 3 : 2;
    ctx.stroke();
  }
  ctx.fillStyle = spot.foam;
  for (let i = 0; i < 26; i += 1) {
    const fx = (i * 211 + Math.sin(time + i) * 18 + VIEW_W) % VIEW_W;
    const fy = WATER_Y + 6 + (i % 4) * 26;
    ctx.globalAlpha = 0.25 + (i % 5) * 0.1;
    ctx.beginPath();
    ctx.ellipse(fx, fy, 15 + (i % 4) * 7, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCloudBank(ctx, x, y, scale, colour) {
  ctx.fillStyle = colour;
  const puffs = [[0, 0, 90], [80, -16, 70], [160, 2, 96], [250, -10, 64], [330, 4, 82]];
  for (const [px, py, r] of puffs) {
    ctx.beginPath();
    ctx.ellipse(x + px * scale, y + py * scale, r * scale, r * 0.34 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFarIsland(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(24,38,58,0.5)';
  ctx.beginPath();
  ctx.moveTo(-64, 0); ctx.quadraticCurveTo(-30, -14, 0, -12); ctx.quadraticCurveTo(38, -14, 64, 0);
  ctx.lineTo(14, 40); ctx.lineTo(-10, 40);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(0, -12, 58, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(24,38,58,0.55)';
  ctx.fillRect(-3, -44, 6, 34);
  ctx.beginPath(); ctx.arc(0, -54, 21, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-18, -42, 14, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(18, -42, 14, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawRainStreaks(ctx, time) {
  ctx.strokeStyle = 'rgba(190,214,235,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 110; i += 1) {
    const rx = (i * 149 + time * 620) % (VIEW_W + 120) - 60;
    const ry = (i * 83 + time * 900) % 560;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 7, ry + 26);
  }
  ctx.stroke();
}

function drawCometStreaks(ctx, time) {
  for (let i = 0; i < 5; i += 1) {
    const progress = ((time * 0.14 + i * 0.23) % 1);
    const cx = 180 + progress * 980;
    const cy = 60 + i * 52 + progress * 120;
    const tail = ctx.createLinearGradient(cx, cy, cx - 130, cy - 44);
    tail.addColorStop(0, 'rgba(255,240,200,0.9)');
    tail.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.strokeStyle = tail;
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - 130, cy - 44); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3d8'; ctx.fill();
  }
}

export function drawAirshipDeck(ctx, time) {
  const bob = Math.sin(time * 0.9) * 4;
  ctx.save();
  ctx.translate(0, bob);
  // Balloon envelope above the deck, striped canvas with rigging.
  const balloon = ctx.createLinearGradient(40, 30, 340, 210);
  balloon.addColorStop(0, '#a83e32');
  balloon.addColorStop(0.5, '#d96a4a');
  balloon.addColorStop(1, '#8e3228');
  ctx.beginPath();
  ctx.ellipse(192, 140, 164, 82, -0.06, 0, Math.PI * 2);
  ctx.fillStyle = balloon;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(247,227,194,0.85)';
  for (let i = -3; i <= 3; i += 1) ctx.fillRect(192 + i * 48 - 10, 48, 20, 190);
  ctx.restore();
  ctx.strokeStyle = 'rgba(40,26,18,0.75)';
  ctx.lineWidth = 2;
  for (const rx of [70, 150, 240, 322]) {
    ctx.beginPath(); ctx.moveTo(rx, 196); ctx.lineTo(rx < 196 ? 84 : 316, DECK.y - 6); ctx.stroke();
  }
  // Hull: planked gondola with brass trim and a lantern at the prow.
  const hull = ctx.createLinearGradient(0, DECK.y, 0, DECK.y + 108);
  hull.addColorStop(0, '#7a4a2c');
  hull.addColorStop(1, '#4a2c18');
  ctx.beginPath();
  ctx.moveTo(DECK.x, DECK.y);
  ctx.lineTo(DECK.x + DECK.w, DECK.y);
  ctx.quadraticCurveTo(DECK.x + DECK.w - 26, DECK.y + 92, DECK.x + 190, DECK.y + 104);
  ctx.quadraticCurveTo(DECK.x + 70, DECK.y + 96, DECK.x + 18, DECK.y + 44);
  ctx.closePath();
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,18,10,0.55)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(DECK.x + 8, DECK.y + i * 19);
    ctx.quadraticCurveTo(DECK.x + 180, DECK.y + i * 19 + 9, DECK.x + DECK.w - 14 - i * 7, DECK.y + i * 17);
    ctx.stroke();
  }
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(DECK.x - 3, DECK.y - 7, DECK.w + 6, 9);
  // Prow lantern, crates, coiled rope and the catch barrel.
  const glow = ctx.createRadialGradient(352, DECK.y - 26, 2, 352, DECK.y - 26, 52);
  glow.addColorStop(0, 'rgba(255,196,96,0.8)');
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(298, DECK.y - 80, 108, 108);
  ctx.fillStyle = '#2b2b33';
  ctx.fillRect(344, DECK.y - 44, 16, 26);
  ctx.fillStyle = '#ffc460';
  ctx.fillRect(347, DECK.y - 39, 10, 15);
  ctx.fillStyle = '#8a5c34';
  ctx.fillRect(66, DECK.y - 38, 44, 38);
  ctx.strokeStyle = '#5d3c20';
  ctx.strokeRect(66, DECK.y - 38, 44, 38);
  ctx.beginPath(); ctx.moveTo(66, DECK.y - 38); ctx.lineTo(110, DECK.y); ctx.stroke();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(150, DECK.y - 6, 26, 8, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#6e4526';
  ctx.beginPath();
  ctx.moveTo(196, DECK.y - 42); ctx.lineTo(238, DECK.y - 42); ctx.lineTo(232, DECK.y); ctx.lineTo(202, DECK.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3d2812'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(198, DECK.y - 30); ctx.lineTo(236, DECK.y - 30); ctx.stroke();
  ctx.restore();
  return bob;
}

// The angler leans into the fight; rodBend 0..1 curves the rod toward the fish.
export function drawAnglerWithRod(ctx, time, rodBend, reeling) {
  const bob = Math.sin(time * 0.9) * 4;
  const x = ANGLER.x;
  const y = ANGLER.y + bob;
  const lean = rodBend * 14;
  ctx.save();
  ctx.translate(x + lean, y);
  // Coat, scarf, hat and boots: a serious sky-angler, readable at a glance.
  ctx.fillStyle = '#2e4a5e';
  ctx.beginPath();
  ctx.moveTo(-13, 0); ctx.lineTo(-9, -62); ctx.lineTo(11, -62); ctx.lineTo(15, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#22384a';
  ctx.fillRect(-13, -4, 11, 5);
  ctx.fillRect(4, -4, 12, 5);
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath(); ctx.arc(2, -76, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d3c20';
  ctx.fillRect(-15, -88, 34, 6);
  ctx.fillRect(-8, -102, 20, 15);
  ctx.fillStyle = '#c94a3c';
  ctx.beginPath();
  ctx.moveTo(-6, -64); ctx.lineTo(12, -64); ctx.lineTo(6, -50); ctx.lineTo(-2, -50);
  ctx.closePath(); ctx.fill();
  const flutter = Math.sin(time * 6) * 5;
  ctx.beginPath();
  ctx.moveTo(-4, -60); ctx.quadraticCurveTo(-26, -56 + flutter, -38, -44 + flutter);
  ctx.lineTo(-30, -40 + flutter); ctx.quadraticCurveTo(-16, -48, -2, -52);
  ctx.closePath(); ctx.fill();
  // Arms to the rod grip; the reel hand circles while reeling.
  const gripX = 30;
  const gripY = -56;
  ctx.strokeStyle = '#2e4a5e';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(6, -58); ctx.lineTo(gripX, gripY); ctx.stroke();
  const crank = reeling ? time * 14 : 0.6;
  ctx.beginPath();
  ctx.moveTo(4, -52);
  ctx.lineTo(gripX - 6 + Math.cos(crank) * 7, gripY + 12 + Math.sin(crank) * 7);
  ctx.stroke();
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, Math.PI * 2); ctx.fill();
  // Rod: a tapered curve that bends harder as tension rises.
  const tipX = gripX + 128 - rodBend * 34;
  const tipY = gripY - 118 + rodBend * 62;
  ctx.strokeStyle = '#3d2812';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 14);
  ctx.quadraticCurveTo(gripX + 74, gripY - 84 + rodBend * 26, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(gripX - 2, gripY + 12, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  return { x: x + lean + gripX + 128 - rodBend * 34, y: y - 56 - 118 + rodBend * 62 };
}

export function drawLineToPoint(ctx, rodTip, target, tension, time) {
  const sag = (1 - tension) * 90;
  const midX = (rodTip.x + target.x) / 2;
  const midY = (rodTip.y + target.y) / 2 + sag;
  ctx.strokeStyle = tension > 0.72 ? 'rgba(255,120,90,0.95)' : 'rgba(240,248,255,0.9)';
  ctx.lineWidth = tension > 0.4 ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.moveTo(rodTip.x, rodTip.y);
  if (tension > 0.55) {
    const jitter = Math.sin(time * 42) * (tension - 0.5) * 5;
    ctx.quadraticCurveTo(midX, midY + jitter, target.x, target.y);
  } else {
    ctx.quadraticCurveTo(midX, midY, target.x, target.y);
  }
  ctx.stroke();
}

export function drawBobber(ctx, x, y, dip, time) {
  const bobY = y + Math.sin(time * 2.4) * 2.4 + dip * 13;
  ctx.beginPath(); ctx.arc(x, bobY, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#f5f0e6'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, bobY, 11, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#d93c2e'; ctx.fill();
  ctx.fillStyle = '#2b2b33';
  ctx.fillRect(x - 1.6, bobY - 24, 3.2, 14);
  ctx.beginPath(); ctx.arc(x, bobY - 26, 4.4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffc857'; ctx.fill();
  return bobY - 26;
}

export function drawRipples(ctx, ripples, foamColour) {
  for (const ripple of ripples) {
    const fade = Math.max(0, 1 - ripple.age / 1.6);
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y + 4, ripple.radius, ripple.radius * 0.24, 0, 0, Math.PI * 2);
    ctx.strokeStyle = foamColour;
    ctx.globalAlpha = fade * 0.75;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawFishShadows(ctx, shadows, time) {
  for (const shadow of shadows) {
    ctx.save();
    ctx.translate(shadow.x, shadow.y + Math.sin(time * 2 + shadow.phase) * 3);
    const dir = Math.cos(shadow.phase) >= 0 ? 1 : -1;
    ctx.scale(dir * shadow.size, shadow.size * 0.62);
    ctx.fillStyle = 'rgba(6,24,38,0.5)';
    ctx.beginPath();
    ctx.moveTo(-44, 0);
    ctx.quadraticCurveTo(-14, -17, 26, -9);
    ctx.quadraticCurveTo(48, -2, 26, 8);
    ctx.quadraticCurveTo(-14, 17, -44, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-42, 0); ctx.lineTo(-62, -15); ctx.lineTo(-58, 0); ctx.lineTo(-62, 15);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

// A sky-fish drawn true to its kind: body and belly colours, fin shape by
// family, markings seeded by its name, wing-fins beating as it leaps.
export function drawSkyFish(ctx, species, x, y, length, angle, time, flip = 1) {
  const hash = hashName(species.name);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip, 1);
  const L = length;
  const H = L * 0.34;
  const beat = Math.sin(time * 9 + hash % 7) * 0.35;

  // Tail by family.
  ctx.fillStyle = species.body;
  ctx.beginPath();
  if (species.fin === 'fan') {
    ctx.moveTo(-L * 0.42, 0);
    ctx.quadraticCurveTo(-L * 0.72, -H * 0.95, -L * 0.66, -H * 0.2);
    ctx.quadraticCurveTo(-L * 0.6, 0, -L * 0.66, H * 0.2);
    ctx.quadraticCurveTo(-L * 0.72, H * 0.95, -L * 0.42, 0);
  } else if (species.fin === 'ribbon') {
    ctx.moveTo(-L * 0.42, 0);
    ctx.quadraticCurveTo(-L * 0.85, -H * 0.5 + beat * 18, -L * 0.95, -H * 0.1);
    ctx.quadraticCurveTo(-L * 0.8, H * 0.3, -L * 0.42, H * 0.2);
  } else {
    ctx.moveTo(-L * 0.42, 0);
    ctx.lineTo(-L * 0.68, -H * 0.72);
    ctx.lineTo(-L * 0.6, 0);
    ctx.lineTo(-L * 0.68, H * 0.72);
  }
  ctx.closePath();
  ctx.fill();

  // Dorsal sail or ridge.
  if (species.fin === 'sail') {
    ctx.fillStyle = species.belly;
    ctx.beginPath();
    ctx.moveTo(-L * 0.3, -H * 0.42);
    ctx.quadraticCurveTo(-L * 0.05, -H * 1.55, L * 0.24, -H * 0.4);
    ctx.quadraticCurveTo(-L * 0.02, -H * 0.62, -L * 0.3, -H * 0.42);
    ctx.fill();
  }

  // Body with a pale belly.
  const bodyGrad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  bodyGrad.addColorStop(0, species.body);
  bodyGrad.addColorStop(0.68, species.body);
  bodyGrad.addColorStop(1, species.belly);
  ctx.beginPath();
  ctx.moveTo(-L * 0.46, 0);
  ctx.quadraticCurveTo(-L * 0.18, -H * 0.62, L * 0.2, -H * 0.44);
  ctx.quadraticCurveTo(L * 0.48, -H * 0.18, L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.48, H * 0.22, L * 0.18, H * 0.46);
  ctx.quadraticCurveTo(-L * 0.18, H * 0.6, -L * 0.46, 0);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Markings: stripes or spots, fixed per species.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  if (hash % 2 === 0) {
    for (let i = 0; i < 4; i += 1) ctx.fillRect(-L * 0.3 + i * L * 0.17, -H * 0.6, L * 0.055, H * 1.2);
  } else {
    for (let i = 0; i < 9; i += 1) {
      const px = -L * 0.34 + ((hash >> (i % 12)) % 60) / 60 * L * 0.72;
      const py = -H * 0.3 + ((hash >> ((i + 4) % 12)) % 40) / 40 * H * 0.55;
      ctx.beginPath(); ctx.arc(px, py, L * 0.028, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();

  // Side fins: broad wings on gliders, ribbons on ribbonfish, paddles else.
  ctx.fillStyle = species.fin === 'wing' ? species.body : species.belly;
  ctx.globalAlpha = 0.95;
  if (species.fin === 'wing') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(L * 0.05, side * H * 0.18);
      ctx.rotate(side * (0.55 + beat));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-L * 0.06, side * L * 0.46, -L * 0.42, side * L * 0.52);
      ctx.quadraticCurveTo(-L * 0.36, side * L * 0.18, -L * 0.08, side * H * 0.1);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  } else if (species.fin === 'ribbon') {
    ctx.beginPath();
    ctx.moveTo(L * 0.12, H * 0.3);
    ctx.quadraticCurveTo(-L * 0.2, H * 0.95 + beat * 14, -L * 0.44, H * 0.8);
    ctx.quadraticCurveTo(-L * 0.16, H * 0.5, L * 0.02, H * 0.34);
    ctx.fill();
  } else {
    ctx.save();
    ctx.translate(L * 0.14, H * 0.24);
    ctx.rotate(0.6 + beat * 0.7);
    ctx.beginPath();
    ctx.ellipse(-L * 0.09, H * 0.16, L * 0.13, H * 0.2, 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // Gill curve, eye and mouth at the hook.
  ctx.strokeStyle = 'rgba(10,24,38,0.45)';
  ctx.lineWidth = Math.max(1.6, L * 0.012);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, H * 0.36, -1.1, 1.1);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(L * 0.38, -H * 0.14, Math.max(2.6, L * 0.032), 0, Math.PI * 2);
  ctx.fillStyle = '#101c28'; ctx.fill();
  ctx.beginPath(); ctx.arc(L * 0.39, -H * 0.17, Math.max(1, L * 0.012), 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.restore();
}

export function drawSplashParticles(ctx, particles) {
  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, 1 - particle.age / particle.life);
    ctx.fillStyle = particle.colour;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function spawnSplash(particles, x, y, count, colour, power = 1) {
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
    const speed = (90 + Math.random() * 260) * power;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 2 + Math.random() * 4.4,
      age: 0,
      life: 0.5 + Math.random() * 0.6,
      colour,
    });
  }
}

export function stepParticles(particles, dt) {
  for (const particle of particles) {
    particle.age += dt;
    particle.vy += 720 * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
  }
  return particles.filter((particle) => particle.age < particle.life);
}
