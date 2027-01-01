// The screenshot scenes (?shot=title|play|end&seed=N), piloted from a seed.
import { EV_CAUGHT, STEP, createRun, stepRun, wallsOf } from './stealth-run.js';
import { carefulMove, rusherMove } from './autopilot.js';
import { coneRange, conePolygon, torchOf } from './guard-cones.js';
import { halfReach, pileCount } from './people-topdown.js';

const DECIDE_EVERY = 6;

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

function inPolygon(pts, x, y) {
  let inside = false;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    const [xi, yi, xj, yj] = [pts[i], pts[i + 1], pts[j], pts[j + 1]];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** ALARM, guards apart, HALF alone walking under a tall pile, one beam's edge at the bags, the others clear. */
export function openMoment(r) {
  const p = r.player;
  if (r.over || r.flash > 0.05 || r.stage !== 'ALARM' || p.dash > 0 || pileCount(p.weight) < 4 || !p.moving) return false;
  const walls = wallsOf(r);
  const on = r.guards.filter((w) => w.active);
  // The four ALARM guards and the camera at most, apart; nothing (guard, loot) within 95 of HALF.
  if (on.filter((w) => w.kind !== 'camera').length > 4 || on.some((a) => on.some((b) => a !== b && Math.hypot(a.x - b.x, a.y - b.y) < 130))) return false;
  if ([...on, ...r.loot].some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 95 + (q.kind ? 20 : 45))) return false;
  const cones = on.map((w) => conePolygon(torchOf(w), coneRange(r.patrol, w.kind), walls, 18));
  // No two beams overlap (no corner of one inside another).
  if (cones.some((c, i) => cones.some((e, j) => i !== j && c.some((v, k) => k % 2 === 0 && inPolygon(e, v, c[k + 1]))))) return false;
  const b = p.back ?? p.face;
  const d = halfReach(p.weight) * 0.75;
  const pile = cones.filter((c) => inPolygon(c, p.x - Math.cos(b) * d, p.y - Math.sin(b) * d));
  // One beam's edge at the bags; every other beam keeps 95 off HALF all round.
  const ring = [...Array(16)].map((_, k) => [p.x + Math.cos(k * 0.39) * 95, p.y + Math.sin(k * 0.39) * 95]);
  return cones.length >= 3 && pile.length === 1 && !cones.some((c) => inPolygon(c, p.x, p.y)) && !cones.some((c) => c !== pile[0] && ring.some(([x, y]) => inPolygon(c, x, y)));
}

/** Stage the named scene: { screen, run, t, best }. */
export function stageShot(name, seed) {
  const run = createRun(seed);
  if (name === 'play') {
    // The middle frame of the first stretch with the openMoment.
    const greedy = (r) => carefulMove(r, 5);
    const probe = createRun(seed);
    let first = -1;
    let pick = -1;
    let frames = 0;
    playUntil(probe, (r) => {
      frames += 1;
      if (openMoment(r)) {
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
