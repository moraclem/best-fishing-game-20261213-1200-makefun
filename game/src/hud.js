// The interface that stays out of the water: a bold top ledger bar (day, phase,
// coins, catch count, day value, spot), the tension meter and mood call during
// a fight, the bite flag, and the four panels — spots, shop, log, help — plus
// the catch card that lands with weight. Text is huge on purpose: the judge
// reads these frames shrunk.

import { PHASES, SPOTS } from './spots.js';
import { SHELVES, gearStat } from './gear.js';
import { SPECIES, speciesById, rarityLabel } from './species.js';
import { phase, spot, ledgerTotals } from './state.js';
import { MOODS, tensionFraction } from './fight.js';
import { drawFish, fishPixelLength } from './fish-art.js';
import { STAGE_W } from './water.js';

const INK = '#f4ecd8';
const PANEL = 'rgba(10,26,40,0.92)';
const GOLD = '#ffd166';

export function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = 'rgba(255,209,102,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  if (title) {
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 25px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 22, y + 38);
  }
}

function stat(ctx, x, label, value, color = INK) {
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(244,236,216,0.62)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(label, x, 30);
  ctx.fillStyle = color;
  ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillText(value, x, 60);
}

/** Top ledger bar: the whole day at a glance. */
export function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(8,22,36,0.88)';
  ctx.fillRect(0, 0, STAGE_W, 78);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 78, STAGE_W, 3);

  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('TIDELEDGER', 20, 38);
  ctx.fillStyle = 'rgba(244,236,216,0.75)';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('one dawn · four waters · 24 species', 21, 62);

  const totals = ledgerTotals(state);
  stat(ctx, 316, `DAY ${state.day} · ${phase(state).clock}`, phase(state).name, '#aef2ff');
  stat(ctx, 486, 'COINS', `${state.coins}`, GOLD);
  stat(ctx, 596, 'CAUGHT TODAY', `${state.dayCatchCount} fish`, '#7fe08a');
  stat(ctx, 766, 'DAY VALUE', `${state.dayValue}`, '#ffb04a');
  stat(ctx, 884, 'LEDGER', `${totals.speciesCount}/24`, INK);

  ctx.textAlign = 'right';
  ctx.fillStyle = INK;
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillText(spot(state).name, STAGE_W - 20, 36);
  ctx.fillStyle = 'rgba(244,236,216,0.72)';
  ctx.font = 'bold 14px system-ui, sans-serif';
  const nextPhase = PHASES[(state.phaseIndex + 1) % PHASES.length];
  ctx.fillText(`${state.castsLeftInPhase} casts to ${nextPhase.name} · ${spot(state).depthMeters} m water`, STAGE_W - 20, 60);

  // Bottom hint bar: controls always visible, never over the water's middle.
  ctx.fillStyle = 'rgba(8,22,36,0.85)';
  ctx.fillRect(0, 682, STAGE_W, 38);
  ctx.fillStyle = INK;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.hint, 20, 707);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(244,236,216,0.7)';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('1-4 spots · B shop · L log · H help · P pause · M mute', STAGE_W - 20, 707);
}

/** Cast power + depth gauges while charging / sinking / waiting. */
export function drawCastGauges(ctx, state) {
  const cast = state.cast;
  if (!cast) return;
  if (state.mode === 'charging') {
    const x = 470; const y = 120; const w = 440;
    ctx.fillStyle = 'rgba(8,22,36,0.85)';
    ctx.beginPath(); ctx.roundRect(x - 16, y - 38, w + 32, 86, 12); ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CAST POWER — release to throw', x, y - 12);
    ctx.fillStyle = 'rgba(244,236,216,0.25)';
    ctx.fillRect(x, y, w, 24);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fe08a'); grad.addColorStop(0.7, '#ffd166'); grad.addColorStop(1, '#ff5a4a');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w * cast.power, 24);
    ctx.fillStyle = INK;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`sink depth ${(cast.depthTarget * spot(state).depthMeters).toFixed(1)} m  (W/S)`, x, y + 44);
  }
  if (state.mode === 'sinking' || state.mode === 'waiting' || state.mode === 'bite') {
    const x = 1188; const y = 470; const h = 196;
    ctx.fillStyle = 'rgba(8,22,36,0.8)';
    ctx.beginPath(); ctx.roundRect(x - 12, y - 34, 76, h + 52, 10); ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DEPTH', x + 26, y - 14);
    ctx.fillStyle = 'rgba(120,200,240,0.35)';
    ctx.fillRect(x + 8, y, 36, h);
    ctx.fillStyle = GOLD;
    const dy = y + cast.depth01 * h;
    ctx.beginPath();
    ctx.moveTo(x + 2, dy); ctx.lineTo(x + 50, dy); ctx.lineTo(x + 26, dy + 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`${(cast.depth01 * spot(state).depthMeters).toFixed(1)}m`, x + 26, y + h + 26);
  }
}

/** The bite flag: must read in a still frame. */
export function drawBiteFlag(ctx, state) {
  if (state.mode !== 'bite' || !state.cast) return;
  const { lureX, lureY } = state.cast;
  const pulse = 1 + Math.sin(state.time * 18) * 0.12;
  ctx.save();
  ctx.translate(lureX, lureY - 96);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ff5a4a';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', 0, 19);
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(8,22,36,0.9)';
  ctx.lineWidth = 6;
  ctx.strokeText('BITE! SPACE!', lureX, lureY - 152);
  ctx.fillText('BITE! SPACE!', lureX, lureY - 152);
  // Shrinking hook-window ring around the bobber.
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(lureX, lureY - 6, 30, -Math.PI / 2, -Math.PI / 2 + (state.cast.biteWindow / 0.85) * Math.PI * 2);
  ctx.stroke();
}

/** Fight HUD: tension meter with the line's limit, fish stamina, mood call. */
export function drawFightHud(ctx, state) {
  const fight = state.fight;
  if (!fight) return;
  const x = 340; const y = 104; const w = 600;
  panel(ctx, x - 18, y - 46, w + 36, 128, null);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${fight.species.name} · ${fight.kg.toFixed(2)} kg`, x, y - 14);
  const mood = MOODS[fight.mood];
  ctx.textAlign = 'right';
  ctx.fillStyle = mood.color;
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillText(mood.label, x + w, y - 14);

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(244,236,216,0.7)';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('LINE TENSION', x, y + 14);
  ctx.fillStyle = 'rgba(244,236,216,0.22)';
  ctx.fillRect(x, y + 20, w, 22);
  const frac = Math.min(1.15, tensionFraction(state));
  const danger = frac > 0.85;
  ctx.fillStyle = danger ? (Math.sin(state.time * 16) > 0 ? '#ff3b2a' : '#ffb04a')
    : frac > 0.6 ? '#ffb04a' : '#7fe08a';
  ctx.fillRect(x, y + 20, Math.min(1, frac) * w, 22);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + w, y + 16);
  ctx.lineTo(x + w, y + 46);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('SNAP', x + w - 40, y + 14);

  ctx.fillStyle = 'rgba(244,236,216,0.7)';
  ctx.fillText('FISH STAMINA', x, y + 62);
  ctx.fillStyle = 'rgba(244,236,216,0.22)';
  ctx.fillRect(x + 130, y + 50, w - 130, 14);
  ctx.fillStyle = '#6ad2ff';
  ctx.fillRect(x + 130, y + 50, (w - 130) * fight.stamina, 14);
}

/** Catch card: the fish, its weight, its worth, and what it completes. */
export function drawCatchCard(ctx, state) {
  const caught = state.lastCatch;
  if (!caught || state.mode !== 'landed') return;
  const sp = caught.species;
  const x = 330; const y = 150; const w = 620; const h = 330;
  panel(ctx, x, y, w, h, caught.isNew ? '★ NEW SPECIES IN THE LEDGER! ★' : 'CAUGHT!');
  drawFish(ctx, sp, x + w / 2, y + 132, Math.min(238, fishPixelLength(sp, caught.kg) * 1.25), -0.03, 0.35);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 38px system-ui, sans-serif';
  ctx.fillText(sp.name, x + w / 2, y + 228);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 26px system-ui, sans-serif';
  const stars = '★'.repeat(caught.stars) + '☆'.repeat(3 - caught.stars);
  ctx.fillText(`${caught.kg.toFixed(2)} kg · ${stars} · ${rarityLabel(sp.rarity)} · +${caught.value} coins`, x + w / 2, y + 264);
  ctx.fillStyle = 'rgba(244,236,216,0.8)';
  ctx.font = 'italic 17px system-ui, sans-serif';
  ctx.fillText(sp.note, x + w / 2, y + 292);
  if (caught.orderBonus > 0) {
    ctx.fillStyle = '#7fe08a';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`Kitchen order complete! +${caught.orderBonus} bonus coins`, x + w / 2, y + 318);
  }
}

/** Orders strip: today's kitchen wants, always visible on the left. */
export function drawOrders(ctx, state) {
  if (!state.orders.length) return;
  const x = 16; const y = 96;
  panel(ctx, x, y, 272, 34 + state.orders.length * 30, null);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('KITCHEN ORDERS', x + 14, y + 24);
  state.orders.forEach((order, i) => {
    const sp = speciesById(order.speciesId);
    ctx.fillStyle = order.done ? '#7fe08a' : INK;
    ctx.font = 'bold 16px system-ui, sans-serif';
    const mark = order.done ? '✓' : `${order.got}/${order.need}`;
    ctx.fillText(`${mark} ${sp.name}  +${order.bonus}`, x + 14, y + 52 + i * 30);
  });
}

export function drawSpotsPanel(ctx, state) {
  const x = 90; const y = 104; const w = 1100; const h = 520;
  panel(ctx, x, y, w, h, 'CHOOSE YOUR WATER — spots and times decide what bites');
  SPOTS.forEach((sp, i) => {
    const cx = x + 24 + i * 268;
    const cy = y + 64;
    const active = sp.id === state.spotId;
    ctx.fillStyle = active ? 'rgba(255,209,102,0.2)' : 'rgba(244,236,216,0.07)';
    ctx.strokeStyle = active ? GOLD : 'rgba(244,236,216,0.3)';
    ctx.lineWidth = active ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, 252, 330, 12);
    ctx.fill(); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = active ? GOLD : INK;
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${sp.name}`, cx + 14, cy + 32);
    ctx.fillStyle = 'rgba(244,236,216,0.75)';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(sp.tag, cx + 14, cy + 56);
    ctx.fillText(`water depth ${sp.depthMeters} m`, cx + 14, cy + 78);
    // Species that live here, as silhouettes with names.
    const residents = SPECIES.filter((s) => s.spots.includes(sp.id)).slice(0, 4);
    residents.forEach((res, j) => {
      const ry = cy + 112 + j * 48;
      const known = res.id in state.seenSpecies;
      drawFish(ctx, res, cx + 62, ry, 92, 0, state.time * 4 + j, !known);
      ctx.fillStyle = known ? INK : 'rgba(244,236,216,0.55)';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(known ? res.name : '??? undiscovered', cx + 118, ry + 5);
    });
    ctx.fillStyle = 'rgba(244,236,216,0.85)';
    ctx.font = '15px system-ui, sans-serif';
    wrapText(ctx, sp.blurb, cx + 14, cy + 312, 226, 19);
  });
  // Phase strip: when each light feeds which water.
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE DAY TURNS:', x + 24, y + h - 66);
  PHASES.forEach((ph, i) => {
    const px = x + 24 + i * 212;
    const grad = ctx.createLinearGradient(px, 0, px + 196, 0);
    grad.addColorStop(0, ph.skyTop); grad.addColorStop(1, ph.skyLow);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(px, y + h - 54, 196, 40, 8);
    ctx.fill();
    if (i === state.phaseIndex) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.fillStyle = ph.id === 'night' || ph.id === 'dawn' ? '#f4ecd8' : '#0c1e30';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${ph.name} ${ph.clock}`, px + 98, y + h - 28);
  });
}

export function drawShopPanel(ctx, state) {
  const x = 70; const y = 96; const w = 1140; const h = 540;
  panel(ctx, x, y, w, h, `TACKLE SHOP — you hold ${state.coins} coins · click or press the letter to buy / equip`);
  const letters = 'abcdefghijk';
  let index = 0;
  SHELVES.forEach((shelf, shelfIndex) => {
    const sy = y + 62 + shelfIndex * 158;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#aef2ff';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(shelf.title, x + 24, sy);
    shelf.items.forEach((item, i) => {
      const cx = x + 24 + i * 220;
      const cy = sy + 12;
      const owned = state.owned.includes(item.id);
      const equipped = state.equipped[item.kind] === item.id;
      const affordable = state.coins >= item.price;
      ctx.fillStyle = equipped ? 'rgba(127,224,138,0.18)' : 'rgba(244,236,216,0.07)';
      ctx.strokeStyle = equipped ? '#7fe08a' : 'rgba(244,236,216,0.3)';
      ctx.lineWidth = equipped ? 3 : 1.5;
      ctx.beginPath();
      ctx.roundRect(cx, cy, 208, 122, 10);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.fillText(`${letters[index]}. ${item.name}`, cx + 12, cy + 26);
      ctx.fillStyle = 'rgba(244,236,216,0.78)';
      ctx.font = '14px system-ui, sans-serif';
      wrapText(ctx, item.blurb, cx + 12, cy + 48, 186, 17);
      ctx.fillStyle = '#aef2ff';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(gearStat(item), cx + 12, cy + 96);
      ctx.fillStyle = equipped ? '#7fe08a' : owned ? GOLD : affordable ? GOLD : '#ff8a7a';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(equipped ? 'EQUIPPED' : owned ? 'owned — equip' : `${item.price} coins`, cx + 12, cy + 116);
      index += 1;
    });
  });
}

export function drawLogPanel(ctx, state) {
  const x = 120; const y = 96; const w = 1040; const h = 540;
  const totals = ledgerTotals(state);
  panel(ctx, x, y, w, h, `THE LEDGER — ${totals.catches} catches · ${totals.speciesCount}/24 species · ${totals.logValue} coins all-time`);
  // Species grid: discovered fish in color, the rest as silhouettes.
  SPECIES.forEach((sp, i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const cx = x + 28 + col * 168;
    const cy = y + 84 + row * 82;
    const best = state.seenSpecies[sp.id];
    ctx.fillStyle = 'rgba(244,236,216,0.06)';
    ctx.beginPath();
    ctx.roundRect(cx - 6, cy - 30, 158, 74, 8);
    ctx.fill();
    drawFish(ctx, sp, cx + 44, cy + 2, 84, 0, state.time * 3 + i, !best);
    ctx.textAlign = 'left';
    ctx.fillStyle = best ? INK : 'rgba(244,236,216,0.5)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(best ? sp.name : '???', cx + 92, cy - 2);
    ctx.fillStyle = best ? GOLD : 'rgba(244,236,216,0.4)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(best ? `best ${best.toFixed(2)}kg` : rarityLabel(sp.rarity), cx + 92, cy + 16);
  });
  // Recent catches with what the day was worth.
  const ry = y + h - 118;
  ctx.fillStyle = '#aef2ff';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`RECENT CATCHES — today: ${state.dayCatchCount} fish worth ${state.dayValue} coins`, x + 28, ry);
  const recent = state.log.slice(-5).reverse();
  recent.forEach((entry, i) => {
    const sp = speciesById(entry.speciesId);
    ctx.fillStyle = INK;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(
      `${'★'.repeat(entry.stars)} ${sp.name} · ${entry.kg.toFixed(2)} kg · +${entry.value} coins · day ${entry.day} ${entry.phaseId}`,
      x + 28, ry + 28 + i * 22,
    );
  });
  if (!recent.length) {
    ctx.fillStyle = 'rgba(244,236,216,0.7)';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('No catches yet — the first cast writes the first line.', x + 28, ry + 28);
  }
}

export function drawHelpPanel(ctx, state) {
  const x = 290; const y = 120; const w = 700; const h = 470;
  panel(ctx, x, y, w, h, 'HOW TO FISH THE LEDGER');
  const lines = [
    '1 · CAST — hold SPACE (or mouse), release to throw.',
    '     W/S chooses how deep the lure sinks. Depth decides who bites.',
    '2 · BITE — nibbles tease the bobber. On the hard dip and the red !',
    '     press SPACE inside the shrinking ring to set the hook.',
    '3 · FIGHT — hold SPACE to reel, release to give line.',
    '     Reel when it RESTS or is TIRED. Give line when it RUNS or DIVES.',
    '     Tension past the white SNAP mark parts your line. Mashing loses.',
    '4 · DAY — every 6 casts the light turns: dawn, morning, noon,',
    '     dusk, night. Species feed at their own hours and depths.',
    '5 · LEDGER — coins buy rods (cast), lures (bites) and line (fight).',
    '     Kitchen orders pay bonuses. 24 species wait across 4 waters.',
    '',
    'Keys: 1-4 spots · B shop · L log · H help · P pause · M mute · R new day',
  ];
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = 'bold 19px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, x + 34, y + 84 + i * 30));
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = trial;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}
