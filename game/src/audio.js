// Synthesised WebAudio: no audio files, everything is oscillators + noise.
let ctx = null, master = null;
export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination);
  } catch (e) { ctx = null; }
}
function tone(freq, dur, type = 'sine', vol = 0.5, slide = 0, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.4, freq = 900, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}
export const sfx = {
  cast()   { noise(0.35, 0.25, 1600); tone(700, 0.3, 'sine', 0.12, 500); },
  splash() { noise(0.4, 0.5, 700); noise(0.25, 0.3, 1400, 0.05); },
  jig()    { tone(980, 0.09, 'triangle', 0.25, 220); },
  bite()   { tone(1320, 0.12, 'square', 0.18); tone(1760, 0.16, 'square', 0.18, 0, 0.1); },
  hook()   { tone(220, 0.25, 'sawtooth', 0.3, 660); noise(0.3, 0.4, 900); },
  reel()   { tone(1800 + Math.random() * 600, 0.05, 'square', 0.05); },
  surge()  { tone(140, 0.5, 'sawtooth', 0.3, -70); noise(0.45, 0.35, 500); },
  qte()    { tone(1046, 0.12, 'triangle', 0.35); tone(1568, 0.18, 'triangle', 0.35, 0, 0.07); },
  snap()   { tone(2400, 0.2, 'square', 0.3, -2100); noise(0.3, 0.4, 2400); },
  escape() { tone(520, 0.5, 'sine', 0.3, -320); },
  caught() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.35, 0, i * 0.11)); noise(0.5, 0.3, 800, 0.1); },
  coin()   { tone(1568, 0.1, 'square', 0.15); tone(2093, 0.22, 'square', 0.15, 0, 0.08); },
  buy()    { tone(784, 0.14, 'triangle', 0.3); tone(1175, 0.24, 'triangle', 0.3, 0, 0.09); },
  deny()   { tone(196, 0.25, 'square', 0.2); },
  day()    { [392, 523, 659].forEach((f, i) => tone(f, 0.4, 'sine', 0.3, 0, i * 0.16)); },
};
