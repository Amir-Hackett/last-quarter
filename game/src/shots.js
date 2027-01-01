// The screenshot scenes (?shot=title|play|end&seed=N): the real rules from a seed, piloted, so a
// seed always gives the same frame.
import { EV_CAUGHT, STEP, createRun, stepRun, wallsOf } from './stealth-run.js';
import { carefulMove, rusherMove } from './autopilot.js';
import { coneRange, conePolygon, torchOf } from './guard-cones.js';

const DECIDE_EVERY = 6;

/** Play `run` forward with the careful pilot until `stop(run, events)` says so or the run ends. */
function playUntil(run, stop, greed = 3, limitSeconds = 60) {
  let move = [0, 0];
  let frame = 0;
  while (!run.over && run.time < limitSeconds) {
    const decide = frame % DECIDE_EVERY === 0;
    if (decide) move = typeof greed === 'function' ? greed(run) : carefulMove(run, greed);
    const ev = stepRun(run, move[0], move[1], STEP, decide && !!move[2]);
    frame += 1;
    if (stop(run, ev)) return true;
  }
  return false;
}

/** Is (x, y) inside the polygon given as a flat [x0, y0, x1, y1, ...] list? */
function inPolygon(pts, x, y) {
  let inside = false;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    const [xi, yi, xj, yj] = [pts[i], pts[i + 1], pts[j], pts[j + 1]];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** The play shot's moment: mid-dash, the bag in the air, a torch turned to it, gold in view. */
export function dashMoment(r) {
  const p = r.player;
  if (r.over || r.flash > 0.05 || p.dash <= 0 || p.trail.length < 4 || !r.drill.open) return false;
  const bag = r.loot.find((l) => l.from && l.age > 0.08 && l.age < 0.3);
  if (!bag || !r.loot.some((l) => l.kind === 'gold')) return false;
  if (!r.guards.some((g) => g.visit && g.visit.bag === bag.id)) return false;
  const walls = wallsOf(r);
  return r.guards.some((w) => w.active && inPolygon(conePolygon(torchOf(w), coneRange(r.patrol, w.kind), walls, 18), p.x, p.y));
}

/**
 * Stage the named scene. Returns { screen, run, t, best }: the screen to draw, the run to draw it
 * from, the animation clock and the best score to show.
 */
export function stageShot(name, seed) {
  const run = createRun(seed);
  if (name === 'play') {
    // The middle frame of the first stretch with the dashMoment.
    const greedy = (r) => carefulMove(r, 5);
    const probe = createRun(seed);
    let first = -1;
    let pick = -1;
    let frames = 0;
    playUntil(probe, (r) => {
      frames += 1;
      if (dashMoment(r)) {
        if (first < 0) first = frames;
        pick = Math.round((first + frames) / 2);
        return false;
      }
      return pick > 0;
    }, greedy);
    let n = 0;
    if (pick > 0) playUntil(run, () => (n += 1) >= pick, greedy);
    else playUntil(run, (r) => r.time > 41, greedy);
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
