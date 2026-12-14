// shop-and-log.js — one job: what the day was worth, and what to buy with it.
// Gear tiers that visibly change the cast, the catch log / codex panel, the
// daily order, and the day-end summary. Panels return their click regions so
// main.js can route mouse input without knowing the layout.

import { SPECIES, speciesById } from './species-catalog.js';
import { drawFish, roundRectPath } from './ice-water-render.js';
import { codexProgress } from './save-state.js';

// Six gear lines, three tiers each. Tier 0 is what you start with; every
// upgrade names the exact number it moves, so the shop reads as strategy.
export const GEAR = [
  { id: 'rod', label: 'ROD', tiers: [
    { name: 'Willow Stick', price: 0, effect: 'Reel speed 1.0×' },
    { name: 'Carbon Ice Rod', price: 180, effect: 'Reel speed 1.4× — gain line faster' },
    { name: 'Tournament Noodle', price: 520, effect: 'Reel speed 1.8× — soft tip saves light line' },
  ] },
  { id: 'line', label: 'LINE', tiers: [
    { name: '4 lb Mono', price: 0, effect: 'Tension cap 1.0×' },
    { name: '8 lb Fluoro', price: 140, effect: 'Tension cap 1.3× — survive longer surges' },
    { name: '14 lb Braid', price: 420, effect: 'Tension cap 1.7× — horse a muskie home' },
  ] },
  { id: 'jig', label: 'JIG', tiers: [
    { name: 'Lead Teardrop', price: 0, effect: 'Attraction 1.0×' },
    { name: 'Glow Tungsten', price: 120, effect: 'Attraction 1.4× — interest builds faster' },
    { name: 'Rattling Spoon', price: 380, effect: 'Attraction 1.9× — calls fish from the dark' },
  ] },
  { id: 'auger', label: 'AUGER', tiers: [
    { name: 'Hand Auger · 6"', price: 0, effect: 'Standard hole' },
    { name: 'K-Drill · 8"', price: 200, effect: '+15% coins — cleaner landings, less damage' },
    { name: 'Electric · 10"', price: 560, effect: '+35% coins — giants slide up whole' },
  ] },
  { id: 'sonar', label: 'SONAR', tiers: [
    { name: 'Eyes Only', price: 0, effect: 'Watch the shadow, trust the read' },
    { name: 'Flasher', price: 260, effect: 'Shows exact interest + fish depth tick' },
    { name: 'ClearView Live', price: 700, effect: 'Flasher plus +25% attraction trickle' },
  ] },
  { id: 'heater', label: 'HEATER', tiers: [
    { name: 'Cold Hands', price: 0, effect: 'Bite window 0.9 s' },
    { name: 'Buddy Heater', price: 150, effect: 'Bite window 1.25 s — warm fingers, fast hook' },
    { name: 'Shelter Stove', price: 400, effect: 'Bite window 1.6 s — never rush a bite' },
  ] },
];

// Fold the owned tiers into the numbers the fishing logic actually uses.
export function gearStats(save) {
  const g = save.gear;
  return {
    reelSpeed: [1.0, 1.4, 1.8][g.rod] * 2.05,
    tensionCap: [1.0, 1.3, 1.7][g.line],
    attractMul: [1.0, 1.4, 1.9][g.jig] * (g.sonar >= 2 ? 1.25 : 1),
    coinMul: [1.0, 1.15, 1.35][g.auger],
    biteWindow: [0.9, 1.25, 1.6][g.heater],
    sonarTier: g.sonar,
    rodTier: g.rod,
  };
}

export function nextTier(save, gearId) {
  const line = GEAR.find((g) => g.id === gearId);
  const owned = save.gear[gearId];
  if (!line || owned >= line.tiers.length - 1) return null;
  return { line, tier: line.tiers[owned + 1], tierIndex: owned + 1 };
}

// Buy if affordable. Returns the bought tier name, or null when refused.
export function buyGear(save, gearId) {
  const next = nextTier(save, gearId);
  if (!next || save.coins < next.tier.price) return null;
  save.coins -= next.tier.price;
  save.gear[gearId] = next.tierIndex;
  return next.tier.name;
}

// The day's order: two species the lodge kitchen wants, bonus on completion.
// Seeded by day number so it is stable all day and fresh tomorrow.
export function dailyOrder(day) {
  let s = (day * 2654435761) >>> 0;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const picks = [];
  while (picks.length < 2) {
    const sp = SPECIES[Math.floor(rnd() * SPECIES.length)];
    if (sp.kg[1] > 12) continue; // no lodge orders a sturgeon for lunch
    if (picks.some((p) => p.speciesId === sp.id)) continue;
    picks.push({ speciesId: sp.id, need: 1 + Math.floor(rnd() * 2), got: 0 });
  }
  const bonus = 90 + picks.reduce((sum, p) => sum + p.need * 35, 0);
  return { picks, bonus, paid: false };
}

export function orderLine(order) {
  const parts = order.picks.map((p) => {
    const sp = speciesById(p.speciesId);
    return `${sp.name} ${Math.min(p.got, p.need)}/${p.need}`;
  });
  return `LODGE ORDER: ${parts.join('  +  ')}  →  +${order.bonus} coins`;
}

// --------------------------------------------------------------------- panels
function panelShell(ctx, title, subtitle) {
  ctx.fillStyle = 'rgba(4,18,32,0.62)';
  ctx.fillRect(0, 0, 1280, 800);
  const x = 118, y = 96, w = 1044, h = 620;
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#10334f');
  grad.addColorStop(1, '#0a2438');
  ctx.fillStyle = grad;
  roundRectPath(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,215,250,0.5)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '800 40px "Trebuchet MS", sans-serif';
  ctx.fillText(title, x + 36, y + 58);
  ctx.fillStyle = '#a9cfe6';
  ctx.font = '600 21px "Trebuchet MS", sans-serif';
  ctx.fillText(subtitle, x + 38, y + 92);
  // Close button; main.js treats action 'close' as dismiss.
  const close = { x: x + w - 118, y: y + 26, w: 86, h: 44, action: 'close', label: 'CLOSE' };
  ctx.fillStyle = '#1d4e73';
  roundRectPath(ctx, close.x, close.y, close.w, close.h, 10);
  ctx.fill();
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '800 19px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CLOSE', close.x + close.w / 2, close.y + 29);
  ctx.textAlign = 'left';
  return { x, y, w, h, regions: [close] };
}

export function drawShopPanel(ctx, save, flashGearId) {
  const stats = gearStats(save);
  const shell = panelShell(ctx, 'GEAR SHOP',
    `Coins: ${save.coins}   ·   reel ${stats.reelSpeed.toFixed(1)} m/s   ·   tension cap ${stats.tensionCap.toFixed(1)}×   ·   bite window ${stats.biteWindow.toFixed(2)} s`);
  const { x, y } = shell;
  let rowY = y + 122;
  for (const line of GEAR) {
    const owned = save.gear[line.id];
    const current = line.tiers[owned];
    const next = nextTier(save, line.id);
    const flash = flashGearId === line.id;
    ctx.fillStyle = flash ? 'rgba(87,217,138,0.20)' : 'rgba(255,255,255,0.05)';
    roundRectPath(ctx, x + 30, rowY, 984, 72, 12);
    ctx.fill();
    // tier pips
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i <= owned ? '#57d98a' : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(x + 66 + i * 26, rowY + 36, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8fd0f2';
    ctx.font = '800 19px "Trebuchet MS", sans-serif';
    ctx.fillText(line.label, x + 156, rowY + 30);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = '800 25px "Trebuchet MS", sans-serif';
    ctx.fillText(current.name, x + 156, rowY + 60);
    if (next) {
      ctx.fillStyle = '#ffd9a0';
      ctx.font = '700 21px "Trebuchet MS", sans-serif';
      ctx.fillText(`→ ${next.tier.name}`, x + 470, rowY + 32);
      ctx.fillStyle = '#bcd9ec';
      ctx.font = '600 19px "Trebuchet MS", sans-serif';
      ctx.fillText(next.tier.effect, x + 470, rowY + 60);
      const afford = save.coins >= next.tier.price;
      const btn = { x: x + 856, y: rowY + 13, w: 132, h: 47, action: 'buy', gearId: line.id };
      ctx.fillStyle = afford ? '#2e9e5b' : 'rgba(255,255,255,0.12)';
      roundRectPath(ctx, btn.x, btn.y, btn.w, btn.h, 10);
      ctx.fill();
      ctx.fillStyle = afford ? '#ffffff' : '#7e97a8';
      ctx.font = '800 22px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${next.tier.price} ◎`, btn.x + btn.w / 2, btn.y + 32);
      ctx.textAlign = 'left';
      shell.regions.push(btn);
    } else {
      ctx.fillStyle = '#57d98a';
      ctx.font = '800 23px "Trebuchet MS", sans-serif';
      ctx.fillText('BEST IN CLASS ✓', x + 470, rowY + 46);
      ctx.fillStyle = '#bcd9ec';
      ctx.font = '600 19px "Trebuchet MS", sans-serif';
      ctx.fillText(current.effect, x + 720, rowY + 46);
    }
    rowY += 82;
  }
  return shell.regions;
}

// day: { catches: [{speciesId, kg, coins}], worth, order }
export function drawLogPanel(ctx, save, day) {
  const progress = codexProgress(save, SPECIES.length);
  const shell = panelShell(ctx, 'CATCH LOG',
    `Day ${save.day} worth ${day.worth} coins so far   ·   codex ${progress.found}/${progress.total} species   ·   lifetime ${save.totalCaught} fish, ${save.totalEarned} coins`);
  const { x, y } = shell;

  // Left: today's counted catches, newest last, with the running worth.
  ctx.fillStyle = '#8fd0f2';
  ctx.font = '800 21px "Trebuchet MS", sans-serif';
  ctx.fillText(`TODAY — ${day.catches.length} COUNTED`, x + 36, y + 138);
  let ly = y + 184;
  if (day.catches.length === 0) {
    ctx.fillStyle = '#bcd9ec';
    ctx.font = '600 20px "Trebuchet MS", sans-serif';
    ctx.fillText('Nothing on the ice yet. Drill in!', x + 36, ly);
  }
  for (const c of day.catches.slice(-9)) {
    const sp = speciesById(c.speciesId);
    drawFish(ctx, sp, x + 80, ly - 8, 70, 1, 1.2, {});
    ctx.fillStyle = '#eaf6ff';
    ctx.font = '700 21px "Trebuchet MS", sans-serif';
    ctx.fillText(sp.name, x + 142, ly);
    ctx.fillStyle = '#ffd9a0';
    ctx.font = '700 20px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${c.kg.toFixed(2)} kg · ${c.coins} ◎`, x + 452, ly);
    ctx.textAlign = 'left';
    ly += 42;
  }
  ctx.strokeStyle = 'rgba(150,215,250,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 36, ly + 2);
  ctx.lineTo(x + 452, ly + 2);
  ctx.stroke();
  ctx.fillStyle = '#57d98a';
  ctx.font = '800 26px "Trebuchet MS", sans-serif';
  ctx.fillText(`DAY WORTH: ${day.worth} ◎`, x + 36, ly + 42);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '700 17px "Trebuchet MS", sans-serif';
  const orderShort = day.order.picks.map((p) => {
    const sp = speciesById(p.speciesId);
    return `${sp.name} ${Math.min(p.got, p.need)}/${p.need}`;
  }).join(' + ');
  ctx.fillText(`ORDER: ${orderShort} → +${day.order.bonus} ◎${day.order.paid ? ' ✓ PAID' : ''}`, x + 36, ly + 74);

  // Right: the codex grid — found species in colour, the rest as shadows.
  const gx = x + 500;
  ctx.fillStyle = '#8fd0f2';
  ctx.font = '800 21px "Trebuchet MS", sans-serif';
  ctx.fillText('LAKE CODEX', gx, y + 138);
  const colW = 252, rowH = 46;
  SPECIES.forEach((sp, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = gx + col * colW;
    const cy = y + 152 + row * rowH;
    const slot = save.codex[sp.id];
    ctx.fillStyle = slot ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.025)';
    roundRectPath(ctx, cx, cy, colW - 14, rowH - 7, 9);
    ctx.fill();
    drawFish(ctx, sp, cx + 44, cy + 20, sp.shape.deep > 0.7 ? 52 : 66, 1, 0.8, { alpha: slot ? 1 : 0.22 });
    ctx.fillStyle = slot ? '#eaf6ff' : '#6e8a9e';
    ctx.font = '700 16px "Trebuchet MS", sans-serif';
    ctx.fillText(slot ? sp.name : '???', cx + 86, cy + 19);
    ctx.fillStyle = slot ? '#ffd9a0' : '#54707f';
    ctx.font = '600 14px "Trebuchet MS", sans-serif';
    ctx.fillText(slot ? `×${slot.count} · best ${slot.bestKg.toFixed(2)} kg` : 'not landed yet', cx + 86, cy + 37);
  });
  return shell.regions;
}

export function drawDaySummary(ctx, save, day, isNewBest) {
  const shell = panelShell(ctx, `DAY ${save.day} ON THE ICE`,
    isNewBest ? 'Your best day yet — the lodge is impressed.' : `Best day so far: ${save.bestDayWorth} coins.`);
  const { x, y } = shell;
  const biggest = day.catches.reduce((a, c) => (c.kg > (a ? a.kg : 0) ? c : a), null);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '800 34px "Trebuchet MS", sans-serif';
  ctx.fillText(`${day.catches.length} fish counted · ${day.worth} coins`, x + 60, y + 190);
  if (biggest) {
    const sp = speciesById(biggest.speciesId);
    drawFish(ctx, sp, x + 220, y + 300, 300, 1, 1.4, {});
    ctx.fillStyle = '#ffd9a0';
    ctx.font = '800 28px "Trebuchet MS", sans-serif';
    ctx.fillText(`Biggest: ${sp.name} — ${biggest.kg.toFixed(2)} kg`, x + 420, y + 292);
    ctx.fillStyle = '#bcd9ec';
    ctx.font = '600 22px "Trebuchet MS", sans-serif';
    ctx.fillText(sp.note, x + 420, y + 330);
  }
  ctx.fillStyle = '#bcd9ec';
  ctx.font = '600 23px "Trebuchet MS", sans-serif';
  ctx.fillText(orderLine(day.order) + (day.order.paid ? '  ✓ PAID' : '  (unfilled)'), x + 60, y + 430);
  ctx.fillText('Spend coins in the GEAR SHOP, then start the next day.', x + 60, y + 472);
  const btn = { x: x + 60, y: y + 510, w: 300, h: 58, action: 'nextday' };
  ctx.fillStyle = '#2e9e5b';
  roundRectPath(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 26px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`START DAY ${save.day + 1} →`, btn.x + btn.w / 2, btn.y + 39);
  ctx.textAlign = 'left';
  shell.regions.push(btn);
  return shell.regions;
}
