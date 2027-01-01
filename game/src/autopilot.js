// Scripted players: `careful` plays each move forward on a copy and keeps the best unseen one;
// `rusher` runs at the nearest loot and never looks.
import { DRILL, VAN, nextWaypoint, roomAt } from './bank-floor.js';
import { STEP, carrying, secondsLeft, stepRun } from './stealth-run.js';

const MOVES = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Where the pilot wants to go: the van when laden or late, the drill when it jams, else the nearest loot. */
export function pilotGoal(run, greed = 3, toTheWire = false) {
  const p = run.player;
  const toVan = Math.hypot(p.x - VAN.x, p.y - VAN.y);
  // toTheWire: too greedy to watch the clock, still grabbing as the shutter comes down.
  if (p.carry.length > 0 && (p.weight >= greed || (!toTheWire && secondsLeft(run) < 2.5 + toVan / 110))) return { x: VAN.x, y: VAN.y };
  // The best pay for the walk: rooms away count as a long way round.
  let best = null;
  let bestScore = -Infinity;
  for (const l of run.loot) {
    if (l.dropped && l.age < 0.35) continue;
    const d = Math.hypot(l.x - p.x, l.y - p.y) + Math.abs(roomAt(l.x, l.y) - roomAt(p.x, p.y)) * 60;
    const score = l.value / (d + 260);
    if (score > bestScore) {
      bestScore = score;
      best = l;
    }
  }
  if (run.drill.jammed && p.weight < greed && Math.hypot(DRILL.x - p.x, DRILL.y - p.y) < 420) best = { x: DRILL.x - 40, y: DRILL.y };
  return best ?? { x: VAN.x, y: VAN.y };
}

function steerPoint(p, goal, run) {
  return nextWaypoint(p, goal, run.drill.open);
}

/** How a move (dx, dy, dash) plays out over `lookahead` steps on a copy of the run. */
function tryMove(run, m, lookahead, aim) {
  const copy = structuredClone(run);
  let seen = 0;
  for (let i = 0; i < lookahead && !copy.over; i += 1) {
    const on = i < lookahead / 2;
    stepRun(copy, on ? m[0] : 0, on ? m[1] : 0, STEP, i === 0 && m[2]);
    if (copy.player.seenBy >= 0) seen += 1;
  }
  const caught = copy.over && copy.endReason === 'caught';
  const q = copy.player;
  const kicked = copy.kicks > run.kicks ? 3000 : (copy.drill.kick - run.drill.kick) * 900;
  return { seen, cost: (caught ? 1e6 : 0) + seen * 30 + q.suspicion * 900 + Math.hypot(q.x - aim.x, q.y - aim.y) - copy.banked * 0.5 - carrying(copy) * 0.4 - kicked };
}

/** The careful pilot's move [dx, dy, dash]: the unseen walk to its goal, else the best dash. */
export function carefulMove(run, greed = 3, lookahead = 40, toTheWire = false, dash = true) {
  const p = run.player;
  const aim = steerPoint(p, pilotGoal(run, greed, toTheWire), run);
  let best = MOVES[0];
  let bestCost = Infinity;
  let bestSeen = 0;
  for (const m of MOVES) {
    const t = tryMove(run, m, lookahead, aim);
    if (t.cost < bestCost) {
      bestCost = t.cost;
      bestSeen = t.seen;
      best = m;
    }
  }
  // A dash when every walk is seen, or when the best it can do is wait (loaded, only once it has
  // stood two seconds: it costs a bag).
  if (dash && (bestSeen > 0 || p.suspicion > 0 || (best === MOVES[0] && (!p.carry.length || run.loiter.t > 2))) && p.rest <= 0 && p.dash <= 0) {
    for (const m of MOVES.slice(1)) {
      const t = tryMove(run, [m[0], m[1], true], lookahead, aim);
      if (t.cost < bestCost - 40) {
        bestCost = t.cost;
        best = [m[0], m[1], true];
      }
    }
  }
  return best;
}

/** The rusher's move: straight at the best loot through the doors, cones ignored. */
export function rusherMove(run) {
  const p = run.player;
  const aim = steerPoint(p, pilotGoal(run, 99), run);
  const dx = aim.x - p.x;
  const dy = aim.y - p.y;
  return [Math.abs(dx) > 6 ? Math.sign(dx) : 0, Math.abs(dy) > 6 ? Math.sign(dy) : 0];
}
