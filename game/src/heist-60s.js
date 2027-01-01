// Last Quarter: a 60-second stealth heist on one bank floor, all in view. The player is HALF, in
// the half-black mask; the hazards are the guards' torch cones and a camera; every bag pays more
// and slows you down; the score is what is IN THE VAN; the patrol speed (PATROL xN.NN) climbs all
// minute through four stages, and in the last quarter a sergeant sweeps the van. Keep the vault
// drill running and the vault opens for gold. Title -> the job -> game over -> Space, again.
// The rules advance in fixed 1/60 s steps from a seed; the screen is drawn from the run each frame.
//
// ?seed=N fixes the run. ?shot=title|play|end (with &seed=N) stages that screenshot and sets
// window.__shotReady once it is painted.
import { EV_BANK, EV_CAUGHT, EV_CLOSE_CALL, EV_JAM, EV_KICK, EV_SNATCH, EV_SPOTTED, EV_STAGE, EV_TIME_UP, EV_VAULT, STEP, createRun, secondsLeft, stepRun } from './stealth-run.js';
import { createRenderer } from './draw-ink.js';
import { createKeys } from './keys.js';
import { sfx, startSfx, toggleMute } from './sfx.js';
import { stageShot } from './shots.js';
import { startMusic } from './music.js';

const BEST_KEY = 'last-quarter-best';
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage may be off: the best then lasts this visit.
  }
}

function playSounds(ev, run) {
  if (ev & EV_CAUGHT) sfx.caught();
  else if (ev & EV_TIME_UP) sfx.timeUp();
  if (ev & EV_VAULT) sfx.vault();
  if (ev & EV_SNATCH) (run.popups.some((p) => p.tone === 'risk' && p.age < 0.02) ? sfx.risky() : sfx.snatch());
  if (ev & EV_BANK) sfx.bank();
  if (ev & EV_CLOSE_CALL) sfx.closeCall();
  if (ev & EV_STAGE) sfx.stage();
  if (ev & EV_SPOTTED) sfx.spotted();
  if (ev & EV_JAM) sfx.jam();
  if ((ev & EV_KICK) && Math.floor(run.time * 6) !== Math.floor((run.time - STEP) * 6)) sfx.kick();
}

/** The live game: title, a 60-second run, game over, restart. */
function runGame() {
  const keys = createKeys(window);
  const game = { screen: 'title', run: createRun(Number.isInteger(seedParam) ? seedParam : 1), best: readBest(), newBest: false, overAt: 0, seed: Number.isInteger(seedParam) ? seedParam : (Date.now() % 100000) };
  window.__game = game;
  let music = null;
  let acc = 0;
  let last = performance.now();
  let clock = 0;

  function startRun() {
    game.run = createRun(game.seed);
    game.seed += 1;
    game.screen = 'play';
    game.newBest = false;
    acc = 0;
  }

  function gameOver() {
    game.screen = 'over';
    game.overAt = clock;
    if (game.run.banked > game.best) {
      game.best = game.run.banked;
      game.newBest = true;
      saveBest(game.best);
    }
  }

  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    clock += dt;
    const pressed = keys.take();
    if (pressed.any) {
      startSfx();
      if (!music) music = startMusic();
    }
    if (pressed.mute) toggleMute();
    if (game.screen === 'title') {
      stepRun(game.run, 0, 0, dt);
      game.run.player.suspicion = 0;
      if (game.run.over) game.run = createRun(game.seed);
      if (pressed.start) startRun();
    } else if (game.screen === 'play') {
      acc += dt;
      const [dx, dy] = keys.direction();
      while (acc >= STEP && game.screen === 'play') {
        acc -= STEP;
        const ev = stepRun(game.run, dx, dy);
        playSounds(ev, game.run);
        if (game.run.over) gameOver();
      }
    } else if (game.screen === 'over') {
      if (pressed.start && clock - game.overAt > 0.6) startRun();
    }
    if (music) music.follow(game);
    if (game.screen === 'title') renderer.drawTitle(game.run, clock);
    else if (game.screen === 'play') {
      renderer.drawWorld(game.run, clock);
      renderer.drawHud(game.run, game.best, clock);
    } else renderer.drawGameOver(game.run, game.best, game.newBest, clock, clock - game.overAt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/** A staged screenshot: the seeded scene, painted twice, then __shotReady. */
function runShot(name) {
  const seed = Number.isInteger(seedParam) ? seedParam : 1;
  const scene = stageShot(name, seed);
  const paint = () => {
    if (scene.screen === 'title') renderer.drawTitle(scene.run, scene.t);
    else if (scene.screen === 'play') {
      renderer.drawWorld(scene.run, scene.t);
      renderer.drawHud(scene.run, scene.best, scene.t);
    } else renderer.drawGameOver(scene.run, scene.best, scene.run.banked > scene.best, scene.t, 2.6);
  };
  paint();
  requestAnimationFrame(() => {
    paint();
    window.__shotReady = true;
  });
}

const shot = params.get('shot');
if (shot) runShot(shot);
else runGame();
export { secondsLeft };
