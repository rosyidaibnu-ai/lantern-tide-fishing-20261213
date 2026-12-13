// audio-synth.js — every sound Lantern Tide makes, synthesized live:
// cast whoosh, bobber plip, the true-bite chime, reel clicks, catch splash.
// No audio files; the lake is quiet until the player first touches a key.

let ctx = null;
let master = null;

export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, filterFreq, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = filterFreq; filter.Q.value = 0.8;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

export const sfx = {
  castCharge: () => tone(220, 0.5, 'triangle', 0.05, 440),
  castThrow: () => noiseBurst(0.35, 0.16, 1400),
  plip: () => { tone(620, 0.14, 'sine', 0.16, 240); noiseBurst(0.12, 0.08, 900); },
  nibble: () => tone(480, 0.07, 'sine', 0.07, 380),
  trueBite: () => { tone(880, 0.16, 'triangle', 0.22); tone(1318, 0.22, 'triangle', 0.2, null, 0.09); },
  strikeMiss: () => noiseBurst(0.2, 0.12, 700),
  reelClick: () => tone(1500 + Math.random() * 500, 0.03, 'square', 0.025),
  lineStrain: () => tone(140, 0.18, 'sawtooth', 0.05, 190),
  splash: () => { noiseBurst(0.45, 0.24, 650); tone(320, 0.3, 'sine', 0.1, 140); },
  caught: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.18, null, i * 0.11)),
  coin: () => { tone(1568, 0.1, 'square', 0.07); tone(2093, 0.18, 'square', 0.07, null, 0.07); },
  snapped: () => { tone(900, 0.25, 'sawtooth', 0.14, 120); noiseBurst(0.15, 0.12, 2400); },
  buy: () => { sfx.coin(); tone(784, 0.2, 'triangle', 0.14, null, 0.14); },
  denied: () => tone(196, 0.2, 'triangle', 0.12, 147),
};
