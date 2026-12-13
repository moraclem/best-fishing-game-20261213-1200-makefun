// shop-and-log.js — the harbourmaster's screens: the gear shop, the catch
// log and species codex, the spot map, daily orders and the end-of-day
// summary that shows what the day was worth. Panels sit over a dimmed scene
// and every row is drawn from the same data the game plays with.

import { FISHING_SPOTS, GEAR_SHOP, RARITY_COLOURS, RARITY_NAMES, SKY_SPECIES, TIMES_OF_DAY } from './species-catalog.js';
import { VIEW_H, VIEW_W, drawLabel, drawSkyFish, roundPanel } from './sky-water-render.js';

const PANEL_FILL = 'rgba(10,24,40,0.92)';
const PANEL_EDGE = 'rgba(201,151,63,0.85)';
const INK = '#f2ead8';
const MUTED = '#a8bccf';

function dimScene(ctx) {
  ctx.fillStyle = 'rgba(6,14,26,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

export function drawShopScreen(ctx, ledger, cursor, time) {
  dimScene(ctx);
  roundPanel(ctx, 150, 58, 980, 604, 18, PANEL_FILL, PANEL_EDGE);
  drawLabel(ctx, 'HARBOURMASTER’S GEAR SHOP', 196, 104, 34, '#ffc857');
  drawLabel(ctx, `Your purse: ${ledger.coins} coins   ·   Day ${ledger.day}`, 1084, 104, 22, INK, 'right');
  drawLabel(ctx, 'Rods lengthen the cast · lines forgive tension · lures draw rarer fish.  ↑↓ choose · Enter buy/equip · B or Esc back', 196, 140, 17, MUTED, 'left', '500');
  GEAR_SHOP.forEach((item, index) => {
    const col = Math.floor(index / 6);
    const row = index % 6;
    const x = 186 + col * 478;
    const y = 168 + row * 76;
    const owned = ledger.ownedGear.includes(item.id);
    const equipped = ledger.equipped[item.slot] === item.id;
    const selected = index === cursor;
    roundPanel(ctx, x, y, 452, 66, 12,
      selected ? 'rgba(201,151,63,0.28)' : 'rgba(255,255,255,0.05)',
      selected ? '#ffc857' : 'rgba(255,255,255,0.14)');
    drawLabel(ctx, item.slot.toUpperCase(), x + 16, y + 20, 13, '#7fd8a4');
    drawLabel(ctx, item.name, x + 16, y + 44, 21, INK);
    drawLabel(ctx, item.blurb, x + 236, y + 44, 15, MUTED, 'left', '500');
    const price = equipped ? 'EQUIPPED' : owned ? 'owned — equip' : `${item.cost} coins`;
    drawLabel(ctx, price, x + 436, y + 20, 17, equipped ? '#7fd8a4' : ledger.coins >= item.cost ? '#ffc857' : '#e88a7a', 'right');
  });
  drawLabel(ctx, `Equipped: ${equippedNames(ledger)}`, 196, 636, 18, INK);
  void time;
}

function equippedNames(ledger) {
  return ['rod', 'line', 'lure']
    .map((slot) => GEAR_SHOP.find((item) => item.id === ledger.equipped[slot]).name)
    .join('  ·  ');
}

export function buyOrEquipGear(ledger, item) {
  if (ledger.ownedGear.includes(item.id)) {
    ledger.equipped[item.slot] = item.id;
    return 'equipped';
  }
  if (ledger.coins < item.cost) return 'cannot-afford';
  ledger.coins -= item.cost;
  ledger.ownedGear.push(item.id);
  ledger.equipped[item.slot] = item.id;
  return 'bought';
}

export function drawLogAndCodex(ctx, ledger, today, time) {
  dimScene(ctx);
  roundPanel(ctx, 110, 52, 1060, 616, 18, PANEL_FILL, PANEL_EDGE);
  drawLabel(ctx, 'CATCH LOG & SKY CODEX', 156, 98, 34, '#ffc857');
  drawLabel(ctx, `Today: ${today.catches} fish · ${today.coins} coins of fish · best ${today.bestKg.toFixed(1)} kg`, 1124, 98, 21, INK, 'right');
  const found = Object.keys(ledger.codex).length;
  drawLabel(ctx, `Species found ${found}/${SKY_SPECIES.length} · lifetime catches ${ledger.lifetimeCatches} · purse ${ledger.coins} coins · L or Esc back`, 156, 132, 17, MUTED, 'left', '500');

  // Today's ledger lines on the left.
  drawLabel(ctx, 'TODAY’S LEDGER', 156, 168, 18, '#7fd8a4');
  const lines = today.log.slice(-9);
  if (lines.length === 0) drawLabel(ctx, 'No fish yet — the cloud sea is waiting.', 156, 202, 18, MUTED, 'left', '500');
  lines.forEach((entry, index) => {
    const y = 200 + index * 40;
    drawSkyFish(ctx, entry.species, 196, y, 62, 0, time + index);
    drawLabel(ctx, entry.species.name, 246, y - 9, 19, INK);
    drawLabel(ctx, `${entry.weightKg.toFixed(1)} kg · ${RARITY_NAMES[entry.species.rarity]} · ${entry.spotName}`, 246, y + 13, 15, MUTED, 'left', '500');
    drawLabel(ctx, `+${entry.coins}`, 560, y, 20, '#ffc857', 'right');
  });
  drawLabel(ctx, `Day’s worth so far: ${today.coins + today.orderCoins} coins`, 156, 590, 22, '#ffc857');
  drawLabel(ctx, `Orders paid ${today.orderCoins} · best day ever ${ledger.bestDayCoins} coins`, 156, 624, 16, MUTED, 'left', '500');

  // Codex grid on the right: found species in colour, the rest as silhouettes.
  drawLabel(ctx, 'SKY CODEX — 40 SPECIES', 640, 168, 18, '#7fd8a4');
  SKY_SPECIES.forEach((species, index) => {
    const col = index % 5;
    const row = Math.floor(index / 5);
    const x = 640 + col * 104;
    const y = 196 + row * 56;
    const record = ledger.codex[species.name];
    roundPanel(ctx, x, y, 96, 48, 9, 'rgba(255,255,255,0.05)', record ? RARITY_COLOURS[species.rarity] : 'rgba(255,255,255,0.1)');
    if (record) {
      drawSkyFish(ctx, species, x + 48, y + 19, 66, 0, time + index * 0.7);
      drawLabel(ctx, `${record.bestKg.toFixed(1)}kg ×${record.count}`, x + 48, y + 39, 12, INK, 'center', '600');
    } else {
      drawLabel(ctx, '?', x + 48, y + 24, 24, 'rgba(168,188,207,0.55)', 'center');
    }
  });
}

export function drawSpotMap(ctx, ledger, spotIndex, hourIndex, cursor) {
  dimScene(ctx);
  roundPanel(ctx, 130, 66, 1020, 588, 18, PANEL_FILL, PANEL_EDGE);
  drawLabel(ctx, 'CHART OF THE CLOUD SEA', 176, 112, 34, '#ffc857');
  drawLabel(ctx, `Now: ${FISHING_SPOTS[spotIndex].name} · ${TIMES_OF_DAY[hourIndex].name}`, 1104, 112, 21, INK, 'right');
  drawLabel(ctx, 'Spots and watches change which species rise.  ←→ choose · Enter sail there · M or Esc back', 176, 148, 17, MUTED, 'left', '500');
  FISHING_SPOTS.forEach((spot, index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const x = 176 + col * 326;
    const y = 182 + row * 196;
    const locked = ledger.lifetimeCatches < spot.unlockedAt;
    const selected = index === cursor;
    const gradient = ctx.createLinearGradient(x, y, x, y + 120);
    gradient.addColorStop(0, spot.skyTop);
    gradient.addColorStop(0.6, spot.skyMid);
    gradient.addColorStop(1, spot.water);
    roundPanel(ctx, x, y, 306, 176, 14, 'rgba(255,255,255,0.05)', selected ? '#ffc857' : 'rgba(255,255,255,0.16)');
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x + 8, y + 8, 290, 96, 10); ctx.clip();
    ctx.fillStyle = gradient; ctx.fillRect(x + 8, y + 8, 290, 96);
    ctx.fillStyle = spot.water; ctx.fillRect(x + 8, y + 72, 290, 32);
    ctx.strokeStyle = spot.foam; ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let px = 0; px <= 290; px += 12) {
      const py = y + 74 + Math.sin(px * 0.09 + index * 2) * 3;
      if (px === 0) ctx.moveTo(x + 8 + px, py); else ctx.lineTo(x + 8 + px, py);
    }
    ctx.stroke();
    ctx.restore();
    drawLabel(ctx, `${index + 1}. ${spot.name}`, x + 16, y + 126, 20, locked ? MUTED : INK);
    drawLabel(ctx, locked ? `locked — land ${spot.unlockedAt} fish first` : spot.tag, x + 16, y + 152, 15, MUTED, 'left', '500');
    if (index === spotIndex) drawLabel(ctx, '● HERE', x + 290, y + 152, 14, '#7fd8a4', 'right');
  });
  drawLabel(ctx, 'Watches turn as you fish: dawn and dusk bite hardest, night brings the ghost fish.', 176, 612, 17, MUTED, 'left', '500');
}

export function drawOrdersPanel(ctx, order, progress, done) {
  roundPanel(ctx, 902, 560, 356, 92, 14, 'rgba(10,24,40,0.82)', PANEL_EDGE);
  drawLabel(ctx, 'HARBOURMASTER’S ORDER', 922, 584, 15, '#7fd8a4');
  drawLabel(ctx, order.text, 922, 610, 18, INK);
  drawLabel(ctx, done ? `done — +${order.reward} coins paid` : `progress ${progress} · reward ${order.reward} coins`, 922, 636, 15, done ? '#7fd8a4' : MUTED, 'left', '500');
}

export function drawDaySummary(ctx, ledger, today, time) {
  dimScene(ctx);
  roundPanel(ctx, 290, 92, 700, 536, 20, PANEL_FILL, PANEL_EDGE);
  drawLabel(ctx, `DAY ${today.day} — THE WATCH ENDS`, 640, 152, 36, '#ffc857', 'center');
  drawLabel(ctx, 'The airship turns for harbour over a darkening cloud sea.', 640, 192, 18, MUTED, 'center', '500');
  const rows = [
    ['Fish landed', `${today.catches}`],
    ['Coins of fish', `${today.coins}`],
    ['Orders paid', `${today.orderCoins}`],
    ['Heaviest fish', today.bestKg > 0 ? `${today.bestKg.toFixed(1)} kg` : '—'],
    ['New species in codex', `${today.newSpecies}`],
    ['Purse now', `${ledger.coins} coins`],
  ];
  rows.forEach(([label, value], index) => {
    const y = 252 + index * 48;
    drawLabel(ctx, label, 380, y, 22, INK);
    drawLabel(ctx, value, 900, y, 24, '#ffc857', 'right');
  });
  drawLabel(ctx, `What the day was worth: ${today.coins + today.orderCoins} coins`, 640, 556, 27, '#7fd8a4', 'center');
  drawLabel(ctx, 'Press Enter to fish the next day', 640, 598, 19, MUTED, 'center', '500');
  void time;
}

export function orderProgress(order, today) {
  if (order.kind === 'count') return `${Math.min(today.catches, order.need)}/${order.need} fish`;
  if (order.kind === 'heavy') return `best ${today.bestKg.toFixed(1)}/${order.need} kg`;
  return today.bestRarity >= order.need ? 'landed' : `best rarity ${RARITY_NAMES[today.bestRarity] || 'none'}`;
}

export function orderComplete(order, today) {
  if (order.kind === 'count') return today.catches >= order.need;
  if (order.kind === 'heavy') return today.bestKg >= order.need;
  return today.bestRarity >= order.need;
}
