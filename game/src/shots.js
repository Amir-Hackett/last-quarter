// The screenshot scenes behind ?shot=title|play|end (with &seed=N). Each plays the real rules
// forward from a fresh seeded run, steered by the autopilot, and stops at a moment chosen by what
// happened in it, so the same seed always gives the same frame.
import { EV_CAUGHT, createRun, secondsLeft, stepRun, wallsOf } from './stealth-run.js';
import { carefulMove, rusherMove } from './autopilot.js';
import { VAN, WALLS, cameraFor } from './bank-floor.js';
import { CONE, coneRange, conePolygon } from './guard-cones.js';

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

/** Is this frame the late, readable moment the play screenshot wants? */
export function lateMoment(r) {
  const p = r.player;
  // FULL RESPONSE, under 15 s left, a full bag, not yet spotted.
  if (r.over || r.patrol < 1.85 || secondsLeft(r) > 15 || secondsLeft(r) < 5 || p.weight < 3 || p.suspicion > 0.3) return false;
  // HALF on clear floor: no wall, counter or column within 50 px (about 77 px on screen at the
  // getaway zoom), so nothing dark stands behind the figure.
  if (WALLS.some((w) => Math.hypot(Math.max(w.x - p.x, 0, p.x - (w.x + w.w)), Math.max(w.y - p.y, 0, p.y - (w.y + w.h))) < 50)) return false;
  // Out on the hall floor, well clear of the dark loading bay, the shutter and the van.
  if (p.y < 170 || p.y > 660 || p.x < 540 || p.x > 1000) return false;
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
  // Two separate guards, two separate beams, not one knot of bodies.
  // (150 world px is about 230 px on screen at the getaway zoom: two figures, clearly apart.)
  if (Math.hypot(whole[0].x - whole[1].x, whole[0].y - whole[1].y) < 150) return false;
  // Nobody else on screen, not even cut off at the edge: two guards, two beams, clear floor.
  const others = r.guards.filter((w) => w.active && w.kind !== 'camera' && !whole.includes(w));
  // (55 world px outside the frame keeps the whole figure, about 25 px round, out of sight.)
  if (others.some((w) => inView(w.x, w.y, -55))) return false;
  // Close enough to feel, never touching: at least 110 world px (about 170 on screen) to HALF.
  if (Math.min(...whole.map((w) => Math.hypot(w.x - p.x, w.y - p.y))) < 110) return false;
  // The two guards' beams apart: they do not overlap.
  const walls = wallsOf(r);
  const [a, b] = whole.map((w) => conePolygon(w, coneRange(r.patrol, w.kind), walls, 18));
  if (conesTouch(a, b)) return false;
  // One beam just missing HALF, the other lying across the way to the van.
  const across = (c) => { for (let k = 0; k <= 20; k += 1) if (inPolygon(c, p.x + ((VAN.x - p.x) * k) / 20, p.y + ((VAN.y - p.y) * k) / 20)) return true; return false; };
  const missing = (c) => !inPolygon(c, p.x, p.y) && edgeDistance(c, p.x, p.y) < 90;
  if (!((missing(a) && across(b)) || (missing(b) && across(a)))) return false;
  return r.loot.some((l) => l.kind === 'cash' && Math.hypot(l.x - p.x, l.y - p.y) < 190);
}

/**
 * Stage the named scene. Returns { screen, run, t, best }: the screen to draw, the run to draw it
 * from, the animation clock and the best score to show.
 */
export function stageShot(name, seed) {
  const run = createRun(seed);
  if (name === 'play') {
    // The job's one clear moment, late: FULL RESPONSE with the patrol above x2, the camera pulled
    // back for the getaway, two torch beams whole on screen, HALF between them with a full bag and
    // cash within reach. Found by replaying the seed and taking the first frame that has it all;
    // the replay is deterministic, so the frame always is.
    // The pilot works carefully for 40 s, then gets greedy: it stops watching the clock and stays
    // out on the floor under the full response, banking only at six bags' weight.
    const greedy = (r) => (r.time < 40 ? carefulMove(r, 5) : carefulMove(r, 6, 40, true));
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
