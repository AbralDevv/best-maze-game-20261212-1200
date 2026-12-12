// audio.js — procedural WebAudio bleeps. No files, no network: a step is a
// soft tick, the seal chimes, the gate grinds, the kite sings upward, the
// poppy toll stings, and the Sun Gate lands a small major arpeggio.

let context = null;
let muted = false;

export function unlockAudio() {
  if (context || typeof window === 'undefined' || !window.AudioContext) return;
  try { context = new window.AudioContext(); } catch { context = null; }
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, seconds, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (!context || muted) return;
  const t0 = context.currentTime + delay;
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(amp).connect(context.destination);
  osc.start(t0); osc.stop(t0 + seconds + 0.02);
}

export const sfx = {
  step() { tone(180 + Math.random() * 40, 0.05, 'triangle', 0.025); },
  splash() { tone(320, 0.12, 'sine', 0.05, 140); },
  chalk() { tone(880, 0.07, 'square', 0.03, 660); },
  seal() { tone(659, 0.16, 'sine', 0.09); tone(988, 0.22, 'sine', 0.09, null, 0.09); },
  gate() { tone(98, 0.5, 'sawtooth', 0.06, 65); tone(523, 0.3, 'sine', 0.07, null, 0.35); },
  kite() { tone(523, 0.45, 'sine', 0.07, 1318); },
  tideglass() { tone(1175, 0.14, 'sine', 0.08); tone(1568, 0.2, 'sine', 0.07, null, 0.07); },
  poppy() { tone(392, 0.18, 'square', 0.06, 196); },
  warden() { tone(220, 0.3, 'sawtooth', 0.09, 110); tone(233, 0.3, 'sawtooth', 0.07, 117, 0.05); },
  denied() { tone(160, 0.12, 'square', 0.05, 120); },
  levelClear() { [523, 659, 784].forEach((f, i) => tone(f, 0.25, 'triangle', 0.09, null, i * 0.11)); },
  victory() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.14)); },
};
