// The screenshot scenes behind ?shot=title|play|end (with &seed=N). Each plays the real rules
// forward from a fresh seeded run, steered by the autopilot, and stops at a moment chosen by what
// happened in it, so the same seed always gives the same frame.
import { EV_CAUGHT, createRun, secondsLeft, stepRun, wallsOf } from './stealth-run.js';
import { carefulMove, rusherMove } from './autopilot.js';
import { VAN, WALLS, cameraFor } from './bank-floor.js';
import { coneRange, conePolygon, wallBlocks } from './guard-cones.js';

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
  // HALF on clear floor: no wall, counter or column within 50 px, so nothing dark stands behind
  // the figure.
  if (WALLS.some((w) => Math.hypot(Math.max(w.x - p.x, 0, p.x - (w.x + w.w)), Math.max(w.y - p.y, 0, p.y - (w.y + w.h))) < 50)) return false;
  // Out on the hall floor, well clear of the dark loading bay, the shutter and the van.
  if (p.y < 170 || p.y > 660 || p.x < 540 || p.x > 1000) return false;
  // The camera now shows the whole floor, so every guard is in the picture: the moment must read
  // with all of them. HALF near the middle of the frame, found first.
  const cam = cameraFor(p, secondsLeft(r));
  if (Math.abs(p.x - cam.cx) > cam.vw * 0.25 || Math.abs(p.y - cam.cy) > cam.vh * 0.3) return false;
  const guards = r.guards.filter((w) => w.active && w.kind !== 'camera');
  // Close enough to feel, never touching: no guard within 110 px of HALF, and the guards spread
  // over the floor (at least 150 px apart), not one knot of bodies.
  if (guards.some((w) => Math.hypot(w.x - p.x, w.y - p.y) < 110)) return false;
  for (let i = 0; i < guards.length; i += 1) {
    for (let j = i + 1; j < guards.length; j += 1) if (Math.hypot(guards[i].x - guards[j].x, guards[i].y - guards[j].y) < 150) return false;
  }
  // A tall pile on the back.
  if (p.weight < 4.5) return false;
  // Every cone separate, the ceiling camera's included: no two overlap, so each reads as its own threat.
  const walls = wallsOf(r);
  const beams = r.guards.filter((w) => w.active).map((w) => conePolygon(w, coneRange(r.patrol, w.kind), walls, 18));
  // The way to the van plainly open: a straight line from HALF through the shutter gap, no wall on it.
  if (wallBlocks(p.x, p.y, VAN.x, VAN.y, walls)) return false;
  for (let i = 0; i < beams.length; i += 1) {
    for (let j = i + 1; j < beams.length; j += 1) if (conesTouch(beams[i], beams[j])) return false;
  }
  // One beam just missing HALF, another lying across the way to the van.
  const across = (c) => { for (let k = 0; k <= 20; k += 1) if (inPolygon(c, p.x + ((VAN.x - p.x) * k) / 20, p.y + ((VAN.y - p.y) * k) / 20)) return true; return false; };
  const missing = (c) => !inPolygon(c, p.x, p.y) && edgeDistance(c, p.x, p.y) < 90;
  if (beams.some((c) => inPolygon(c, p.x, p.y))) return false;
  if (!beams.some((a, i) => missing(a) && beams.some((b, j) => j !== i && across(b)))) return false;
  // Little loot round HALF, so nothing competes with the figure: at most one piece within 200 px.
  return r.loot.filter((l) => Math.hypot(l.x - p.x, l.y - p.y) < 200).length <= 1;
}

/**
 * Stage the named scene. Returns { screen, run, t, best }: the screen to draw, the run to draw it
 * from, the animation clock and the best score to show.
 */
export function stageShot(name, seed) {
  const run = createRun(seed);
  if (name === 'play') {
    // The job's one clear moment, late: FULL RESPONSE with the patrol above x2, the whole floor in
    // view as the player sees it, every guard apart with its own beam, one beam just missing HALF
    // and another across the way to the van, HALF near the middle with a full bag and cash within
    // reach. Found by replaying the seed and taking the first frame that has it all;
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
