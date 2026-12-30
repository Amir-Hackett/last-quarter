// Scripted players for the seeded screenshot scenes and the tests. `careful` looks ahead: for each
// of nine moves it plays the real rules forward on a copy of the run and keeps the move that gets
// closer to its goal without being seen. `rusher` runs straight at the nearest loot and never looks.
import { EXIT, WAX_PILLARS } from './hive-map.js';
import { secondsLeft, stepRun } from './stealth-run.js';
import { wallBlocks } from './guard-cones.js';

const MOVES = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Where the pilot wants to go: the crack when laden or late, else the nearest loot or the jelly. */
export function pilotGoal(run, greed = 3) {
  const p = run.player;
  const toExit = Math.hypot(p.x - EXIT.x, p.y - EXIT.y);
  if (p.carry.length > 0 && (p.weight >= greed || secondsLeft(run) < 2.5 + toExit / 120)) return { x: EXIT.x, y: EXIT.y };
  let best = null;
  let bestD = Infinity;
  for (const l of run.loot) {
    const d = Math.hypot(l.x - p.x, l.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = l;
    }
  }
  if (run.jelly.ready && greed >= 3 && p.weight < 2) {
    const dj = Math.hypot(run.jelly.x - p.x, run.jelly.y - p.y) * 0.7;
    if (dj < bestD) best = run.jelly;
  }
  return best ?? { x: EXIT.x, y: EXIT.y };
}

/** A point to steer at: the goal itself, or a way round the first pillar in the way. */
function steerPoint(p, goal) {
  for (const w of WAX_PILLARS) {
    if (!wallBlocks(p.x, p.y, goal.x, goal.y, [w])) continue;
    const gx = goal.x - p.x;
    const gy = goal.y - p.y;
    const len = Math.hypot(gx, gy) || 1;
    const nx = -gy / len;
    const ny = gx / len;
    const side = (w.x - p.x) * nx + (w.y - p.y) * ny > 0 ? -1 : 1;
    return { x: w.x + nx * side * (w.r + 46), y: w.y + ny * side * (w.r + 46) };
  }
  return goal;
}

/** The careful pilot's move (dx, dy) for this moment. */
export function carefulMove(run, greed = 3, lookahead = 26) {
  const p = run.player;
  const aim = steerPoint(p, pilotGoal(run, greed));
  let best = MOVES[0];
  let bestCost = Infinity;
  for (const m of MOVES) {
    const copy = structuredClone(run);
    let caught = false;
    let seen = 0;
    for (let i = 0; i < lookahead && !copy.over; i += 1) {
      stepRun(copy, i < lookahead / 2 ? m[0] : 0, i < lookahead / 2 ? m[1] : 0);
      if (copy.player.seenBy >= 0) seen += 1;
    }
    if (copy.over && copy.endReason === 'caught') caught = true;
    const q = copy.player;
    const chewed = copy.jellies > run.jellies ? 3000 : (copy.jelly.chew - run.jelly.chew) * 900;
    const cost = (caught ? 1e6 : 0) + seen * 60 + q.suspicion * 900 + Math.hypot(q.x - aim.x, q.y - aim.y) - copy.banked * 0.5 - chewed;
    if (cost < bestCost) {
      bestCost = cost;
      best = m;
    }
  }
  return best;
}

/** The rusher's move: straight at the nearest loot (round pillars), cones ignored. */
export function rusherMove(run) {
  const p = run.player;
  const aim = steerPoint(p, pilotGoal(run, 99));
  const dx = aim.x - p.x;
  const dy = aim.y - p.y;
  return [Math.abs(dx) > 6 ? Math.sign(dx) : 0, Math.abs(dy) > 6 ? Math.sign(dy) : 0];
}
