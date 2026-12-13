// Synthesized WebAudio only — no files, no network.
let ctx = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
function ac() {
  if (typeof window === 'undefined') return null;
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0, delay = 0) {
  const a = ac(); if (!a || muted) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, gain = 0.1, delay = 0) {
  const a = ac(); if (!a || muted) return;
  const t = a.currentTime + delay;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource(); src.buffer = buf;
  const g = a.createGain(); g.gain.value = gain;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
  src.connect(f).connect(g).connect(a.destination); src.start(t);
}
export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.06); },
  move() { noise(0.12, 0.05); tone(220, 0.1, 'sine', 0.04, 60); },
  strike() { noise(0.16, 0.16); tone(160, 0.18, 'square', 0.07, -90); },
  shoot() { tone(1200, 0.14, 'sawtooth', 0.04, -800); },
  magic() { tone(520, 0.3, 'sine', 0.1, 700); tone(780, 0.3, 'sine', 0.06, 500, 0.06); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.07, 0, i * 0.09)); },
  fall() { tone(300, 0.5, 'triangle', 0.12, -220); noise(0.3, 0.08); },
  horn() { tone(392, 0.35, 'sawtooth', 0.05); tone(523, 0.45, 'sawtooth', 0.05, 0, 0.12); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, 0, i * 0.14)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, 0, i * 0.2)); },
};
