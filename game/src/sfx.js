// Sound effects synthesised with Web Audio (no files); audio starts on the first key.
let audio = null;
let master = null;
let muted = false;

export function startSfx() {
  if (audio) return audio;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audio = new AC();
  master = audio.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(audio.destination);
  return audio;
}

export function audioOut() {
  return { audio, master };
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, start, dur, type = 'triangle', vol = 0.3, slide = 0) {
  if (!audio) return;
  const t = audio.currentTime + start;
  const o = audio.createOscillator();
  const g = audio.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(start, dur, vol, from, to) {
  if (!audio) return;
  const t = audio.currentTime + start;
  const len = Math.floor(audio.sampleRate * dur);
  const buf = audio.createBuffer(1, len, audio.sampleRate);
  const data = buf.getChannelData(0);
  let seed = 1234567;
  for (let i = 0; i < len; i += 1) {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed / 2147483647) * 2 - 1;
  }
  const src = audio.createBufferSource();
  src.buffer = buf;
  const f = audio.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = audio.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(t);
}

export const sfx = {
  snatch() { tone(880, 0, 0.09, 'square', 0.12); tone(1320, 0.05, 0.12, 'square', 0.1); },
  risky() { tone(988, 0, 0.08, 'square', 0.14); tone(1480, 0.06, 0.08, 'square', 0.12); tone(1976, 0.12, 0.16, 'square', 0.1); },
  bank() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.07, 0.28, 'triangle', 0.22)); },
  closeCall() { noise(0, 0.35, 0.3, 400, 2400); tone(330, 0, 0.3, 'sine', 0.15, 220); },
  vault() { tone(80, 0, 0.6, 'sawtooth', 0.3, -30); noise(0, 0.4, 0.4, 600, 150); [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3 + i * 0.06, 0.4, 'triangle', 0.18)); },
  jam() { noise(0, 0.25, 0.4, 3000, 400); tone(140, 0, 0.3, 'square', 0.15, -60); },
  kick() { noise(0, 0.06, 0.3, 300, 120); tone(90, 0, 0.08, 'sine', 0.3); },
  spotted() { tone(1200, 0, 0.12, 'sawtooth', 0.08, -300); },
  stage() { tone(196, 0, 0.5, 'sawtooth', 0.12, 40); tone(147, 0.02, 0.5, 'sawtooth', 0.1, 30); },
  caught() { tone(220, 0, 0.6, 'sawtooth', 0.3, -150); tone(233, 0, 0.6, 'sawtooth', 0.25, -160); noise(0, 0.5, 0.3, 900, 200); },
  timeUp() { [784, 659, 523].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle', 0.2)); },
  tick() { tone(1600, 0, 0.04, 'square', 0.06); },
  dash() { noise(0, 0.18, 0.45, 2600, 500); tone(160, 0, 0.12, 'sine', 0.3, -90); },
  thud() { noise(0, 0.12, 0.4, 500, 120); tone(70, 0, 0.14, 'sine', 0.35, -20); },
  glass() { noise(0, 0.3, 0.35, 6000, 2500); [2637, 3136, 2349].forEach((f, i) => tone(f, i * 0.04, 0.12, 'square', 0.05)); },
  pocket() { tone(392, 0, 0.12, 'square', 0.1, -80); tone(262, 0.1, 0.2, 'square', 0.1, -60); },
};
