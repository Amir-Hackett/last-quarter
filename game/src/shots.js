// The screenshot scenes behind ?shot=title|play|end (with &seed=N). Each plays the real rules
// forward from a fresh seeded run, steered by the autopilot, and stops at a moment chosen by what
// happened in it, so the same seed always gives the same frame.
import { EV_CAUGHT, createRun, rattleRadius, secondsLeft, stepRun, wallsOf } from './stealth-run.js';
import { carefulMove, rusherMove } from './autopilot.js';
import { VAN, WALLS } from './bank-floor.js';
import { coneRange, conePolygon, torchOf, wallBlocks } from './guard-cones.js';

const DECIDE_EVERY = 6;

/** Play `run` forward with the careful pilot until `stop(run, events)` says so or the run ends. */
function playUntil(run, stop, greed = 3, limitSeconds = 60) {
  let move = [0, 0];
  let frame = 0;
  while (!run.over && run.time < limitSeconds) {
    if (frame % DECIDE_EVERY === 0) move = typeof greed === 'function' ? greed(run) : carefulMove(run, greed);
    const ev = stepRun(run, move[0], move[1]);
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

/** The distance from (x, y) to the nearest edge of the polygon. */
function edgeDistance(pts, x, y) {
  let best = Infinity;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    const [ax, ay, bx, by] = [pts[j], pts[j + 1], pts[i], pts[i + 1]];
    const l2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
    const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2));
    best = Math.min(best, Math.hypot(x - ax - u * (bx - ax), y - ay - u * (by - ay)));
  }
  return best;
}

/** Do two beams overlap? (Any corner of one inside the other.) */
function conesTouch(a, b) {
  for (let i = 0; i < a.length; i += 2) if (inPolygon(b, a[i], a[i + 1])) return true;
  for (let i = 0; i < b.length; i += 2) if (inPolygon(a, b[i], b[i + 1])) return true;
  return false;
}

/**
 * Is this frame the readable moment the play screenshot wants? HALF under a tall pile out on the
 * hall floor the instant after a grab (its comic burst up), the vault open, ALARM or later, a beam
 * about to catch them, the way to the van open; no flash, no one crowding.
 */
export function lateMoment(r) {
  const p = r.player;
  if (r.over || r.flash > 0.02 || r.shake > 0.2 || r.patrol < 1.55 || secondsLeft(r) < 5 || p.suspicion > 0.3) return false;
  // A tall pile on the back, and the vault open behind.
  if (p.weight < 4.5 || !r.drill.open) return false;
  // The burst of a grab, fresh: the newest money popup is a theft, up for 0.05 to 1.2 s.
  const burst = r.popups.filter((pp) => pp.tone === 'gold' || pp.tone === 'risk' || pp.tone === 'bank').sort((a, b) => a.age - b.age)[0];
  if (!burst || burst.tone === 'bank' || burst.age < 0.05 || burst.age > 1.2) return false;
  // HALF on clear floor: no wall, counter or column within 40 px.
  if (WALLS.some((w) => Math.hypot(Math.max(w.x - p.x, 0, p.x - (w.x + w.w)), Math.max(w.y - p.y, 0, p.y - (w.y + w.h))) < 40)) return false;
  // Out on the hall floor, near the middle.
  if (p.x < 400 || p.x > 1000 || p.y < 200 || p.y > 640) return false;
  const guards = r.guards.filter((w) => w.active && w.kind !== 'camera');
  // Close enough to feel, never touching: no guard within 100 px of HALF, and the guards spread
  // over the floor (at least 120 px apart), not one knot of bodies.
  if (guards.some((w) => Math.hypot(w.x - p.x, w.y - p.y) < 100)) return false;
  for (let i = 0; i < guards.length; i += 1) {
    for (let j = i + 1; j < guards.length; j += 1) if (Math.hypot(guards[i].x - guards[j].x, guards[i].y - guards[j].y) < 120) return false;
  }
  // Every cone separate, the ceiling camera's included: no two overlap, so each reads as its own threat.
  const walls = wallsOf(r);
  const beams = r.guards.filter((w) => w.active).map((w) => conePolygon(torchOf(w), coneRange(r.patrol, w.kind), walls, 18));
  // The way to the van plainly open: a straight line from HALF through the shutter gap, no wall on it.
  if (wallBlocks(p.x, p.y, VAN.x, VAN.y, walls)) return false;
  let touching = 0;
  for (let i = 0; i < beams.length; i += 1) {
    for (let j = i + 1; j < beams.length; j += 1) if (conesTouch(beams[i], beams[j])) touching += 1;
  }
  if (touching > 0) return false;
  const reach = rattleRadius(p.weight);
  // A grab that says UNDER THE BEAM shows it: a beam's edge on HALF's ring, not yet on HALF.
  if (burst.tone === 'risk') return beams.some((c) => !inPolygon(c, p.x, p.y) && edgeDistance(c, p.x, p.y) < reach + 4);
  // Otherwise one beam about to catch HALF: its edge within 30 to 80 px of the ring, not yet on it.
  if (beams.some((c) => inPolygon(c, p.x, p.y) || edgeDistance(c, p.x, p.y) < reach + 30)) return false;
  return beams.some((c) => edgeDistance(c, p.x, p.y) < reach + 80);
}

/**
 * Stage the named scene. Returns { screen, run, t, best }: the screen to draw, the run to draw it
 * from, the animation clock and the best score to show.
 */
export function stageShot(name, seed) {
  const run = createRun(seed);
  if (name === 'play') {
    // The job's one clear moment (lateMoment): found by replaying the seed and taking the middle
    // frame of the first stretch that has it all; the replay is deterministic, so the frame always is.
    // The pilot works carefully (banking at five bags' weight) for 40 s, then gets greedy: it stops
    // watching the clock and stays out on the floor, banking only at six.
    const greedy = (r) => (r.time < 40 ? carefulMove(r, 5) : carefulMove(r, 6, 40, true));
    const probe = createRun(seed);
    let first = -1;
    let pick = -1;
    let frames = 0;
    playUntil(probe, (r) => {
      frames += 1;
      if (lateMoment(r)) {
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
