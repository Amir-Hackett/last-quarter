// The screenshot scenes behind ?shot=title|play|end (with &seed=N). Each plays the real rules
// forward from a fresh seeded run, steered by the autopilot, and stops at a moment chosen by what
// happened in it, so the same seed always gives the same frame.
import { EV_CAUGHT, createRun, stepRun } from './stealth-run.js';
import { carefulMove, rusherMove } from './autopilot.js';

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
    // Late in the job: the first snatch under a beam after 40 s, with the popup still rising.
    let found = false;
    const stopAt = (r) => {
      if (found) return r.popups.some((p) => p.tone === 'risk' && p.age > 0.32);
      const clear = r.guards.every((w) => !w.active || Math.hypot(w.x - r.player.x, w.y - r.player.y) > 130);
      if (r.time > 40 && r.popups.some((p) => p.tone === 'risk' && p.age < 0.05) && r.player.suspicion < 0.2 && clear) found = true;
      return false;
    };
    playUntil(run, stopAt, 5);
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
