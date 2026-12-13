// audio-synth.js — every sound in SKYHOOK is synthesised with WebAudio:
// cast whoosh, bobber plip, bite bell, reel clicks, line strain, splash and
// the coin chime when a catch is counted. No audio files, no network.

let audioContext = null;
let masterGain = null;

export function wakeAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume();
    return;
  }
  const Factory = window.AudioContext || window.webkitAudioContext;
  if (!Factory) return;
  audioContext = new Factory();
  masterGain = audioContext.createGain();
  masterGain.gain.value = 0.5;
  masterGain.connect(audioContext.destination);
}

function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  if (!audioContext) return;
  const start = audioContext.currentTime + delay;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(masterGain);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

function noiseBurst(seconds, filterFreq, volume, delay = 0) {
  if (!audioContext) return;
  const start = audioContext.currentTime + delay;
  const frames = Math.max(1, Math.floor(audioContext.sampleRate * seconds));
  const buffer = audioContext.createBuffer(1, frames, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  const filter = audioContext.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = audioContext.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(masterGain);
  source.start(start);
}

export function playCastWhoosh() { noiseBurst(0.35, 900, 0.25); }
export function playBobberPlip() { tone(520, 180, 0.16, 'sine', 0.3); noiseBurst(0.12, 1400, 0.12); }
export function playNibbleTick() { tone(880, 660, 0.07, 'triangle', 0.12); }
export function playBiteBell() { tone(1560, 1560, 0.28, 'sine', 0.32); tone(2090, 2090, 0.22, 'sine', 0.18, 0.05); }
export function playHookSet() { noiseBurst(0.1, 2200, 0.3); tone(300, 520, 0.12, 'triangle', 0.2); }
export function playReelClick() { noiseBurst(0.03, 3200, 0.08); }
export function playLineStrain(tension) { tone(180 + tension * 420, 160 + tension * 380, 0.14, 'sawtooth', 0.05 + tension * 0.06); }
export function playSplash(big) { noiseBurst(big ? 0.55 : 0.3, big ? 700 : 1100, big ? 0.5 : 0.28); tone(240, 90, 0.3, 'sine', 0.2); }
export function playCoinChime() { tone(1320, 1320, 0.12, 'sine', 0.22); tone(1760, 1760, 0.2, 'sine', 0.22, 0.09); }
export function playLineSnap() { noiseBurst(0.08, 4000, 0.4); tone(900, 120, 0.35, 'square', 0.12); }
export function playOrderDone() { [880, 1108, 1318].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.2, i * 0.1)); }
