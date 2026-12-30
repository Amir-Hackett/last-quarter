// The screenshot scenes behind ?shot=title|play|end (with &seed=N). Each plays the real rules
// forward from a fresh seeded run, steered by the autopilot, and stops at a moment chosen by what
// happened in it, so the same seed always gives the same frame.
import { EV_CAUGHT, createRun, secondsLeft, stepRun } from './stealth-run.js';
import { carefulMove, rusherMove } from './autopilot.js';
import { cameraFor } from './bank-floor.js';
import { CONE, coneRange } from './guard-cones.js';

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

/** Is this frame the late, readable moment the play screenshot wants? */
export function lateMoment(r) {
  const p = r.player;
  if (r.over || r.patrol < 1.55 || secondsLeft(r) > 24 || secondsLeft(r) < 6 || p.weight < 3 || p.suspicion > 0.3) return false;
  if (p.y < 240 || p.y > 600 || p.x < 420 || p.x > 900) return false;
  const cam = cameraFor(p, secondsLeft(r));
  const inView = (x, y, m) => Math.abs(x - cam.cx) < cam.vw / 2 - m && Math.abs(y - cam.cy) < cam.vh / 2 - m;
  if (Math.abs(p.x - cam.cx) > cam.vw * 0.3 || Math.abs(p.y - cam.cy) > cam.vh * 0.32) return false;
  // Two guards with their whole beam inside the frame: the torch and both far corners of the wedge.
  const whole = r.guards.filter((w) => {
    if (!w.active || w.kind === 'camera') return false;
    const range = coneRange(r.patrol, w.kind);
    return [0, -CONE.halfAngle, CONE.halfAngle].every((d) => inView(w.x + Math.cos(w.look + d) * range, w.y + Math.sin(w.look + d) * range, 12)) && inView(w.x, w.y, 60);
  });
  if (whole.length !== 2) return false;
  // Nobody else on screen, not even cut off at the edge: two guards, two beams, clear floor.
  const others = r.guards.filter((w) => w.active && w.kind !== 'camera' && !whole.includes(w));
  if (others.some((w) => inView(w.x, w.y, -95))) return false;
  if (Math.min(...whole.map((w) => Math.hypot(w.x - p.x, w.y - p.y))) < 170) return false;
  return r.loot.some((l) => l.kind === 'cash' && Math.hypot(l.x - p.x, l.y - p.y) < 190);
}

/**
 * Stage the named scene. Returns { screen, run, t, best }: the screen to draw, the run to draw it
 * from, the animation clock and the best score to show.
 */
export function stageShot(name, seed) {
  const run = createRun(seed);
  if (name === 'play') {
    // The job's one clear moment, late: ALARM or worse with the patrol above x2, the camera pulled
    // back for the getaway, two torch beams whole on screen, HALF between them with a full bag and
    // cash within reach. Found by replaying the seed and taking the first frame that has it all;
    // the replay is deterministic, so the frame always is.
    const probe = createRun(seed);
    let pick = -1;
    let frames = 0;
    // The last frame of the first stretch that qualifies: the patrol has climbed furthest by then.
    playUntil(probe, (r) => {
      frames += 1;
      if (lateMoment(r)) {
        pick = frames;
        return false;
      }
      return pick > 0;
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
