// Harbor sound from bare oscillators: cast whoosh, splash, bite plink, reel
// clicks under strain, the landing thump, coin chime, and a soft dawn pad.
// No assets, created lazily on the first user gesture.

let ctx = null;
let master = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function ensureAudio() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain, filterFreq) {
  const ac = ensureAudio();
  if (!ac) return;
  const frames = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start();
}

export const sfx = {
  cast: () => noiseBurst(0.28, 0.12, 1800),
  splash: () => { noiseBurst(0.32, 0.22, 900); tone(320, 0.18, 'sine', 0.08, 140); },
  nibble: () => tone(880, 0.07, 'sine', 0.06),
  bite: () => { tone(1320, 0.12, 'square', 0.1); tone(1760, 0.16, 'square', 0.1, null, 0.09); },
  hook: () => { tone(220, 0.14, 'triangle', 0.22, 440); noiseBurst(0.15, 0.14, 1200); },
  reelClick: (strain) => tone(1400 + strain * 900, 0.03, 'square', 0.035),
  leap: () => noiseBurst(0.4, 0.2, 700),
  snap: () => { tone(2400, 0.1, 'sawtooth', 0.16, 300); noiseBurst(0.2, 0.18, 2400); },
  landed: () => { tone(130, 0.28, 'sine', 0.3, 60); noiseBurst(0.35, 0.2, 600); },
  coins: () => { tone(1568, 0.1, 'triangle', 0.14); tone(2093, 0.16, 'triangle', 0.14, null, 0.08); },
  buy: () => { tone(1046, 0.1, 'triangle', 0.14); tone(1568, 0.18, 'triangle', 0.14, null, 0.09); },
  orderDone: () => {
    tone(784, 0.12, 'triangle', 0.16);
    tone(988, 0.12, 'triangle', 0.16, null, 0.1);
    tone(1319, 0.22, 'triangle', 0.16, null, 0.2);
  },
  denied: () => tone(196, 0.18, 'square', 0.08, 147),
  dawnPad: () => {
    tone(261.6, 2.4, 'sine', 0.05);
    tone(392, 2.4, 'sine', 0.04, null, 0.2);
    tone(523.3, 2.2, 'sine', 0.03, null, 0.45);
  },
};
