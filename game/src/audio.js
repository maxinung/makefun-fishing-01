// Ember Cove — tiny synthesized sounds. No audio files, no network:
// every splash and chime is an oscillator or a puff of filtered noise.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, filterFreq, gain = 0.14, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterFreq, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(80, filterFreq * 0.3), t0 + dur);
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast()   { noiseBurst(0.28, 2400, 0.05); tone(620, 0.22, 'sine', 0.03, 240); },
  plop()   { tone(340, 0.16, 'sine', 0.12, 90); noiseBurst(0.14, 900, 0.1); },
  nibble() { tone(880, 0.07, 'triangle', 0.05); },
  bite()   { tone(1180, 0.12, 'square', 0.07); tone(1560, 0.16, 'square', 0.07, null, 0.09); noiseBurst(0.2, 1400, 0.14); },
  strike() { noiseBurst(0.18, 3000, 0.09); tone(520, 0.14, 'triangle', 0.08, 900); },
  splash() { noiseBurst(0.32, 1100, 0.16); },
  run()    { tone(196, 0.3, 'sawtooth', 0.045, 150); },
  snap()   { tone(1400, 0.1, 'square', 0.1, 300); noiseBurst(0.12, 4000, 0.12); },
  escape() { tone(440, 0.3, 'sine', 0.08, 180); },
  caught(rarity) {
    const base = rarity === 'Legendary' ? 660 : rarity === 'Rare' ? 587 : 523;
    tone(base, 0.16, 'triangle', 0.12);
    tone(base * 1.25, 0.16, 'triangle', 0.12, null, 0.12);
    tone(base * 1.5, 0.3, 'triangle', 0.13, null, 0.24);
    if (rarity === 'Legendary') tone(base * 2, 0.45, 'triangle', 0.12, null, 0.4);
    noiseBurst(0.25, 900, 0.08);
  },
  coin()   { tone(1320, 0.09, 'square', 0.05); tone(1760, 0.18, 'square', 0.05, null, 0.07); },
  buy()    { tone(784, 0.12, 'triangle', 0.1); tone(1046, 0.2, 'triangle', 0.1, null, 0.1); },
  denied() { tone(220, 0.18, 'square', 0.06, 185); },
  dayEnd() { tone(392, 0.3, 'triangle', 0.1); tone(523, 0.3, 'triangle', 0.1, null, 0.22); tone(659, 0.5, 'triangle', 0.1, null, 0.44); },
};
