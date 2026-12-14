// audio-synth.js — every sound is synthesized; no files, no network.
// The context stays asleep until the player's first input (browser rule and
// good manners), then bite dings, reel clicks and splashes are tiny recipes.

let ctx = null;
let master = null;

export function wakeAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return true;
}

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  env.gain.setValueAtTime(gain || 0.2, t0);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain, lowpassHz) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpassHz || 900;
  const env = ctx.createGain();
  env.gain.setValueAtTime(gain || 0.25, t0);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

// The bobber dips: a bright two-note alert the ear catches before the eye.
export function biteDing() {
  tone(1180, 0.12, 'triangle', 0.28);
  setTimeout(() => tone(1560, 0.16, 'triangle', 0.26), 90);
}

export function hookThump() { tone(150, 0.18, 'sine', 0.4, 70); }
export function reelClick() { noiseBurst(0.03, 0.08, 3200); }
export function dragScream() { tone(2100, 0.22, 'sawtooth', 0.05, 2600); }
export function lineSnap() { noiseBurst(0.16, 0.35, 4200); tone(900, 0.2, 'square', 0.1, 220); }
export function splashLanding(big) {
  noiseBurst(big ? 0.55 : 0.35, big ? 0.5 : 0.34, 750);
  tone(big ? 110 : 150, 0.3, 'sine', 0.32, 55);
}
export function coinClink() {
  tone(1980, 0.09, 'triangle', 0.18);
  setTimeout(() => tone(2640, 0.14, 'triangle', 0.16), 70);
}
export function jigTick() { tone(720, 0.05, 'triangle', 0.1, 540); }
export function uiTap() { tone(520, 0.06, 'triangle', 0.12, 660); }
// A soft gust across the ice, called rarely so the lake feels alive.
export function windGust() {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime;
  const dur = 2.4;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.7;
  filter.frequency.setValueAtTime(320, t0);
  filter.frequency.linearRampToValueAtTime(640, t0 + dur * 0.5);
  filter.frequency.linearRampToValueAtTime(280, t0 + dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(0.05, t0 + dur * 0.45);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

export function dayHorn() {
  tone(392, 0.35, 'triangle', 0.22);
  setTimeout(() => tone(523, 0.45, 'triangle', 0.22), 180);
}
