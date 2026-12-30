// Scripted players for the seeded screenshot scenes and the tests. `careful` looks ahead: for each
// of nine moves it plays the real rules forward on a copy of the run and keeps the move that gets
// closer to its goal without being seen. `rusher` runs straight at the nearest loot and never looks.
import { DRILL, VAN } from './bank-floor.js';
import { secondsLeft, stepRun, wallsOf } from './stealth-run.js';
import { wallBlocks } from './guard-cones.js';

const MOVES = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Where the pilot wants to go: the van when laden or late, the drill when it jams, else the nearest loot. */
export function pilotGoal(run, greed = 3, toTheWire = false) {
  const p = run.player;
  const toVan = Math.hypot(p.x - VAN.x, p.y - VAN.y);
  // toTheWire: too greedy to watch the clock, still grabbing as the shutter comes down.
  if (p.carry.length > 0 && (p.weight >= greed || (!toTheWire && secondsLeft(run) < 2.5 + toVan / 110))) return { x: VAN.x, y: VAN.y };
  let best = null;
  let bestD = Infinity;
  for (const l of run.loot) {
    const d = Math.hypot(l.x - p.x, l.y - p.y) * (l.kind === 'gold' ? 0.6 : 1);
    if (d < bestD) {
      bestD = d;
      best = l;
    }
  }
  if (run.drill.jammed && p.weight < greed) {
    const dd = Math.hypot(DRILL.x - p.x, DRILL.y - p.y) * 0.2;
    if (dd < bestD) best = { x: DRILL.x - 40, y: DRILL.y };
  }
  return best ?? { x: VAN.x, y: VAN.y };
}

/** A point to steer at: the goal itself, or a corner round the first wall in the way. */
function steerPoint(p, goal, walls) {
  for (const w of walls) {
    if (!wallBlocks(p.x, p.y, goal.x, goal.y, [w])) continue;
    if (w.w !== undefined) {
      const m = 44;
      const corners = [[w.x - m, w.y - m], [w.x + w.w + m, w.y - m], [w.x - m, w.y + w.h + m], [w.x + w.w + m, w.y + w.h + m]];
      let best = corners[0];
      let bestLen = Infinity;
      for (const [cx, cy] of corners) {
        if (wallBlocks(p.x, p.y, cx, cy, [w])) continue;
        const len = Math.hypot(cx - p.x, cy - p.y) + Math.hypot(goal.x - cx, goal.y - cy);
        if (len < bestLen) {
          bestLen = len;
          best = [cx, cy];
        }
      }
      return { x: best[0], y: best[1] };
    }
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
export function carefulMove(run, greed = 3, lookahead = 40, toTheWire = false) {
  const p = run.player;
  const aim = steerPoint(p, pilotGoal(run, greed, toTheWire), wallsOf(run));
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
    const kicked = copy.kicks > run.kicks ? 3000 : (copy.drill.kick - run.drill.kick) * 900;
    const cost = (caught ? 1e6 : 0) + seen * 60 + q.suspicion * 900 + Math.hypot(q.x - aim.x, q.y - aim.y) - copy.banked * 0.5 - kicked;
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
  const aim = steerPoint(p, pilotGoal(run, 99), wallsOf(run));
  const dx = aim.x - p.x;
  const dy = aim.y - p.y;
  return [Math.abs(dx) > 6 ? Math.sign(dx) : 0, Math.abs(dy) > 6 ? Math.sign(dy) : 0];
}
