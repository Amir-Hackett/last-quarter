// The screenshot scenes behind ?shot=title|play|end (with &seed=N). Each plays the real rules
// forward from a fresh seeded run, steered by the autopilot, and stops at a moment chosen by what
// happened in it, so the same seed always gives the same frame.
import { EV_CAUGHT, createRun, stepRun } from './stealth-run.js';
import { carefulMove, rusherMove } from './autopilot.js';
import { DRILL } from './bank-floor.js';

const DECIDE_EVERY = 6;

/** Play `run` forward with the careful pilot until `stop(run, events)` says so or the run ends. */
function playUntil(run, stop, greed = 3, limitSeconds = 60) {
  let move = [0, 0];
  let frame = 0;
  while (!run.over && run.time < limitSeconds) {
    if (frame % DECIDE_EVERY === 0) move = carefulMove(run, greed);
    const ev = stepRun(run, move[0], move[1]);
    frame += 1;
    if (stop(run, ev)) return true;
  }
  return false;
}

/**
 * Stage the named scene. Returns { screen, run, t, best }: the screen to draw, the run to draw it
 * from, the animation clock and the best score to show.
 */
export function stageShot(name, seed) {
  const run = createRun(seed);
  if (name === 'play') {
    // The job's one clear moment: HALF heavy with bags, slipping past the edge of a torch beam,
    // with FULL on the drill in the same frame. Found by replaying the seed and taking the first
    // frame that has all three; the replay is deterministic, so the frame always is.
    const probe = createRun(seed);
    let pick = -1;
    let frames = 0;
    playUntil(probe, (r) => {
      frames += 1;
      const p = r.player;
      const nearDrill = Math.abs(p.x - DRILL.x) < 330 && Math.abs(p.y - DRILL.y) < 150 && !r.drill.open;
      const edge = r.guards.some((w) => w.active && w.kind !== 'camera' && Math.hypot(w.x - p.x, w.y - p.y) < 230 && Math.hypot(w.x - p.x, w.y - p.y) > 110);
      if (!r.over && r.time > 20 && p.weight >= 2.5 && p.moving && nearDrill && edge && p.suspicion < 0.25) {
        pick = frames;
        return true;
      }
      return false;
    }, 5);
    let n = 0;
    if (pick > 0) playUntil(run, () => (n += 1) >= pick, 5);
    else playUntil(run, (r) => r.time > 41, 5);
    return { screen: 'play', run, t: run.time, best: 0 };
  }
  if (name === 'end') {
    // The best to beat comes from an earlier job (the next seed) played out in full by the careful pilot.
    const earlier = createRun(seed + 1);
    playUntil(earlier, () => false, 3);
    // Then this job: the careful pilot works the floor, turns reckless at 38 s and is caught.
    playUntil(run, (r) => r.time >= 38, 4);
    let frame = 0;
    let move = [0, 0];
    while (!run.over) {
      if (frame % DECIDE_EVERY === 0) move = rusherMove(run);
      if (stepRun(run, move[0], move[1]) & EV_CAUGHT) break;
      frame += 1;
    }
    return { screen: 'over', run, t: run.time, best: earlier.banked };
  }
  // Title: the hall a few seconds into the night, guards on their rounds behind the title.
  for (let i = 0; i < 240; i += 1) stepRun(run, 0, 0);
  run.player.suspicion = 0;
  return { screen: 'title', run, t: 2.4, best: 0 };
}
