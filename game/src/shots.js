// Screenshot scenes (?shot=cover|catch|spots|shop): each one builds a real
// game state through the same functions play uses — catches recorded, gear
// bought, a fight begun — then freezes it at its richest frame. Same seed,
// same frame, every render.

import { freshState, recordCatch, rollOrders } from './state.js';
import { speciesById } from './species.js';
import { beginFight } from './fight.js';
import { WATER_Y } from './cast.js';

/** A mid-game ledger: several species logged, orders partly filled. */
function seasonedState() {
  const state = freshState(20261213);
  state.day = 3;
  state.coins = 486;
  state.owned = ['rod-bamboo', 'rod-harbor', 'lure-bread', 'lure-shrimp', 'lure-jig', 'line-cotton', 'line-nylon', 'line-braid'];
  state.equipped = { rod: 'rod-harbor', lure: 'lure-jig', line: 'line-braid' };
  rollOrders(state);
  const history = [
    ['sprat', 0.22], ['mullet', 1.1], ['bream', 1.8], ['perch', 0.9],
    ['parrot', 2.1], ['snapper', 3.4], ['mackerel', 1.7], ['archer', 0.5],
    ['eel', 2.6], ['angelfish', 0.6], ['catfish', 3.9], ['snapper', 2.8],
  ];
  for (const [id, kg] of history) {
    const sp = speciesById(id);
    recordCatch(state, sp, kg, Math.round(kg * sp.coinsPerKg));
  }
  state.coins = 486;
  state.dayCatchCount = 7;
  state.dayValue = 612;
  state.time = 14.35;
  return state;
}

function coverScene() {
  // Dawn at the lighthouse: a swordfish mid-leap on a singing line.
  const state = seasonedState();
  state.spotId = 'lighthouse';
  state.phaseIndex = 0; // dawn
  state.cast = { lureX: 880, lureY: WATER_Y + 60, depth01: 0.4, depthTarget: 0.4, power: 0.8 };
  const swordfish = speciesById('swordfish');
  beginFight(state, swordfish);
  const fight = state.fight;
  fight.kg = 24.6;
  fight.value = 935;
  fight.mood = 'leap';
  fight.leapT = 0.46;
  fight.moodTime = 0.44;
  fight.distance = 0.58;
  fight.tension = 92; // of the braid's 110 limit: deep in the amber, near the snap mark
  fight.stamina = 0.57;
  fight.fishX = 872;
  fight.fishY = WATER_Y - 138;
  state.hint = 'Hold SPACE to reel, release to give line. Watch the mood!';
  for (let i = 0; i < 30; i++) {
    state.particles.push({
      x: 830 + state.rng() * 130, y: WATER_Y - 4 - state.rng() * 60,
      vx: (state.rng() - 0.5) * 60, vy: -40 - state.rng() * 90,
      life: 0.4 + state.rng() * 0.4, size: 2 + state.rng() * 3,
    });
  }
  return state;
}

function catchScene() {
  // Morning on the reef: an ember snapper just landed, card up, log behind it.
  const state = seasonedState();
  state.spotId = 'reef';
  state.phaseIndex = 1; // morning
  const snapper = speciesById('snapper');
  const caught = recordCatch(state, snapper, 4.12, 171);
  caught.isNew = false;
  caught.stars = 3;
  state.mode = 'landed';
  state.coins = 657;
  state.dayCatchCount = 8;
  state.dayValue = 783;
  state.hint = 'SPACE to log it and cast again.';
  return state;
}

function spotsScene() {
  // Dusk, choosing water: four spots, their residents, the turning day.
  const state = seasonedState();
  state.spotId = 'mangrove';
  state.phaseIndex = 3; // dusk
  state.overlay = 'spots';
  state.hint = 'Press 1-4 to move to that water.';
  return state;
}

function shopScene() {
  // Night at the pier, shop open: gear that changes cast, bite and fight.
  const state = seasonedState();
  state.spotId = 'pier';
  state.phaseIndex = 4; // night
  state.overlay = 'shop';
  state.coins = 486;
  state.hint = 'Buy gear with the day\'s coins — B closes the shop.';
  return state;
}

export function buildShotState(name) {
  if (name === 'catch') return catchScene();
  if (name === 'spots') return spotsScene();
  if (name === 'shop') return shopScene();
  return coverScene();
}
