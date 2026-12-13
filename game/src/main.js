// TIDELEDGER main: the frame loop, keyboard + mouse input, the angler and rod,
// the line under tension, splash particles, and routing between fishing and
// the spot / shop / log / help panels. Screenshot scenes (?shot=cover|catch|
// spots|shop) freeze a real game state built by shots.js and render it as-is.

import { freshState, loadGame, rollOrders, recordCatch, spendCast, buyOrEquip, phase, spot } from './state.js';
import { beginCharge, releaseCast, stepCast, WATER_Y, ROD_TIP } from './cast.js';
import { beginFight, stepFight, tensionFraction } from './fight.js';
import { ALL_GEAR } from './gear.js';
import { PHASE_FEEDING } from './spots.js';
import { drawSky, drawWater, drawBackdrop, drawPier, STAGE_W, STAGE_H } from './water.js';
import { drawFish, fishPixelLength } from './fish-art.js';
import {
  drawHud, drawCastGauges, drawBiteFlag, drawFightHud, drawCatchCard,
  drawOrders, drawSpotsPanel, drawShopPanel, drawLogPanel, drawHelpPanel, panel,
} from './hud.js';
import { sfx, setMuted } from './audio.js';
import { buildShotState } from './shots.js';

const canvas = document.getElementById('harbor');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const state = shotName ? buildShotState(shotName) : freshState();
if (!shotName) {
  loadGame(state);
  rollOrders(state);
  setMuted(state.muted);
  state.hint = 'Hold SPACE to charge the cast — 1-4 choose water, B shop, L log.';
}

const input = { reel: false, depthUp: false, depthDown: false };
let reelClickTimer = 0;

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function splashAt(x, y, count, power = 1) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (state.rng() - 0.5) * 1.5;
    const speed = (90 + state.rng() * 190) * power;
    state.particles.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      life: 0.55 + state.rng() * 0.4, size: 2 + state.rng() * 3.4,
    });
  }
}

function showMessage(title, body) {
  state.mode = 'message';
  state.message = { title, body, until: state.time + 2.6 };
  state.hint = 'SPACE to cast again.';
}

function endCastToIdle() {
  state.cast = null;
  state.fight = null;
  state.mode = 'idle';
  const event = spendCast(state);
  if (event === 'new-day') {
    showMessage(`DAY ${state.day} — first light`, 'The ledger turns a page. New kitchen orders are pinned up.');
    sfx.dawnPad();
  } else if (event === 'phase') {
    state.hint = `The light turns: ${phase(state).name}. ${PHASE_FEEDING[phase(state).id]} Hold SPACE to cast.`;
  } else {
    state.hint = 'Hold SPACE to charge the next cast.';
  }
}

function pressAction() {
  if (state.overlay) { state.overlay = null; return; }
  if (state.mode === 'idle') beginCharge(state);
  else if (state.mode === 'bite' && state.cast && state.cast.species) {
    const species = state.cast.species;
    beginFight(state, species);
    sfx.hook();
    splashAt(state.fight.fishX, WATER_Y, 26, 1.1);
    announce(`Hooked a ${species.name}!`);
  } else if (state.mode === 'waiting') {
    // Striking at a nibble spooks whatever was circling.
    showMessage('Too eager!', 'That was only a nibble — the fish bolted. Wait for the hard dip.');
    sfx.denied();
    state.cast = null;
    setTimeout(() => { if (state.mode === 'message') endCastToIdle(); }, 900);
  } else if (state.mode === 'landed' || state.mode === 'message') {
    state.message = null;
    endCastToIdle();
  }
}

function releaseAction() {
  if (state.mode === 'charging') {
    releaseCast(state);
    sfx.cast();
  }
}

function handleCastEvent(event) {
  if (event === 'splash') {
    sfx.splash();
    splashAt(state.cast.lureX, WATER_Y, 20, 0.9);
  } else if (event === 'nibble') {
    sfx.nibble();
    splashAt(state.cast.lureX, WATER_Y, 4, 0.4);
  } else if (event === 'bite') {
    sfx.bite();
    splashAt(state.cast.lureX, WATER_Y, 16, 0.8);
    announce('Bite! Press space to hook.');
  } else if (event === 'missed') {
    showMessage('It spat the hook…', 'The bite window closed. Watch for the red flag and strike inside the ring.');
    state.cast = null;
  } else if (event === 'dead-water') {
    showMessage('Dead water', `Nothing feeds at this depth in ${spot(state).name} at ${phase(state).name}. Change depth, spot, or hour.`);
    state.cast = null;
  }
}

function handleFightEvent(event) {
  const fight = state.fight;
  if (event === 'leap') {
    sfx.leap();
    splashAt(fight.fishX, WATER_Y, 30, 1.25);
    state.shake = Math.max(state.shake, 3);
  } else if (event === 'leap-splash') {
    sfx.splash();
    splashAt(fight.fishX, WATER_Y, 36, 1.3);
    state.shake = Math.max(state.shake, 4);
  } else if (event === 'landed') {
    const caught = recordCatch(state, fight.species, fight.kg, fight.value);
    state.mode = 'landed';
    state.fight = null;
    state.cast = null;
    state.shake = 6;
    splashAt(400, WATER_Y - 30, 42, 1.4);
    sfx.landed();
    setTimeout(() => (caught.orderBonus > 0 ? sfx.orderDone() : sfx.coins()), 260);
    state.hint = 'SPACE to log it and cast again.';
    announce(`Caught ${caught.species.name}, ${caught.kg} kilograms, ${caught.value} coins.`);
  } else if (event === 'snapped') {
    sfx.snap();
    state.shake = 7;
    showMessage('LINE SNAPPED!', `The ${fight.species.name} parted your line at full tension. Give line on the run — or buy stronger line (B).`);
    state.fight = null;
    state.cast = null;
  } else if (event === 'escaped') {
    showMessage('It shook free…', `The ${fight.species.name} took too much line and was gone. Reel the rests, not the runs.`);
    state.fight = null;
    state.cast = null;
  }
}

function update(dt) {
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt * 14);
  for (const p of state.particles) {
    p.vy += 620 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  if (state.paused || state.overlay) return;

  if (state.mode === 'message' && state.message && state.time > state.message.until) {
    state.message = null;
    endCastToIdle();
    return;
  }
  if (['charging', 'flying', 'sinking', 'waiting', 'bite'].includes(state.mode)) {
    handleCastEvent(stepCast(state, dt, input));
  } else if (state.mode === 'fight') {
    handleFightEvent(stepFight(state, dt, input));
    if (input.reel && state.mode === 'fight') {
      reelClickTimer -= dt;
      if (reelClickTimer <= 0) {
        sfx.reelClick(tensionFraction(state));
        reelClickTimer = 0.11;
      }
    }
  }
}

/** The angler on the pier: hat, coat, and a rod that bends with the load. */
function drawAngler(ctx2, bend) {
  const feetY = WATER_Y - 44;
  const hipX = 252;
  ctx2.lineCap = 'round';
  // Legs + boots
  ctx2.strokeStyle = '#26313e';
  ctx2.lineWidth = 13;
  ctx2.beginPath();
  ctx2.moveTo(hipX - 4, feetY - 52);
  ctx2.lineTo(hipX - 16, feetY - 4);
  ctx2.moveTo(hipX + 8, feetY - 52);
  ctx2.lineTo(hipX + 24, feetY - 4);
  ctx2.stroke();
  // Coat
  ctx2.fillStyle = '#b84a38';
  ctx2.beginPath();
  ctx2.moveTo(hipX - 22, feetY - 48);
  ctx2.quadraticCurveTo(hipX - 26, feetY - 118, hipX - 6, feetY - 132);
  ctx2.lineTo(hipX + 20, feetY - 128);
  ctx2.quadraticCurveTo(hipX + 28, feetY - 80, hipX + 24, feetY - 48);
  ctx2.closePath();
  ctx2.fill();
  ctx2.fillStyle = '#8f3627';
  ctx2.fillRect(hipX - 22, feetY - 62, 48, 9);
  // Head + sou'wester hat
  ctx2.fillStyle = '#e8b48c';
  ctx2.beginPath();
  ctx2.arc(hipX + 6, feetY - 148, 17, 0, Math.PI * 2);
  ctx2.fill();
  ctx2.fillStyle = '#e8c33a';
  ctx2.beginPath();
  ctx2.ellipse(hipX + 6, feetY - 160, 30, 8, -0.08, 0, Math.PI * 2);
  ctx2.fill();
  ctx2.beginPath();
  ctx2.arc(hipX + 4, feetY - 162, 17, Math.PI, Math.PI * 2);
  ctx2.fill();
  // Arms to the rod grip
  const gripX = hipX + 44;
  const gripY = feetY - 104;
  ctx2.strokeStyle = '#b84a38';
  ctx2.lineWidth = 12;
  ctx2.beginPath();
  ctx2.moveTo(hipX + 14, feetY - 120);
  ctx2.quadraticCurveTo(hipX + 40, feetY - 116, gripX, gripY);
  ctx2.stroke();
  ctx2.fillStyle = '#e8b48c';
  ctx2.beginPath();
  ctx2.arc(gripX, gripY, 7, 0, Math.PI * 2);
  ctx2.fill();
  // Rod: quadratic bend grows with load; tip stays at ROD_TIP for the line math.
  ctx2.strokeStyle = '#3a2a1c';
  ctx2.lineWidth = 5;
  ctx2.beginPath();
  ctx2.moveTo(gripX - 16, gripY + 12);
  ctx2.quadraticCurveTo(
    (gripX + ROD_TIP.x) / 2 + bend * 46,
    (gripY + ROD_TIP.y) / 2 - 34 + bend * 58,
    ROD_TIP.x, ROD_TIP.y + bend * 26,
  );
  ctx2.stroke();
  // Reel
  ctx2.fillStyle = '#c8ccd2';
  ctx2.beginPath();
  ctx2.arc(gripX + 4, gripY + 14, 9, 0, Math.PI * 2);
  ctx2.fill();
  return { tipX: ROD_TIP.x, tipY: ROD_TIP.y + bend * 26 };
}

/** Line from rod tip to lure/fish: slack sags, tension pulls it straight and pale. */
function drawLine(ctx2, tip, targetX, targetY, tension01) {
  const sag = (1 - Math.min(1, tension01)) * 90;
  ctx2.strokeStyle = tension01 > 0.85 ? 'rgba(255,120,100,0.95)' : 'rgba(240,248,255,0.85)';
  ctx2.lineWidth = tension01 > 0.6 ? 2.6 : 1.8;
  ctx2.beginPath();
  ctx2.moveTo(tip.tipX, tip.tipY);
  ctx2.quadraticCurveTo((tip.tipX + targetX) / 2, (tip.tipY + targetY) / 2 + sag, targetX, targetY);
  ctx2.stroke();
}

function drawBobberAndLure(ctx2) {
  const cast = state.cast;
  if (!cast) return;
  if (state.mode === 'flying' || state.mode === 'charging') {
    ctx2.fillStyle = '#ffd166';
    ctx2.beginPath();
    ctx2.arc(cast.lureX, cast.lureY, 6, 0, Math.PI * 2);
    ctx2.fill();
    return;
  }
  // Bobber at the surface, lure below on a short leader.
  const bobY = WATER_Y - 4 + Math.sin(state.time * 2.4) * 2.5 + (state.mode === 'bite' ? 9 : 0);
  ctx2.strokeStyle = 'rgba(240,248,255,0.6)';
  ctx2.lineWidth = 1.4;
  ctx2.beginPath();
  ctx2.moveTo(cast.lureX, bobY);
  ctx2.lineTo(cast.lureX, cast.lureY);
  ctx2.stroke();
  ctx2.fillStyle = '#e83a2e';
  ctx2.beginPath();
  ctx2.arc(cast.lureX, bobY, 10, Math.PI, Math.PI * 2);
  ctx2.fill();
  ctx2.fillStyle = '#ffffff';
  ctx2.beginPath();
  ctx2.arc(cast.lureX, bobY, 10, 0, Math.PI);
  ctx2.fill();
  ctx2.fillStyle = '#ffd166';
  ctx2.beginPath();
  ctx2.ellipse(cast.lureX, cast.lureY, 11, 5, 0.5, 0, Math.PI * 2);
  ctx2.fill();
  // Ripple rings where the lure sits.
  ctx2.strokeStyle = 'rgba(220,242,255,0.5)';
  for (let i = 0; i < 2; i++) {
    const r = 16 + ((state.time * 26 + i * 22) % 44);
    ctx2.globalAlpha = Math.max(0, 0.55 - r / 110);
    ctx2.lineWidth = 2;
    ctx2.beginPath();
    ctx2.ellipse(cast.lureX, WATER_Y + 3, r, r * 0.26, 0, 0, Math.PI * 2);
    ctx2.stroke();
  }
  ctx2.globalAlpha = 1;
}

/** Ambient fish shadows cruising under the surface, hinting at the water's life. */
function drawAmbientFish(ctx2) {
  ctx2.save();
  ctx2.globalAlpha = 0.32;
  for (let i = 0; i < 5; i++) {
    const speed = 14 + i * 5;
    const x = ((i * 317 + state.time * speed) % 1080) + 360;
    const y = WATER_Y + 56 + (i % 3) * 62 + Math.sin(state.time * 0.8 + i * 2) * 8;
    ctx2.fillStyle = '#0c2438';
    ctx2.beginPath();
    ctx2.ellipse(x, y, 34 + i * 6, 10 + i * 1.6, 0, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.beginPath();
    ctx2.moveTo(x + 34 + i * 6, y);
    ctx2.lineTo(x + 54 + i * 7, y - 12);
    ctx2.lineTo(x + 54 + i * 7, y + 12);
    ctx2.closePath();
    ctx2.fill();
  }
  ctx2.restore();
}

function render() {
  const scale = Math.min(canvas.width / STAGE_W, canvas.height / STAGE_H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b1622';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - STAGE_W * scale) / 2, (canvas.height - STAGE_H * scale) / 2);
  if (state.shake > 0) {
    ctx.translate((state.rng() - 0.5) * state.shake * 2, (state.rng() - 0.5) * state.shake * 2);
  }

  const phaseData = phase(state);
  drawSky(ctx, phaseData, state.time);
  drawBackdrop(ctx, spot(state), phaseData, state.time);
  drawWater(ctx, phaseData, state.time);
  drawAmbientFish(ctx);
  drawPier(ctx, state.time);

  const bend = state.mode === 'fight' ? Math.min(1, tensionFraction(state))
    : state.mode === 'charging' ? state.cast.power * 0.45 : 0.12;
  const tip = drawAngler(ctx, bend);

  if (state.fight) {
    const fight = state.fight;
    const angle = fight.mood === 'leap'
      ? Math.cos(Math.min(1, Math.max(0, fight.leapT)) * Math.PI) * 0.75
      : Math.sin(state.time * 3) * 0.08;
    drawLine(ctx, tip, fight.fishX - fishPixelLength(fight.species, fight.kg) * 0.42, fight.fishY, tensionFraction(state));
    drawFish(ctx, fight.species, fight.fishX, fight.fishY,
      fishPixelLength(fight.species, fight.kg), angle, state.time * 11);
    if (fight.fishY < WATER_Y) {
      // Spray trail under a leaping fish.
      ctx.fillStyle = 'rgba(230,246,255,0.75)';
      for (let i = 0; i < 14; i++) {
        const px = fight.fishX + 30 + i * 13;
        const py = fight.fishY + 26 + i * i * 1.15;
        if (py < WATER_Y) {
          ctx.beginPath();
          ctx.arc(px, py, 3.4 - i * 0.14, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  } else if (state.cast && state.mode !== 'idle') {
    drawLine(ctx, tip, state.cast.lureX, state.mode === 'flying' || state.mode === 'charging' ? state.cast.lureY : WATER_Y - 6, 0.25);
    drawBobberAndLure(ctx);
  }

  // Splash particles.
  ctx.fillStyle = 'rgba(235,248,255,0.9)';
  for (const p of state.particles) {
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawHud(ctx, state);
  if (!state.overlay) drawOrders(ctx, state);
  drawCastGauges(ctx, state);
  drawBiteFlag(ctx, state);
  drawFightHud(ctx, state);
  drawCatchCard(ctx, state);

  if (state.mode === 'message' && state.message) {
    panel(ctx, 340, 238, 600, 150, state.message.title);
    ctx.fillStyle = '#f4ecd8';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.textAlign = 'left';
    const words = state.message.body.split(' ');
    let line = '';
    let ly = 316;
    for (const word of words) {
      if (ctx.measureText(`${line} ${word}`).width > 540 && line) {
        ctx.fillText(line, 372, ly);
        ly += 27;
        line = word;
      } else line = line ? `${line} ${word}` : word;
    }
    if (line) ctx.fillText(line, 372, ly);
  }
  if (state.paused) {
    panel(ctx, 470, 290, 340, 110, 'PAUSED');
    ctx.fillStyle = '#f4ecd8';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('P to resume · the fish wait.', 500, 362);
  }
  if (state.overlay === 'spots') drawSpotsPanel(ctx, state);
  if (state.overlay === 'shop') drawShopPanel(ctx, state);
  if (state.overlay === 'log') drawLogPanel(ctx, state);
  if (state.overlay === 'help') drawHelpPanel(ctx, state);
}

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName) update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- input: keyboard + mouse, named actions only ----
const SPOT_KEYS = ['pier', 'reef', 'mangrove', 'lighthouse'];
window.addEventListener('keydown', (event) => {
  if (shotName) return;
  const key = event.key.toLowerCase();
  if (key === ' ') {
    event.preventDefault();
    if (!event.repeat) { input.reel = true; pressAction(); }
  } else if (key === 'w' || key === 'arrowup') input.depthUp = true;
  else if (key === 's' || key === 'arrowdown') input.depthDown = true;
  else if (['1', '2', '3', '4'].includes(key) && state.mode === 'idle') {
    state.spotId = SPOT_KEYS[Number(key) - 1];
    state.overlay = null;
    state.hint = `${spot(state).name} — ${spot(state).tag}. Hold SPACE to cast.`;
    sfx.dawnPad();
  } else if (key === 'b') state.overlay = state.overlay === 'shop' ? null : 'shop';
  else if (key === 'l') state.overlay = state.overlay === 'log' ? null : 'log';
  else if (key === 'h') state.overlay = state.overlay === 'help' ? null : 'help';
  else if (key === 'tab') { event.preventDefault(); state.overlay = state.overlay === 'spots' ? null : 'spots'; }
  else if (key === 'p') state.paused = !state.paused;
  else if (key === 'm') { state.muted = !state.muted; setMuted(state.muted); }
  else if (key === 'r' && state.mode === 'idle') {
    state.phaseIndex = 0;
    state.castsLeftInPhase = 6;
    state.day += 1;
    state.dayCatchCount = 0;
    state.dayValue = 0;
    rollOrders(state);
    state.hint = `DAY ${state.day} — dawn again. Hold SPACE to cast.`;
    sfx.dawnPad();
  } else if (state.overlay === 'shop' && 'abcdefghijk'.includes(key)) {
    const item = ALL_GEAR['abcdefghijk'.indexOf(key)];
    if (item) {
      const result = buyOrEquip(state, item);
      if (result === 'poor') sfx.denied(); else sfx.buy();
      state.hint = result === 'poor'
        ? `Not enough coins for the ${item.name} yet.`
        : `${item.name} ${result === 'bought' ? 'bought and' : ''} equipped.`;
    }
  }
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  if (key === ' ') { input.reel = false; releaseAction(); }
  if (key === 'w' || key === 'arrowup') input.depthUp = false;
  if (key === 's' || key === 'arrowdown') input.depthDown = false;
});
canvas.addEventListener('pointerdown', () => {
  if (shotName) return;
  input.reel = true;
  pressAction();
});
canvas.addEventListener('pointerup', () => {
  input.reel = false;
  releaseAction();
});
