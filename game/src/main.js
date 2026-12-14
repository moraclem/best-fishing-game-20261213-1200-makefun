// main.js — GLACIERLINE's conductor: state machine, input, HUD and the loop.
// Ice fishing through clear lake ice: pick a hole and a watch, work a jig
// until a shadow commits, read the fight, land it through the hole, and see
// what the day was worth in the log. Rendering, species, the tease, the fight
// and the shop each live in their own file; this one wires them together.

import {
  SPOTS, TIMES, SPECIES, spotById, timeById, rollSpecies, rollWeightKg, coinValue, depthLabel,
} from './species-catalog.js';
import { loadSave, storeSave, recordCatch, codexProgress } from './save-state.js';
import {
  wakeAudio, biteDing, hookThump, reelClick, dragScream, lineSnap,
  splashLanding, coinClink, jigTick, uiTap, dayHorn, windGust,
} from './audio-synth.js';
import { VIEW, drawScene, drawFish, drawTensionGauge, roundRectPath, depthToY, yToDepthFrac } from './ice-water-render.js';
import { createAttraction, jigTap, updateAttraction, attractionRead } from './jig-and-bite.js';
import { createFight, updateFight, fightHint, MOODS } from './fight-tension.js';
import { gearStats, buyGear, dailyOrder, orderLine, drawShopPanel, drawLogPanel, drawDaySummary } from './shop-and-log.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const DAY_TARGET = 8; // counted catches that make a day

// --------------------------------------------------------------- shot scenes
// ?shot=cover|fight|log|shop freezes a rich, seeded frame of the real game
// so screenshots are honest renders. Normal play never passes a shot param.
const params = new URLSearchParams(window.location.search);
const SHOT = params.get('shot');
function seededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const rng = SHOT ? seededRng(20261214) : Math.random;

// ------------------------------------------------------------------- state
const save = loadSave();
const G = {
  phase: 'idle',           // idle | fishing | bite | fight | card | dayend
  panel: null,             // null | shop | log | help
  spotId: 'ledge',
  timeId: 'dawn',
  day: { catches: [], worth: 0, order: dailyOrder(save.day) },
  jigDepth: 0.45,          // fraction of the water column
  jigLift: 0,              // px the jig hops on a tap, decays back
  att: null,               // attraction state while fishing
  biteTimer: 0,
  bobberDip: 0,
  fight: null,
  hookedKg: 0,
  card: null,              // landed-catch card data
  cardTimer: 0,
  message: 'Pick a hole and a watch, then drop the jig.',
  messageTimer: 0,
  ambient: [],
  particles: [],
  labels: [],
  shake: 0,
  flashGear: null,
  lastCatch: null,
  regions: [],
  keys: new Set(),
  mouse: { x: 0, y: 0, down: false },
  t: 0,
};

function stats() { return gearStats(save); }
function spot() { return spotById(G.spotId); }
function watch() { return timeById(G.timeId); }
function fishLenPx(species, kg) {
  return Math.min(300, (46 + 62 * Math.pow(Math.max(0.05, kg), 0.42)) * (0.8 + species.shape.len * 0.22));
}
function say(text, seconds) {
  G.message = text;
  G.messageTimer = seconds || 4;
}
function floatLabel(x, y, text, colour) {
  G.labels.push({ x, y, text, colour: colour || '#ffd9a0', life: 2.2, maxLife: 2.2 });
}
function burst(x, y, kind, n, spread) {
  for (let i = 0; i < n && G.particles.length < 260; i++) {
    const a = rng() * Math.PI * 2;
    const v = (0.3 + rng() * 0.7) * (spread || 130);
    G.particles.push({
      x, y, kind,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === 'chip' || kind === 'drop' ? 150 : 20),
      r: 2 + rng() * 4, rot: rng() * 3, life: 0.7 + rng() * 0.8, maxLife: 1.4,
    });
  }
}

// Ambient cruisers make the water feel inhabited before anything bites.
function stockAmbient() {
  G.ambient = [];
  for (let i = 0; i < 8; i++) {
    const species = rollSpecies(G.spotId, G.timeId, rng);
    const kg = rollWeightKg(species, rng);
    G.ambient.push({
      species,
      x: 90 + rng() * 1100,
      depth: species.depth[0] + rng() * (species.depth[1] - species.depth[0]),
      len: fishLenPx(species, kg) * 0.72,
      dir: rng() < 0.5 ? -1 : 1,
      speed: 14 + rng() * 30,
      wag: rng() * 6,
      alpha: 0.5 + rng() * 0.25,
    });
  }
}

// ------------------------------------------------------------------ flow
function dropJig() {
  const species = rollSpecies(G.spotId, G.timeId, rng);
  G.att = createAttraction(species, rng);
  G.phase = 'fishing';
  G.jigDepth = Math.max(0.12, Math.min(0.92, (species.depth[0] + species.depth[1]) / 2 + (rng() - 0.5) * 0.3));
  say(`${spot().name} at ${watch().name}. ${spot().blurb}`, 4.5);
}

function startBite() {
  G.phase = 'bite';
  G.biteTimer = stats().biteWindow;
  G.bobberDip = 1;
  biteDing();
  say('BITE! Hit SPACE to set the hook!', 2);
}

function hookFish() {
  const species = G.att.species;
  G.hookedKg = rollWeightKg(species, rng);
  G.fight = createFight(species, G.hookedKg, rng);
  G.fight.fishX = G.att.fishX;
  G.fight.fishDepth = G.att.fishDepth;
  G.phase = 'fight';
  G.bobberDip = 0;
  hookThump();
  G.shake = Math.max(G.shake, 3);
  say(`Hooked! Something ${G.hookedKg > species.kg[1] * 0.6 ? 'heavy' : 'lively'} — read the gauge.`, 3.5);
}

function loseFish(reason) {
  const lines = {
    snapped: 'SNAP! The line parted in the red. Ease off on surges.',
    shook: 'It shook the hook on slack line. Keep gentle pressure.',
    snagged: 'Snagged in the cover! Steer with A / D next time.',
    missed: 'Too slow — it spat the jig and melted away.',
  };
  if (reason === 'snapped' || reason === 'snagged') lineSnap();
  say(lines[reason] || 'Gone.', 4.5);
  floatLabel(VIEW.HOLE_X, VIEW.ICE_Y - 60, 'GONE…', '#ff9a8a');
  G.fight = null;
  G.att = null;
  G.phase = 'idle';
}

function landFish() {
  const species = G.fight.species;
  const kg = G.hookedKg;
  const coins = Math.round(coinValue(species, kg) * stats().coinMul);
  const isNew = recordCatch(save, species.id, kg, coins);
  G.day.catches.push({ speciesId: species.id, kg, coins });
  G.day.worth += coins;
  G.lastCatch = { speciesId: species.id, kg, coins };
  // Lodge order progress, paid the moment it completes.
  let orderPaidNow = 0;
  for (const pick of G.day.order.picks) {
    if (pick.speciesId === species.id && pick.got < pick.need) pick.got += 1;
  }
  if (!G.day.order.paid && G.day.order.picks.every((p) => p.got >= p.need)) {
    G.day.order.paid = true;
    orderPaidNow = G.day.order.bonus;
    save.coins += orderPaidNow;
    G.day.worth += orderPaidNow;
  }
  storeSave(save);
  G.card = { species, kg, coins, isNew, orderPaidNow, count: G.day.catches.length };
  G.cardTimer = 4.2;
  G.phase = 'card';
  G.fight = null;
  G.att = null;
  G.shake = Math.max(G.shake, kg > 4 ? 7 : 4);
  splashLanding(kg > 4);
  coinClink();
  burst(VIEW.HOLE_X, VIEW.ICE_Y, 'chip', 26, 170);
  burst(VIEW.HOLE_X, VIEW.ICE_Y - 6, 'drop', 22, 140);
  floatLabel(VIEW.HOLE_X, VIEW.ICE_Y - 84, `+${coins} ◎`, '#57d98a');
  if (orderPaidNow) floatLabel(VIEW.HOLE_X, VIEW.ICE_Y - 122, `ORDER FILLED +${orderPaidNow} ◎`, '#ffd9a0');
}

function finishCard() {
  G.card = null;
  if (G.day.catches.length >= DAY_TARGET) {
    G.phase = 'dayend';
    const isNewBest = G.day.worth > save.bestDayWorth;
    if (isNewBest) save.bestDayWorth = G.day.worth;
    G.day.isNewBest = isNewBest;
    storeSave(save);
    dayHorn();
  } else {
    G.phase = 'idle';
    say(`${G.day.catches.length}/${DAY_TARGET} counted. Drop again — or move holes.`, 4);
  }
}

function startNextDay() {
  save.day += 1;
  G.day = { catches: [], worth: 0, order: dailyOrder(save.day) };
  G.phase = 'idle';
  storeSave(save);
  say(`Day ${save.day}. Fresh ice, fresh order.`, 4);
}

// ------------------------------------------------------------------ update
let windTimer = 9;
function update(dt) {
  G.t += dt;
  windTimer -= dt;
  if (windTimer <= 0) {
    windTimer = 14 + rng() * 18;
    windGust();
  }
  if (G.messageTimer > 0) G.messageTimer -= dt;
  G.shake = Math.max(0, G.shake - dt * 14);
  G.jigLift = Math.max(0, G.jigLift - dt * 130);
  G.bobberDip = Math.max(0, G.bobberDip - dt * 2.2);

  for (const f of G.ambient) {
    f.wag += dt * 5;
    f.x += f.dir * f.speed * dt;
    if (f.x < -160) { f.x = 1440; }
    if (f.x > 1440) { f.x = -160; }
  }
  for (const p of G.particles) {
    p.life -= dt;
    if (p.kind === 'bubble') { p.y -= 42 * dt; p.x += Math.sin(G.t * 3 + p.r * 9) * 12 * dt; }
    else { p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 5; }
  }
  G.particles = G.particles.filter((p) => p.life > 0);
  for (const l of G.labels) { l.life -= dt; l.y -= 34 * dt; }
  G.labels = G.labels.filter((l) => l.life > 0);

  if (G.panel) return; // panels pause the fishing, not the weather

  if (G.phase === 'fishing' && G.att) {
    if (G.keys.has('KeyW') || G.keys.has('ArrowUp')) G.jigDepth -= dt * 0.42;
    if (G.keys.has('KeyS') || G.keys.has('ArrowDown')) G.jigDepth += dt * 0.42;
    G.jigDepth = Math.max(0.04, Math.min(0.97, G.jigDepth));
    const event = updateAttraction(G.att, {
      dt,
      jigDepthFrac: G.jigDepth,
      jigX: VIEW.HOLE_X,
      attractMul: stats().attractMul,
      biteMul: watch().bite,
    });
    if (event === 'bite') startBite();
    else if (G.att.interest <= 0.001 && G.att.taps > 2 && G.att.spook > 0.7) {
      say('Spooked clean away. Drop again, gentler rhythm.', 4);
      G.att = null;
      G.phase = 'idle';
    }
  } else if (G.phase === 'bite') {
    G.biteTimer -= dt;
    G.bobberDip = 0.7 + Math.sin(G.t * 26) * 0.3;
    if (G.biteTimer <= 0) loseFish('missed');
  } else if (G.phase === 'fight' && G.fight) {
    const reeling = G.keys.has('Space') || G.mouse.down;
    const steer = (G.keys.has('KeyA') || G.keys.has('ArrowLeft') ? -1 : 0)
      + (G.keys.has('KeyD') || G.keys.has('ArrowRight') ? 1 : 0);
    const hazardX = spot().structure === 'timber' ? 470 : spot().structure === 'ridge' ? 905 : null;
    const before = G.fight.reelClickAcc;
    const outcome = updateFight(G.fight, {
      dt, reeling, steer,
      reelSpeed: stats().reelSpeed,
      tensionCap: stats().tensionCap,
      holeX: VIEW.HOLE_X,
      hazardX,
    });
    if (Math.floor(G.fight.reelClickAcc * 3) > Math.floor(before * 3)) reelClick();
    if (G.fight.mood === 'surging' && G.fight.tension > 0.8 && rng() < dt * 2.2) dragScream();
    if (rng() < dt * 3) {
      G.particles.push({
        x: G.fight.fishX + (rng() - 0.5) * 60, y: depthToY(G.fight.fishDepth) - 14,
        kind: 'bubble', vx: 0, vy: 0, r: 2 + rng() * 3.4, life: 1.6, maxLife: 1.6,
      });
    }
    if (outcome === 'landed') landFish();
    else if (outcome) loseFish(outcome);
  } else if (G.phase === 'card') {
    G.cardTimer -= dt;
    if (G.cardTimer <= 0) finishCard();
  }
}

// ------------------------------------------------------------------ drawing
function chip(x, y, w, h, label, sub, selected, locked, action, value) {
  ctx.fillStyle = selected ? '#f2b13c' : locked ? 'rgba(16,44,68,0.55)' : 'rgba(16,44,68,0.88)';
  roundRectPath(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = selected ? '#ffe1a0' : 'rgba(150,215,250,0.45)';
  ctx.lineWidth = selected ? 2.5 : 1.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = selected ? '#33240a' : '#eaf6ff';
  ctx.font = '800 18px "Trebuchet MS", sans-serif';
  ctx.fillText(label, x + w / 2, y + (sub ? 22 : 20));
  if (sub) {
    ctx.fillStyle = selected ? '#6b4d12' : '#9fc6de';
    ctx.font = '700 13px "Trebuchet MS", sans-serif';
    ctx.fillText(sub, x + w / 2, y + 39);
  }
  ctx.textAlign = 'left';
  if (!locked) G.regions.push({ x, y, w, h, action, value });
}

function drawHud() {
  // Top bar: title, day count, coins, panel buttons.
  ctx.fillStyle = 'rgba(5,22,38,0.94)';
  ctx.fillRect(0, 0, VIEW.W, VIEW.HUD_H);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '900 34px "Trebuchet MS", sans-serif';
  ctx.fillText('GLACIERLINE', 22, 40);
  ctx.fillStyle = '#8fd0f2';
  ctx.font = '700 15px "Trebuchet MS", sans-serif';
  ctx.fillText('ICE FISHING THROUGH CLEAR LAKE ICE', 24, 62);

  const progress = codexProgress(save, SPECIES.length);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '800 24px "Trebuchet MS", sans-serif';
  ctx.fillText(`DAY ${save.day} · CATCHES ${G.day.catches.length}/${DAY_TARGET}`, 640, 38);
  // counted-catch pips
  for (let i = 0; i < DAY_TARGET; i++) {
    ctx.fillStyle = i < G.day.catches.length ? '#57d98a' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(640 - (DAY_TARGET - 1) * 15 + i * 30, 58, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'left';

  ctx.fillStyle = '#ffd9a0';
  ctx.font = '800 24px "Trebuchet MS", sans-serif';
  ctx.fillText(`◎ ${save.coins}`, 884, 40);
  ctx.fillStyle = '#9fc6de';
  ctx.font = '700 15px "Trebuchet MS", sans-serif';
  ctx.fillText(`day worth ${G.day.worth} ◎ · codex ${progress.found}/${progress.total}`, 884, 62);

  const buttons = [['LOG', 'log'], ['SHOP', 'shop'], ['HELP', 'help']];
  buttons.forEach(([label, panel], i) => {
    const x = 1092 + i * 62;
    ctx.fillStyle = G.panel === panel ? '#f2b13c' : '#1d4e73';
    roundRectPath(ctx, x, 12, 56, 40, 9);
    ctx.fill();
    ctx.fillStyle = G.panel === panel ? '#33240a' : '#eaf6ff';
    ctx.font = '800 16px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + 28, 38);
    ctx.textAlign = 'left';
    G.regions.push({ x, y: 12, w: 56, h: 40, action: 'panel', value: panel });
  });

  // Spot + watch chips: where and when, the two choices that shape the pool.
  const locked = G.phase === 'fishing' || G.phase === 'bite' || G.phase === 'fight';
  SPOTS.forEach((s, i) => {
    chip(16 + i * 112, 70, 104, 28, s.short, null, G.spotId === s.id, locked, 'spot', s.id);
  });
  TIMES.forEach((tm, i) => {
    chip(824 + i * 112, 70, 104, 28, tm.short, null, G.timeId === tm.id, locked, 'time', tm.id);
  });
}

function drawOrderPill() {
  const text = orderLine(G.day.order) + (G.day.order.paid ? '  ✓' : '');
  ctx.font = '700 17px "Trebuchet MS", sans-serif';
  const w = ctx.measureText(text).width + 34;
  const x = VIEW.W - w - 18;
  const y = VIEW.HUD_H + 10;
  ctx.fillStyle = 'rgba(5,22,38,0.66)';
  roundRectPath(ctx, x, y, w, 32, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,160,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText(text, x + 17, y + 22);
}

function drawLineAndJig(rod) {
  const holeX = VIEW.HOLE_X;
  const holeY = VIEW.ICE_Y + 3;
  const inWater = G.phase === 'fishing' || G.phase === 'bite' || G.phase === 'fight';
  if (!inWater) {
    // Idle: jig dangling over the hole, ready.
    const jigX = holeX - 4;
    const jigY = VIEW.ICE_Y - 34 + Math.sin(G.t * 1.8) * 3;
    ctx.strokeStyle = 'rgba(240,250,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rod.tipX, rod.tipY);
    ctx.lineTo(jigX, jigY);
    ctx.stroke();
    drawJig(jigX, jigY);
    return;
  }

  let endX, endY, tension = 0.18;
  if (G.phase === 'fight' && G.fight) {
    const f = G.fight;
    const len = fishLenPx(f.species, G.hookedKg);
    endX = f.fishX + f.fishDir * len * 0.48;
    endY = depthToY(f.fishDepth) + 4;
    tension = f.tension;
  } else {
    endX = holeX + Math.sin(G.t * 1.3) * 5;
    endY = depthToY(G.jigDepth) - G.jigLift;
  }

  const lineColour = tension > 0.8 ? '#ff7a5c' : tension > 0.55 ? '#ffd9a0' : 'rgba(240,250,255,0.92)';
  ctx.strokeStyle = lineColour;
  ctx.lineWidth = G.phase === 'fight' ? 2.6 : 2;
  const vib = tension > 0.75 ? Math.sin(G.t * 60) * 2.2 : 0;
  ctx.beginPath();
  ctx.moveTo(rod.tipX, rod.tipY);
  ctx.lineTo(holeX + vib * 0.4, holeY);
  // Underwater run: slight sag when slack, ruler-straight under load.
  const sag = (1 - Math.min(1, tension)) * 26;
  ctx.quadraticCurveTo((holeX + endX) / 2 + vib, (holeY + endY) / 2 + sag, endX, endY);
  ctx.stroke();

  // Bobber riding the hole while the jig is down.
  if (G.phase === 'fishing' || G.phase === 'bite') {
    const bobY = holeY - 4 + G.bobberDip * 7 + Math.sin(G.t * 2.4) * 1.6;
    ctx.fillStyle = '#e04a38';
    ctx.beginPath();
    ctx.arc(holeX, bobY, 8, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f4f7f2';
    ctx.beginPath();
    ctx.arc(holeX, bobY, 8, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240,250,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(holeX, holeY + 2, 16 + G.bobberDip * 12, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawJig(endX, endY);
  }
}

function drawJig(x, y) {
  const glow = ctx.createRadialGradient(x, y, 1, x, y, 26);
  glow.addColorStop(0, 'rgba(255,220,120,0.55)');
  glow.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 28, y - 28, 56, 56);
  ctx.fillStyle = '#f2b13c';
  ctx.beginPath();
  ctx.ellipse(x, y, 6, 9, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e04a38';
  ctx.beginPath();
  ctx.ellipse(x + 2, y - 3, 3.4, 4.6, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // soft-plastic tail, wiggling
  ctx.strokeStyle = '#ff8fb0';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.quadraticCurveTo(x + Math.sin(G.t * 9) * 7, y + 17, x + Math.sin(G.t * 9 + 1) * 10, y + 25);
  ctx.stroke();
  // hook
  ctx.strokeStyle = '#dfe9f2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x - 4, y + 9, 5, 0.4, Math.PI * 1.5);
  ctx.stroke();
}

function drawAttraction() {
  if (!G.att || (G.phase !== 'fishing' && G.phase !== 'bite')) return;
  const att = G.att;
  const jigY = depthToY(G.jigDepth) - G.jigLift;
  const fishY = depthToY(att.fishDepth);
  const kgGuess = (att.species.kg[0] + att.species.kg[1]) / 2;
  const len = fishLenPx(att.species, kgGuess) * (0.75 + att.interest * 0.35);
  const alpha = 0.45 + att.interest * 0.55;
  drawFish(ctx, att.species, att.fishX, fishY, len, att.fishDir, att.wag, { alpha });

  // Interest ring around the jig + label.
  const frac = Math.min(1, att.interest);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(VIEW.HOLE_X, jigY, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = att.spook > 0.55 ? '#ff7a5c' : frac > 0.75 ? '#57d98a' : '#f2c94c';
  ctx.beginPath();
  ctx.arc(VIEW.HOLE_X, jigY, 34, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '800 16px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  const label = stats().sonarTier >= 1 ? `INTEREST ${Math.round(frac * 100)}%` : 'INTEREST';
  ctx.fillText(label, VIEW.HOLE_X, jigY - 46);
  ctx.textAlign = 'left';

  if (stats().sonarTier >= 1) {
    // Flasher depth tick on the right edge of the water.
    ctx.strokeStyle = 'rgba(87,217,138,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(1216, fishY);
    ctx.lineTo(1252, fishY);
    ctx.stroke();
    ctx.fillStyle = '#57d98a';
    ctx.font = '800 15px "Trebuchet MS", sans-serif';
    ctx.fillText(`${(att.fishDepth * spot().depthMax).toFixed(1)} m`, 1162, fishY - 10);
  }

  if (G.phase === 'bite') {
    const pulse = 1 + Math.sin(G.t * 18) * 0.08;
    ctx.save();
    ctx.translate(VIEW.HOLE_X, VIEW.ICE_Y - 118);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#e04a38';
    roundRectPath(ctx, -104, -34, 208, 62, 16);
    ctx.fill();
    ctx.strokeStyle = '#ffd9a0';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 40px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BITE!', 0, 12);
    ctx.restore();
    ctx.textAlign = 'left';
  }
}

function drawFight() {
  if (!G.fight || G.phase !== 'fight') return;
  const f = G.fight;
  const len = fishLenPx(f.species, G.hookedKg);
  const y = depthToY(f.fishDepth);
  const tilt = f.mood === 'surging' ? -0.16 * f.fishDir : Math.sin(f.wag * 0.5) * 0.05;
  drawFish(ctx, f.species, f.fishX, y, len, f.fishDir, f.wag, { tilt });
  // Name + weight tag over the fish: what is on the line, at a glance.
  const tag = `${f.species.name} · ~${G.hookedKg.toFixed(1)} kg · ${f.dist.toFixed(1)} m out`;
  ctx.font = '800 20px "Trebuchet MS", sans-serif';
  const w = ctx.measureText(tag).width + 30;
  ctx.fillStyle = 'rgba(5,22,38,0.72)';
  roundRectPath(ctx, f.fishX - w / 2, y - len * 0.34 - 52, w, 36, 18);
  ctx.fill();
  ctx.fillStyle = '#ffd9a0';
  ctx.textAlign = 'center';
  ctx.fillText(tag, f.fishX, y - len * 0.34 - 27);
  ctx.textAlign = 'left';
  drawTensionGauge(ctx, 1196, 330, 300, f.tension, MOODS[f.mood].label, f.tension > 0.86);
}

function drawCard() {
  if (!G.card || G.phase !== 'card') return;
  const c = G.card;
  const x = 692, y = 356, w = 520, h = 252;
  ctx.fillStyle = 'rgba(5,22,38,0.88)';
  roundRectPath(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#57d98a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#57d98a';
  ctx.font = '900 24px "Trebuchet MS", sans-serif';
  ctx.fillText(`CATCH COUNTED · ${c.count}/${DAY_TARGET}`, x + 28, y + 42);
  if (c.isNew) {
    ctx.fillStyle = '#f2b13c';
    roundRectPath(ctx, x + w - 168, y + 16, 142, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#33240a';
    ctx.font = '800 17px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NEW SPECIES!', x + w - 97, y + 39);
    ctx.textAlign = 'left';
  }
  drawFish(ctx, c.species, x + 150, y + 128, Math.min(250, fishLenPx(c.species, c.kg)), 1, 1.3, {});
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '900 36px "Trebuchet MS", sans-serif';
  ctx.fillText(c.species.name, x + 282, y + 108);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '800 30px "Trebuchet MS", sans-serif';
  ctx.fillText(`${c.kg.toFixed(2)} kg · +${c.coins} ◎`, x + 282, y + 150);
  ctx.fillStyle = '#9fc6de';
  ctx.font = '600 18px "Trebuchet MS", sans-serif';
  ctx.fillText(c.orderPaidNow ? `Lodge order filled: +${c.orderPaidNow} ◎ bonus` : c.species.note, x + 28, y + 214);
}

function drawActionButton() {
  const labels = {
    idle: '▼ DROP THE JIG (SPACE)',
    fishing: 'JIG! (SPACE, steady rhythm)',
    bite: 'HOOK IT! (SPACE)',
    fight: 'HOLD TO REEL · A/D STEER',
    card: 'CONTINUE (SPACE)',
    dayend: 'DAY DONE — SEE SUMMARY',
  };
  const label = labels[G.phase];
  if (!label || G.panel) return;
  ctx.font = '800 21px "Trebuchet MS", sans-serif';
  const w = ctx.measureText(label).width + 44;
  const x = VIEW.W - w - 20;
  const y = 688;
  const hot = G.phase === 'bite';
  ctx.fillStyle = hot ? '#e04a38' : G.phase === 'fight' && G.mouse.down ? '#2e9e5b' : 'rgba(13,52,80,0.92)';
  roundRectPath(ctx, x, y, w, 52, 14);
  ctx.fill();
  ctx.strokeStyle = hot ? '#ffd9a0' : 'rgba(150,215,250,0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 34);
  ctx.textAlign = 'left';
  G.regions.push({ x, y, w, h: 52, action: 'act' });
}

function drawHintBar() {
  ctx.fillStyle = 'rgba(4,18,32,0.78)';
  ctx.fillRect(0, 756, VIEW.W, 44);
  let hint = G.message;
  if (G.phase === 'fishing' && G.att && G.messageTimer <= 0) {
    hint = `Jig at ${depthLabel(G.jigDepth, spot())} — ${attractionRead(G.att, G.jigDepth)}`;
  }
  if (G.phase === 'fight' && G.fight) hint = fightHint(G.fight);
  if (G.phase === 'idle' && G.messageTimer <= 0) {
    hint = `${spot().name} · ${spot().depthMax.toFixed(1)} m deep · ${watch().name} bite ×${watch().bite.toFixed(2)} — ${spot().blurb}`;
  }
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '700 20px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(hint, VIEW.W / 2, 785);
  ctx.textAlign = 'left';
  if (G.lastCatch && G.phase !== 'card') {
    const sp = SPECIES.find((s) => s.id === G.lastCatch.speciesId);
    ctx.fillStyle = 'rgba(5,22,38,0.72)';
    roundRectPath(ctx, 16, 700, 330, 40, 12);
    ctx.fill();
    ctx.fillStyle = '#a9e6c0';
    ctx.font = '700 18px "Trebuchet MS", sans-serif';
    ctx.fillText(`LAST: ${sp.name} ${G.lastCatch.kg.toFixed(2)} kg · +${G.lastCatch.coins} ◎`, 32, 727);
  }
}

function drawHelpPanel() {
  ctx.fillStyle = 'rgba(4,18,32,0.62)';
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  const x = 240, y = 130, w = 800, h = 540;
  ctx.fillStyle = '#0d2c46';
  roundRectPath(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,215,250,0.5)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '800 38px "Trebuchet MS", sans-serif';
  ctx.fillText('HOW TO FISH THE ICE', x + 40, y + 62);
  const lines = [
    ['1 · PICK', 'Choose a HOLE (reeds → basin) and a WATCH (dawn → aurora).'],
    ['', 'Species feed at certain spots, depths and hours — the chips matter.'],
    ['2 · JIG', 'SPACE drops the jig. W/S (or mouse) sets its depth.'],
    ['', 'Tap SPACE in a steady rhythm near the shadow to build INTEREST.'],
    ['', 'Mashing spooks it. When the bobber dips: BITE! — SPACE to hook.'],
    ['3 · FIGHT', 'HOLD SPACE / mouse to reel. Watch the LINE gauge and mood:'],
    ['', 'reel while RESTING, give line while SURGING, steer with A / D'],
    ['', 'away from timber and ice edges. Red line snaps; slack shakes free.'],
    ['4 · DAY', `Land ${DAY_TARGET} counted catches to finish the day. Fill the lodge`],
    ['', 'order for a bonus, spend coins in the SHOP, fill the CODEX.'],
  ];
  let ly = y + 122;
  for (const [head, text] of lines) {
    if (head) {
      ctx.fillStyle = '#f2b13c';
      ctx.font = '800 23px "Trebuchet MS", sans-serif';
      ctx.fillText(head, x + 40, ly);
    }
    ctx.fillStyle = '#dceef8';
    ctx.font = '600 22px "Trebuchet MS", sans-serif';
    ctx.fillText(text, x + 190, ly);
    ly += 40;
  }
  const close = { x: x + w - 130, y: y + h - 74, w: 96, h: 48, action: 'close' };
  ctx.fillStyle = '#1d4e73';
  roundRectPath(ctx, close.x, close.y, close.w, close.h, 10);
  ctx.fill();
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '800 19px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CLOSE', close.x + close.w / 2, close.y + 31);
  ctx.textAlign = 'left';
  return [close];
}

function render() {
  G.regions = [];
  ctx.save();
  if (G.shake > 0.1) {
    ctx.translate((rng() - 0.5) * G.shake * 2, (rng() - 0.5) * G.shake * 2);
  }
  const rodBend = G.phase === 'fight' && G.fight
    ? 0.25 + G.fight.tension * 0.75
    : G.phase === 'bite' ? 0.35 : G.phase === 'fishing' ? 0.14 : 0.05;
  const rod = drawScene(ctx, {
    spot: spot(),
    timeSky: watch().sky,
    t: G.t,
    ambient: G.ambient.map((f) => ({ ...f, y: depthToY(f.depth) })),
    rodBend,
    bobberDip: G.bobberDip,
    particles: G.particles,
  });
  drawAttraction();
  drawFight();
  drawLineAndJig(rod);
  drawCard();
  for (const l of G.labels) {
    ctx.globalAlpha = Math.max(0, Math.min(1, l.life / l.maxLife));
    ctx.fillStyle = l.colour;
    ctx.font = '900 30px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(l.text, l.x, l.y);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  drawHud();
  drawOrderPill();
  drawActionButton();
  drawHintBar();

  if (G.phase === 'dayend' && !G.panel) {
    G.regions.push(...drawDaySummary(ctx, save, G.day, G.day.isNewBest));
  } else if (G.panel === 'shop') {
    G.regions.push(...drawShopPanel(ctx, save, G.flashGear));
  } else if (G.panel === 'log') {
    G.regions.push(...drawLogPanel(ctx, save, G.day));
  } else if (G.panel === 'help') {
    G.regions.push(...drawHelpPanel());
  }
}

// ------------------------------------------------------------------ input
function primaryAction() {
  wakeAudio();
  if (G.panel) { G.panel = null; return; }
  if (G.phase === 'idle') dropJig();
  else if (G.phase === 'fishing' && G.att) {
    const read = jigTap(G.att, G.t, G.jigDepth);
    G.jigLift = 34;
    jigTick();
    if (read === 'frantic') say('Too frantic — you are spooking it!', 1.6);
  } else if (G.phase === 'bite') hookFish();
  else if (G.phase === 'card') finishCard();
}

function canvasPos(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * (VIEW.W / rect.width),
    y: (ev.clientY - rect.top) * (VIEW.H / rect.height),
  };
}

canvas.addEventListener('pointerdown', (ev) => {
  wakeAudio();
  const pos = canvasPos(ev);
  G.mouse.x = pos.x;
  G.mouse.y = pos.y;
  G.mouse.down = true;
  // Topmost region wins: panel buttons were pushed last.
  for (let i = G.regions.length - 1; i >= 0; i--) {
    const r = G.regions[i];
    if (pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h) {
      handleRegion(r);
      return;
    }
  }
  if (!G.panel && G.phase !== 'fight' && G.phase !== 'dayend') primaryAction();
});
window.addEventListener('pointerup', () => { G.mouse.down = false; });
canvas.addEventListener('pointermove', (ev) => {
  const pos = canvasPos(ev);
  G.mouse.x = pos.x;
  G.mouse.y = pos.y;
  if (G.phase === 'fishing' && pos.y > VIEW.WATER_TOP) {
    G.jigDepth = Math.max(0.04, Math.min(0.97, yToDepthFrac(pos.y)));
  }
});

function handleRegion(r) {
  uiTap();
  if (r.action === 'spot') {
    G.spotId = r.value;
    stockAmbient();
    say(`${spot().name} — ${spot().blurb}`, 3.5);
  } else if (r.action === 'time') {
    G.timeId = r.value;
    stockAmbient();
    say(`${watch().name} watch. Bite rate ×${watch().bite.toFixed(2)}.`, 3);
  } else if (r.action === 'panel') {
    G.panel = G.panel === r.value ? null : r.value;
    G.flashGear = null;
  } else if (r.action === 'close') {
    G.panel = null;
  } else if (r.action === 'buy') {
    const bought = buyGear(save, r.gearId);
    if (bought) {
      G.flashGear = r.gearId;
      storeSave(save);
      coinClink();
      say(`Bought: ${bought}. Feel the difference on the next cast.`, 3.5);
    } else {
      say('Not enough coins for that yet — land a few more.', 3);
    }
  } else if (r.action === 'nextday') {
    startNextDay();
  } else if (r.action === 'act') {
    if (G.phase !== 'fight') primaryAction();
  }
}

window.addEventListener('keydown', (ev) => {
  if (ev.code === 'Space') ev.preventDefault();
  wakeAudio();
  if (ev.repeat) return;
  G.keys.add(ev.code);
  if (ev.code === 'Space' && G.phase !== 'fight') primaryAction();
  if (ev.code === 'KeyL') G.panel = G.panel === 'log' ? null : 'log';
  if (ev.code === 'KeyB') G.panel = G.panel === 'shop' ? null : 'shop';
  if (ev.code === 'Escape') G.panel = null;
});
window.addEventListener('keyup', (ev) => G.keys.delete(ev.code));

// ------------------------------------------------------------- shot staging
function stageShot(kind) {
  save.coins = 640;
  save.day = 3;
  save.gear = { rod: 1, line: 1, jig: 1, auger: 1, sonar: 1, heater: 1 };
  save.codex = {
    perch: { count: 6, bestKg: 0.72 }, walleye: { count: 3, bestKg: 2.41 },
    pike: { count: 2, bestKg: 4.85 }, char: { count: 1, bestKg: 2.9 },
    burbot: { count: 2, bestKg: 3.3 }, whitefish: { count: 4, bestKg: 1.8 },
    crappie: { count: 5, bestKg: 0.64 }, cisco: { count: 3, bestKg: 0.95 },
  };
  save.totalCaught = 26;
  save.totalEarned = 1480;
  G.day = {
    catches: [
      { speciesId: 'perch', kg: 0.62, coins: 7 },
      { speciesId: 'walleye', kg: 2.41, coins: 61 },
      { speciesId: 'whitefish', kg: 1.8, coins: 27 },
      { speciesId: 'pike', kg: 4.85, coins: 78 },
    ],
    worth: 173,
    order: dailyOrder(3),
  };
  G.day.order.picks[0].got = Math.min(1, G.day.order.picks[0].need);
  G.lastCatch = { speciesId: 'walleye', kg: 2.41, coins: 61 };
  G.t = 14.6;

  if (kind === 'cover') {
    G.spotId = 'ledge';
    G.timeId = 'dawn';
    stockAmbient();
    const pike = SPECIES.find((s) => s.id === 'pike');
    G.hookedKg = 7.8;
    G.fight = createFight(pike, 7.8, rng);
    G.fight.fishX = 872;
    G.fight.fishDepth = 0.52;
    G.fight.dist = 4.6;
    G.fight.startDist = 11;
    G.fight.tension = 0.63;
    G.fight.mood = 'pulling';
    G.fight.wag = 2.2;
    G.fight.fishDir = -1;
    G.phase = 'fight';
    burst(VIEW.HOLE_X, VIEW.ICE_Y, 'chip', 12, 120);
    floatLabel(VIEW.HOLE_X + 150, VIEW.ICE_Y - 66, 'BIG PIKE ON!', '#ffd9a0');
  } else if (kind === 'fight') {
    G.spotId = 'basin';
    G.timeId = 'night';
    stockAmbient();
    const char = SPECIES.find((s) => s.id === 'char');
    G.hookedKg = 3.6;
    G.fight = createFight(char, 3.6, rng);
    G.fight.fishX = 830;
    G.fight.fishDepth = 0.62;
    G.fight.dist = 6.8;
    G.fight.startDist = 10;
    G.fight.tension = 0.88;
    G.fight.mood = 'surging';
    G.fight.wag = 4.1;
    G.fight.fishDir = -1;
    G.phase = 'fight';
    G.day.catches.push({ speciesId: 'char', kg: 2.9, coins: 80 });
    G.day.worth += 80;
  } else if (kind === 'log') {
    G.spotId = 'timber';
    G.timeId = 'dusk';
    stockAmbient();
    G.panel = 'log';
  } else if (kind === 'shop') {
    G.spotId = 'reeds';
    G.timeId = 'midday';
    stockAmbient();
    G.panel = 'shop';
    G.flashGear = 'jig';
  }
  // Settle particles/labels into the frozen frame.
  for (const p of G.particles) { p.life = p.maxLife; }
  for (const l of G.labels) { l.life = l.maxLife; }
}

// ------------------------------------------------------------------- boot
stockAmbient();
if (SHOT) {
  // Screenshot framing: canvas flush to the viewport, nothing else changes.
  const stage = document.getElementById('stage');
  stage.style.padding = '0';
  stage.style.minHeight = 'auto';
  canvas.style.borderRadius = '0';
  stageShot(SHOT);
}

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (!SHOT) update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
