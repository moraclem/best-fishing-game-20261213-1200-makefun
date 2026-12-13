// main.js — SKYHOOK's game loop and state machine. It owns the day (watch
// clock, catch quota, orders), routes keyboard and mouse input to the cast
// and fight modules, draws the HUD at the screen edges, and stages the
// deterministic screenshot scenes behind ?shot=cover|shop|storm|map.

import {
  DAILY_ORDERS, FISHING_SPOTS, GEAR_SHOP, RARITY_COLOURS, RARITY_NAMES,
  SKY_SPECIES, TIMES_OF_DAY, coinsForCatch, equippedBonuses, gearById,
  pickSpeciesForCast, rollWeightKg,
} from './species-catalog.js';
import {
  PHASE_AIM, PHASE_BITING, PHASE_FLYING, PHASE_WAITING, launchCast, newCastState,
  stepBiting, stepFlyingBobber, stepRipples, stepWaiting, sweepCastPower,
} from './cast-and-bite.js';
import { MOOD_LABELS, startFight, stepFight, tensionDanger } from './fight-tension.js';
import {
  VIEW_H, VIEW_W, WATER_Y, drawAirshipDeck, drawAnglerWithRod, drawBobber,
  drawFishShadows, drawLabel, drawLineToPoint, drawRipples, drawSkyAndCloudSea,
  drawSkyFish, drawSplashParticles, roundPanel, spawnSplash, stepParticles,
} from './sky-water-render.js';
import {
  buyOrEquipGear, drawDaySummary, drawLogAndCodex, drawOrdersPanel,
  drawShopScreen, drawSpotMap, orderComplete, orderProgress,
} from './shop-and-log.js';
import { codexProgress, loadLedger, recordCatchInCodex, storeLedger } from './save-state.js';
import {
  playBiteBell, playBobberPlip, playCastWhoosh, playCoinChime, playHookSet,
  playLineSnap, playLineStrain, playNibbleTick, playOrderDone, playReelClick,
  playSplash, wakeAudio,
} from './audio-synth.js';

const DAY_CATCH_QUOTA = 12;
const DAY_SECONDS = 300;
const canvas = document.getElementById('skyhook-canvas');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('skyhook-status');

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const query = new URLSearchParams(window.location.search);
const shotName = query.get('shot');
const random = shotName ? seededRandom(20261213) : Math.random;

const ledger = loadLedger(window.localStorage);
const game = {
  screen: 'play',
  spotIndex: 0,
  hourIndex: 0,
  time: 0,
  cast: newCastState(),
  fight: null,
  landed: null,
  banner: '',
  bannerTimer: 0,
  particles: [],
  keys: new Set(),
  holding: false,
  shopCursor: 0,
  mapCursor: 0,
  reelClickTimer: 0,
  strainTimer: 0,
  today: null,
  order: null,
  orderDone: false,
};

function startDay() {
  game.today = {
    day: ledger.day, catches: 0, coins: 0, orderCoins: 0, bestKg: 0,
    bestRarity: -1, newSpecies: 0, log: [], secondsLeft: DAY_SECONDS,
  };
  game.order = DAILY_ORDERS[(ledger.day - 1) % DAILY_ORDERS.length];
  game.orderDone = false;
  game.cast = newCastState();
  game.fight = null;
  game.landed = null;
  game.screen = 'play';
}

function weatherForSpot(spotIndex) {
  if (spotIndex === 2) return 'storm';
  if (spotIndex === 5) return 'comets';
  return 'clear';
}

function sayBanner(text, seconds = 2.6) {
  game.banner = text;
  game.bannerTimer = seconds;
  statusLine.textContent = text;
}

function bonuses() {
  return equippedBonuses(ledger.equipped);
}

function beginCharge() {
  if (game.screen !== 'play' || game.fight || game.landed) return;
  if (game.cast.phase === PHASE_AIM) {
    game.holding = true;
    game.cast.power = 0;
    game.cast.powerDirection = 1;
  } else if (game.cast.phase === PHASE_BITING) {
    hookTheFish();
  }
}

function releaseCharge() {
  if (!game.holding) return;
  game.holding = false;
  if (game.screen !== 'play' || game.cast.phase !== PHASE_AIM) return;
  const rodTip = drawAnglerWithRod(ctx, game.time, 0.08, false);
  launchCast(game.cast, rodTip, WATER_Y, bonuses().castBonus);
  playCastWhoosh();
}

function hookTheFish() {
  const species = pickSpeciesForCast(game.spotIndex, game.hourIndex, bonuses().lureBonus, random());
  const weightKg = rollWeightKg(species, random());
  game.fight = startFight(species, weightKg, bonuses().tensionBonus);
  game.fight.distance = 0.55 + game.cast.power * 0.4;
  playHookSet();
  playSplash(weightKg > 4);
  spawnSplash(game.particles, game.cast.bobber.x, WATER_Y, 26, '#dff4fb', 1.1);
  sayBanner(`Hooked! Something ${weightKg > 5 ? 'heavy' : 'lively'} is on the line…`, 1.8);
}

function landTheFish() {
  const fight = game.fight;
  const coins = coinsForCatch(fight.species, fight.weightKg);
  const record = recordCatchInCodex(ledger, fight.species.name, fight.weightKg);
  ledger.coins += coins;
  game.today.catches += 1;
  game.today.coins += coins;
  game.today.bestKg = Math.max(game.today.bestKg, fight.weightKg);
  game.today.bestRarity = Math.max(game.today.bestRarity, fight.species.rarity);
  if (record.isNewSpecies) game.today.newSpecies += 1;
  game.today.log.push({
    species: fight.species, weightKg: fight.weightKg, coins,
    spotName: FISHING_SPOTS[game.spotIndex].name,
  });
  game.landed = { species: fight.species, weightKg: fight.weightKg, coins, record, timer: 2.6 };
  game.fight = null;
  game.cast = newCastState();
  playSplash(fight.weightKg > 4);
  playCoinChime();
  spawnSplash(game.particles, 430, WATER_Y - 30, 34, '#ffe2a8', 1.2);
  if (!game.orderDone && orderComplete(game.order, game.today)) {
    game.orderDone = true;
    game.today.orderCoins += game.order.reward;
    ledger.coins += game.order.reward;
    playOrderDone();
    sayBanner(`Order complete! +${game.order.reward} coins`, 3);
  }
  storeLedger(window.localStorage, ledger);
}

function loseTheFish(reason) {
  game.fight = null;
  game.cast = newCastState();
  if (reason === 'snapped') { playLineSnap(); sayBanner('The line snapped! Give line when it surges.', 3); }
  else sayBanner('It shook the hook and slipped into the clouds…', 3);
}

function endDay() {
  const worth = game.today.coins + game.today.orderCoins;
  ledger.bestDayCoins = Math.max(ledger.bestDayCoins, worth);
  storeLedger(window.localStorage, ledger);
  game.screen = 'summary';
}

function nextDay() {
  ledger.day += 1;
  storeLedger(window.localStorage, ledger);
  startDay();
  sayBanner(`Day ${ledger.day} — ${FISHING_SPOTS[game.spotIndex].name}, ${TIMES_OF_DAY[game.hourIndex].name}`, 3);
}

function stepGame(dt) {
  game.time += dt;
  game.particles = stepParticles(game.particles, dt);
  if (game.bannerTimer > 0) game.bannerTimer -= dt;
  if (game.screen !== 'play') return;

  game.today.secondsLeft -= dt;
  const watchLength = DAY_SECONDS / TIMES_OF_DAY.length;
  game.hourIndex = Math.min(3, Math.floor((DAY_SECONDS - game.today.secondsLeft) / watchLength));
  if (game.today.secondsLeft <= 0 || game.today.catches >= DAY_CATCH_QUOTA) {
    if (!game.fight && !game.landed) { endDay(); return; }
  }

  if (game.landed) {
    game.landed.timer -= dt;
    if (game.landed.timer <= 0) game.landed = null;
    return;
  }

  if (game.fight) {
    const input = {
      reeling: game.keys.has(' ') || game.keys.has('w') || game.keys.has('arrowup') || game.mouseDown,
      giving: game.keys.has('s') || game.keys.has('arrowdown'),
      steer: (game.keys.has('a') || game.keys.has('arrowleft') ? -1 : 0)
        + (game.keys.has('d') || game.keys.has('arrowright') ? 1 : 0),
    };
    if (input.reeling) {
      game.reelClickTimer -= dt;
      if (game.reelClickTimer <= 0) { playReelClick(); game.reelClickTimer = 0.14; }
    }
    const danger = tensionDanger(game.fight);
    if (danger > 0.62) {
      game.strainTimer -= dt;
      if (game.strainTimer <= 0) { playLineStrain(danger); game.strainTimer = 0.3; }
    }
    const outcome = stepFight(game.fight, input, dt, random);
    if (outcome === 'landed') landTheFish();
    else if (outcome) loseTheFish(outcome);
    return;
  }

  const cast = game.cast;
  if (cast.phase === PHASE_AIM && game.holding) sweepCastPower(cast, dt);
  if (cast.phase === PHASE_FLYING) {
    if (stepFlyingBobber(cast, dt, WATER_Y) === 'splashed') {
      playBobberPlip();
      spawnSplash(game.particles, cast.bobber.x, WATER_Y, 14, '#dff4fb', 0.7);
    }
  } else if (cast.phase === PHASE_WAITING) {
    const activity = TIMES_OF_DAY[game.hourIndex].activity * (1 + bonuses().lureBonus);
    const event = stepWaiting(cast, dt, WATER_Y, activity, random);
    if (event === 'nibble') playNibbleTick();
    if (event === 'bite') { playBiteBell(); sayBanner('BITE! Press Space / click to hook!', 1); }
  } else if (cast.phase === PHASE_BITING) {
    if (stepBiting(cast, dt, WATER_Y) === 'missed') sayBanner('Too slow — it took the bait and left.', 2.2);
  }
  stepRipples(cast, dt);
}

function fightFishPosition() {
  const fight = game.fight;
  const x = 440 + fight.distance * 640 + Math.sin(game.time * 1.6) * 16;
  let y = WATER_Y + 26;
  let angle = Math.sin(game.time * 3) * 0.14;
  if (fight.leaping > 0) {
    const arc = Math.sin((0.85 - fight.leaping) / 0.85 * Math.PI);
    y = WATER_Y + 10 - arc * 215;
    angle = -0.65 + (0.85 - fight.leaping) / 0.85 * 1.25;
  }
  return { x, y, angle };
}

function drawHud() {
  const spot = FISHING_SPOTS[game.spotIndex];
  roundPanel(ctx, 18, 16, 1244, 58, 14, 'rgba(10,24,40,0.78)', 'rgba(201,151,63,0.7)');
  drawLabel(ctx, 'SKYHOOK', 40, 45, 30, '#ffc857');
  drawLabel(ctx, 'fishing the cloud sea', 40, 66, 13, '#a8bccf', 'left', '500');
  drawLabel(ctx, `${spot.name} · ${TIMES_OF_DAY[game.hourIndex].name}`, 505, 38, 21, '#f2ead8', 'center');
  drawLabel(ctx, `${gearById(ledger.equipped.rod).name} · ${gearById(ledger.equipped.lure).name}`, 505, 63, 14, '#a8bccf', 'center', '500');
  const minutes = Math.max(0, Math.floor(game.today.secondsLeft / 60));
  const seconds = Math.max(0, Math.floor(game.today.secondsLeft % 60));
  drawLabel(ctx, `Catch ${game.today.catches}/${DAY_CATCH_QUOTA}   ·   ${ledger.coins} coins   ·   Day ${ledger.day} ${minutes}:${String(seconds).padStart(2, '0')}`,
    1240, 38, 23, '#7fd8a4', 'right');
  drawLabel(ctx, `Day’s worth ${game.today.coins + game.today.orderCoins} coins`, 1240, 63, 16, '#ffc857', 'right', '600');

  roundPanel(ctx, 18, 652, 372, 52, 12, 'rgba(10,24,40,0.72)', 'rgba(255,255,255,0.14)');
  drawLabel(ctx, 'Hold: cast/reel · Space: hook · S: give line · A/D: steer', 36, 671, 15, '#f2ead8', 'left', '600');
  drawLabel(ctx, 'B shop · L log & codex · M chart of spots', 36, 693, 15, '#a8bccf', 'left', '500');
  drawOrdersPanel(ctx, game.order, orderProgress(game.order, game.today), game.orderDone);

  if (game.bannerTimer > 0 && game.banner) {
    ctx.font = '700 27px "Segoe UI", "Noto Sans", sans-serif';
    const width = ctx.measureText(game.banner).width + 52;
    roundPanel(ctx, (VIEW_W - width) / 2, 92, width, 52, 14, 'rgba(10,24,40,0.85)', '#ffc857');
    drawLabel(ctx, game.banner, VIEW_W / 2, 118, 27, '#ffe9b8', 'center');
  }
}

function drawTensionMeter() {
  const fight = game.fight;
  const danger = tensionDanger(fight);
  roundPanel(ctx, 400, 578, 500, 96, 14, 'rgba(10,24,40,0.85)', 'rgba(201,151,63,0.8)');
  drawLabel(ctx, `LINE TENSION — ${MOOD_LABELS[fight.mood]}`, 650, 602, 21,
    fight.mood === 'surging' ? '#ff9a7a' : '#7fd8a4', 'center');
  roundPanel(ctx, 430, 622, 440, 20, 9, 'rgba(255,255,255,0.14)');
  const fill = danger > 0.8 ? '#e83c2e' : danger > 0.55 ? '#f5a83c' : '#3cb371';
  if (danger > 0.01) roundPanel(ctx, 430, 622, 440 * danger, 20, 9, fill);
  drawLabel(ctx, 'safe', 430, 660, 13, '#a8bccf', 'left', '500');
  drawLabel(ctx, 'SNAP!', 870, 660, 13, '#ff9a7a', 'right', '700');
  drawLabel(ctx, `fish stamina ${Math.round(fight.stamina * 100)}%`, 650, 660, 14, '#a8bccf', 'center', '500');
}

function drawLandedCard() {
  const landed = game.landed;
  const species = landed.species;
  const rise = Math.min(1, (2.6 - landed.timer) / 0.45);
  const y = 470 - rise * 150;
  drawSkyFish(ctx, species, 640, y, 300 + Math.min(140, landed.weightKg * 9), -0.12, game.time);
  roundPanel(ctx, 390, 128, 500, 118, 16, 'rgba(10,24,40,0.9)', RARITY_COLOURS[species.rarity]);
  drawLabel(ctx, `CAUGHT! ${species.name}`, 640, 162, 32, '#f2ead8', 'center');
  drawLabel(ctx, `${landed.weightKg.toFixed(1)} kg · ${RARITY_NAMES[species.rarity]} · +${landed.coins} coins`,
    640, 200, 22, RARITY_COLOURS[species.rarity], 'center');
  const note = landed.record.isNewSpecies ? 'New species in your codex!'
    : landed.record.isRecord ? 'A new personal record!' : `Catch ${game.today.catches} of ${DAY_CATCH_QUOTA} counted in the log`;
  drawLabel(ctx, note, 640, 228, 17, '#a8bccf', 'center', '500');
}

function drawScene() {
  const spot = FISHING_SPOTS[game.spotIndex];
  drawSkyAndCloudSea(ctx, spot, game.hourIndex, game.time, weatherForSpot(game.spotIndex));
  drawAirshipDeck(ctx, game.time);

  const cast = game.cast;
  drawFishShadows(ctx, cast.shadows, game.time);
  drawRipples(ctx, cast.ripples, spot.foam);

  let rodBend = 0.08;
  if (game.fight) rodBend = 0.3 + tensionDanger(game.fight) * 0.7;
  if (game.holding) rodBend = 0.1 + cast.power * 0.35;
  const reeling = game.fight && (game.keys.has(' ') || game.mouseDown);
  const rodTip = drawAnglerWithRod(ctx, game.time, rodBend, reeling);

  if (game.fight) {
    const pos = fightFishPosition();
    const length = 150 + Math.min(210, game.fight.weightKg * 13);
    if (game.fight.leaping > 0) {
      drawSkyFish(ctx, game.fight.species, pos.x, pos.y, length, pos.angle, game.time, game.fight.runDirection);
      spawnSplash(game.particles, pos.x, WATER_Y, 1, '#dff4fb', 0.8);
    } else {
      ctx.save();
      ctx.globalAlpha = 0.55;
      drawSkyFish(ctx, game.fight.species, pos.x, pos.y + 18, length * 0.92, pos.angle, game.time, game.fight.runDirection);
      ctx.restore();
      drawSkyFish(ctx, game.fight.species, pos.x, pos.y - 34, length * 0.8, pos.angle - 0.3, game.time, game.fight.runDirection);
    }
    drawLineToPoint(ctx, rodTip, { x: pos.x + game.fight.runDirection * length * 0.42, y: pos.y - (game.fight.leaping > 0 ? 0 : 40) },
      tensionDanger(game.fight), game.time);
    drawBobber(ctx, cast.bobber.x || pos.x - 60, WATER_Y, 0.25, game.time);
    drawLabel(ctx, `${game.fight.species.name} · ~${game.fight.weightKg.toFixed(1)} kg`,
      pos.x, Math.max(120, pos.y - length * 0.42), 22, '#ffffff', 'center');
  } else if (cast.phase === PHASE_FLYING || cast.phase === PHASE_WAITING || cast.phase === PHASE_BITING) {
    const topY = drawBobber(ctx, cast.bobber.x, cast.bobber.y, cast.bobber.dip, game.time);
    drawLineToPoint(ctx, rodTip, { x: cast.bobber.x, y: topY }, cast.phase === PHASE_BITING ? 0.75 : 0.15, game.time);
    if (cast.phase === PHASE_BITING) {
      drawLabel(ctx, '!', cast.bobber.x, cast.bobber.y - 86 + Math.sin(game.time * 16) * 5, 64, '#ffc857', 'center', '900');
      drawLabel(ctx, 'HOOK IT!', cast.bobber.x, cast.bobber.y - 122, 24, '#ffffff', 'center');
    }
  } else if (cast.phase === PHASE_AIM && !game.landed) {
    const targetX = rodTip.x + 140 + (game.holding ? cast.power : 0.45) * (430 + bonuses().castBonus);
    ctx.strokeStyle = 'rgba(255,233,184,0.65)';
    ctx.setLineDash([7, 9]);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(rodTip.x, rodTip.y);
    ctx.quadraticCurveTo((rodTip.x + targetX) / 2, rodTip.y - 190, targetX, WATER_Y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.ellipse(targetX, WATER_Y + 5, 30, 8, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffc857';
    ctx.stroke();
    if (game.holding) {
      roundPanel(ctx, 470, 560, 340, 44, 12, 'rgba(10,24,40,0.85)', '#ffc857');
      drawLabel(ctx, 'CAST POWER', 640, 576, 15, '#a8bccf', 'center', '600');
      roundPanel(ctx, 492, 588, 296, 10, 5, 'rgba(255,255,255,0.16)');
      roundPanel(ctx, 492, 588, 296 * cast.power, 10, 5, cast.power > 0.85 ? '#f5a83c' : '#3cb371');
    } else {
      drawLabel(ctx, 'Hold Space or mouse to charge the cast, release to throw',
        800, 150, 23, 'rgba(255,255,255,0.92)', 'center');
    }
  }

  drawSplashParticles(ctx, game.particles);
  ctx.fillStyle = TIMES_OF_DAY[game.hourIndex].tint;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawHud();
  if (game.fight) drawTensionMeter();
  if (game.landed) drawLandedCard();

  if (game.screen === 'shop') drawShopScreen(ctx, ledger, game.shopCursor, game.time);
  if (game.screen === 'log') drawLogAndCodex(ctx, ledger, game.today, game.time);
  if (game.screen === 'map') drawSpotMap(ctx, ledger, game.spotIndex, game.hourIndex, game.mapCursor);
  if (game.screen === 'summary') drawDaySummary(ctx, ledger, game.today, game.time);
}

// Screenshot scenes: real game state, staged deterministically, then drawn
// by the same renderer a player sees. Nothing is composited or retouched.
function stageShot(name) {
  game.time = 12.4;
  ledger.coins = 486;
  ledger.day = 3;
  ledger.lifetimeCatches = 27;
  ledger.ownedGear = ['rod-bamboo', 'rod-ash', 'line-hemp', 'line-silk', 'lure-crumb', 'lure-ember'];
  ledger.equipped = { rod: 'rod-ash', line: 'line-silk', lure: 'lure-ember' };
  const codexSeed = [6, 7, 12, 14, 0, 2, 4, 5, 10, 15, 20, 24, 8, 33, 35];
  for (const index of codexSeed) {
    const species = SKY_SPECIES[index];
    ledger.codex[species.name] = { count: 1 + (index % 4), bestKg: species.minKg + (species.maxKg - species.minKg) * 0.62 };
  }
  startDay();
  game.today.catches = 7;
  game.today.coins = 342;
  game.today.orderCoins = 60;
  game.today.bestKg = 6.8;
  game.today.bestRarity = 2;
  game.orderDone = true;
  const logSeed = [6, 12, 2, 14, 7, 4, 10];
  game.today.log = logSeed.map((index, i) => ({
    species: SKY_SPECIES[index],
    weightKg: SKY_SPECIES[index].minKg + (SKY_SPECIES[index].maxKg - SKY_SPECIES[index].minKg) * (0.45 + i * 0.07),
    coins: 24 + i * 17,
    spotName: FISHING_SPOTS[i % 3].name,
  }));

  if (name === 'shop') {
    game.spotIndex = 0; game.hourIndex = 0; game.screen = 'log';
    sayBanner('', 0);
  } else if (name === 'storm') {
    game.spotIndex = 2; game.hourIndex = 2;
    const eel = SKY_SPECIES.find((s) => s.name === 'Storm Eel');
    game.fight = startFight(eel, 4.6, bonuses().tensionBonus);
    game.fight.mood = 'surging';
    game.fight.tension = 0.78;
    game.fight.distance = 0.62;
    game.fight.stamina = 0.58;
    game.fight.leaping = 0.42;
    game.cast.shadows = [{ x: 760, y: WATER_Y + 60, size: 1.2, phase: 1.2, boldness: 1 }];
    sayBanner('SURGING — give line!', 99);
  } else if (name === 'map') {
    game.spotIndex = 0; game.hourIndex = 0; game.screen = 'map'; game.mapCursor = 5;
    sayBanner('', 0);
  } else {
    // Cover: golden-hour cloud-lake, a glider koi leaping on a taut line.
    game.spotIndex = 0; game.hourIndex = 0;
    const koi = SKY_SPECIES.find((s) => s.name === 'Glider Koi');
    game.fight = startFight(koi, 2.4, bonuses().tensionBonus);
    game.fight.mood = 'pulling';
    game.fight.tension = 0.58;
    game.fight.distance = 0.58;
    game.fight.stamina = 0.64;
    game.fight.leaping = 0.45;
    game.cast.bobber = { x: 812, y: WATER_Y, vx: 0, vy: 0, dip: 0.4 };
    game.cast.shadows = [
      { x: 700, y: WATER_Y + 58, size: 1.05, phase: 0.6, boldness: 1 },
      { x: 980, y: WATER_Y + 84, size: 0.8, phase: 2.4, boldness: 0.8 },
    ];
    for (let i = 0; i < 5; i += 1) {
      game.cast.ripples.push({ x: 812, y: WATER_Y, radius: 18 + i * 26, strength: 1, age: i * 0.22 });
    }
    spawnSplash(game.particles, 812, WATER_Y, 30, '#dff4fb', 1.15);
    sayBanner('Glider Koi on the line!', 99);
  }
  game.today.secondsLeft = DAY_SECONDS - game.hourIndex * (DAY_SECONDS / 4) - 42;
}

function handleKeyDown(event) {
  const key = event.key.toLowerCase();
  wakeAudio();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  if (event.repeat) { game.keys.add(key); return; }
  game.keys.add(key);

  if (game.screen === 'summary') {
    if (key === 'enter' || key === ' ') nextDay();
    return;
  }
  if (game.screen === 'shop') {
    if (key === 'arrowdown' || key === 's') game.shopCursor = (game.shopCursor + 1) % GEAR_SHOP.length;
    if (key === 'arrowup' || key === 'w') game.shopCursor = (game.shopCursor + GEAR_SHOP.length - 1) % GEAR_SHOP.length;
    if (key === 'enter' || key === ' ') {
      const result = buyOrEquipGear(ledger, GEAR_SHOP[game.shopCursor]);
      if (result === 'cannot-afford') sayBanner('Not enough coins for that yet.', 2);
      else { playCoinChime(); storeLedger(window.localStorage, ledger); }
    }
    if (key === 'b' || key === 'escape') game.screen = 'play';
    return;
  }
  if (game.screen === 'log') {
    if (key === 'l' || key === 'escape') game.screen = 'play';
    return;
  }
  if (game.screen === 'map') {
    if (key === 'arrowright' || key === 'd') game.mapCursor = (game.mapCursor + 1) % FISHING_SPOTS.length;
    if (key === 'arrowleft' || key === 'a') game.mapCursor = (game.mapCursor + FISHING_SPOTS.length - 1) % FISHING_SPOTS.length;
    if (key === 'enter' || key === ' ') {
      const spot = FISHING_SPOTS[game.mapCursor];
      if (ledger.lifetimeCatches >= spot.unlockedAt) {
        game.spotIndex = game.mapCursor;
        game.cast = newCastState();
        game.fight = null;
        game.screen = 'play';
        sayBanner(`Moored at ${spot.name}`, 2.6);
      } else {
        sayBanner(`Land ${spot.unlockedAt} fish to unlock ${spot.name}.`, 2.6);
      }
    }
    if (key === 'm' || key === 'escape') game.screen = 'play';
    return;
  }
  if (key === 'b') { game.screen = 'shop'; return; }
  if (key === 'l') { game.screen = 'log'; return; }
  if (key === 'm') { game.screen = 'map'; game.mapCursor = game.spotIndex; return; }
  if (key === ' ') beginCharge();
}

function handleKeyUp(event) {
  const key = event.key.toLowerCase();
  game.keys.delete(key);
  if (key === ' ') releaseCharge();
}

canvas.addEventListener('mousedown', () => { wakeAudio(); game.mouseDown = true; beginCharge(); });
window.addEventListener('mouseup', () => { game.mouseDown = false; releaseCharge(); });
window.addEventListener('keydown', handleKeyDown);
window.addEventListener('keyup', handleKeyUp);

function fitCanvasToWindow() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - VIEW_W * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - VIEW_H * scale) / 2)}px`;
  canvas.style.position = 'fixed';
}
window.addEventListener('resize', fitCanvasToWindow);
fitCanvasToWindow();

startDay();
if (shotName) stageShot(shotName);
else sayBanner('SKYHOOK — hold Space to cast into the cloud sea', 3.4);

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!shotName) stepGame(dt);
  else { game.time += dt * 0.12; game.particles = stepParticles(game.particles, dt * 0.4); }
  drawScene();
  window.requestAnimationFrame(frame);
}
window.requestAnimationFrame(frame);

export const SKYHOOK_INFO = {
  species: SKY_SPECIES.length,
  spots: FISHING_SPOTS.length,
  gear: GEAR_SHOP.length,
  codex: codexProgress(ledger, SKY_SPECIES.length),
};
