// The score, synthesised with Web Audio and written for this game: a D-minor heist ostinato whose
// layers follow the job. The tempo rides the patrol speed (96 bpm at x1.00, quicker as the floor
// heats up). Bass always; ticks join at SUSPICIOUS; a low, dissonant pad at ALARM; hard stabs at
// FULL RESPONSE and in the last ten seconds. Game over thins it to the pad alone. It plays through
// the sound effects' master gain, so M mutes both.
import { audioOut } from './sfx.js';

// One bar of sixteenths: bass notes as semitones above D2 (null = rest).
const BASS = [0, null, 0, 12, null, 0, 3, null, 0, null, 0, 12, 10, null, 7, 5];
// Stabs on the off-beats, a minor triad pushed up a half step every other bar.
const STABS = [null, null, null, 1, null, null, 1, null, null, null, 1, null, null, 1, null, 1];
const D2 = 73.42;

function hz(semi) {
  return D2 * 2 ** (semi / 12);
}

export function startMusic() {
  const { audio, master } = audioOut();
  if (!audio || !master) return { follow() {} };
  const bus = audio.createGain();
  bus.gain.value = 0.55;
  bus.connect(master);
  const layer = (v) => {
    const g = audio.createGain();
    g.gain.value = v;
    g.connect(bus);
    return g;
  };
  const bassBus = layer(0.0);
  const tickBus = layer(0.0);
  const padBus = layer(0.0);
  const stabBus = layer(0.0);
  // A short burst of noise, reused for the ticks.
  const noise = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.05), audio.sampleRate);
  const data = noise.getChannelData(0);
  let seed = 7;
  for (let i = 0; i < data.length; i += 1) {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed / 2147483647) * 2 - 1;
  }
  // The pad: two detuned saws a minor second apart, through a low-pass, held while it's up.
  const padFilter = audio.createBiquadFilter();
  padFilter.type = 'lowpass';
  padFilter.frequency.value = 420;
  padFilter.connect(padBus);
  for (const f of [hz(0), hz(1) * 1.003, hz(12) * 0.997]) {
    const o = audio.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    const g = audio.createGain();
    g.gain.value = 0.09;
    o.connect(g).connect(padFilter);
    o.start();
  }

  function bass(time, semi, len) {
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(hz(semi), time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(0.22, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + len);
    const f = audio.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 700;
    o.connect(f).connect(g).connect(bassBus);
    o.start(time);
    o.stop(time + len + 0.02);
  }

  function tick(time, accent) {
    const s = audio.createBufferSource();
    s.buffer = noise;
    const f = audio.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 6000;
    const g = audio.createGain();
    g.gain.setValueAtTime(accent ? 0.3 : 0.14, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    s.connect(f).connect(g).connect(tickBus);
    s.start(time);
  }

  function stab(time, lift) {
    for (const semi of [24 + lift, 27 + lift, 31 + lift]) {
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(hz(semi), time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(0.07, time + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
      o.connect(g).connect(stabBus);
      o.start(time);
      o.stop(time + 0.15);
    }
  }

  let step = 0;
  let next = audio.currentTime + 0.05;
  const fade = (g, v) => g.gain.setTargetAtTime(v, audio.currentTime, 0.4);

  return {
    /** Called every frame with the game: sets the layers from the job's state, schedules notes ahead. */
    follow(game) {
      const run = game.run;
      const playing = game.screen === 'play';
      const patrol = playing ? run.patrol : 1;
      const left = run.time !== undefined ? Math.max(0, 60 - run.time) : 60;
      fade(bassBus, game.screen === 'over' ? 0 : playing ? 0.9 : 0.5);
      fade(tickBus, playing && patrol >= 1.25 ? 0.8 : 0);
      fade(padBus, game.screen === 'over' ? 0.35 : playing && patrol >= 1.55 ? 0.7 : 0);
      fade(stabBus, playing && (patrol >= 1.85 || left <= 10) ? 0.9 : 0);
      padFilter.frequency.setTargetAtTime(playing ? 300 + 500 * (patrol - 1) : 300, audio.currentTime, 0.5);
      const bpm = Math.min(156, 96 * patrol);
      const sixteenth = 60 / bpm / 4;
      if (next < audio.currentTime - 0.2) next = audio.currentTime + 0.02;
      while (next < audio.currentTime + 0.12) {
        const i = step % 16;
        const bar = Math.floor(step / 16);
        if (BASS[i] !== null) bass(next, BASS[i], sixteenth * 1.6);
        if (i % 2 === 0) tick(next, i % 4 === 0);
        if (STABS[i] !== null) stab(next, bar % 2);
        next += sixteenth;
        step += 1;
      }
    },
  };
}
