// One 60-second job as data and rules (no drawing): move, dash, snatch, kick the drill, bank at
// the van. Cones catch; guards go to noises and chase; the run ends at 60 s or when caught.
import { CONE, coneRange, coneSees, torchOf, wallBlocks } from './guard-cones.js';
import { DRILL, FIELD, GRILLES, GUARDS, LOOT_SPOTS, PLAYER_START, VAN, WALKABLE, WALLS, nextWaypoint, roomAt } from './bank-floor.js';
import { nextRandom, seedRandom } from './rng.js';

export const RUN_SECONDS = 60;
export const STEP = 1 / 60;

// PATROL xN.NN multiplies every guard's pace; it climbs with time and alarm bumps, and each named
// stage adds a guard.
export const PATROL_CLIMB_PER_SECOND = 0.016;
export const PATROL_STAGES = [
  { name: 'QUIET', from: 0 },
  { name: 'SUSPICIOUS', from: 1.25 },
  { name: 'ALARM', from: 1.55 },
  { name: 'FULL RESPONSE', from: 1.85 },
];
export function patrolSpeed(elapsed, alarm) {
  return 1 + PATROL_CLIMB_PER_SECOND * elapsed + alarm;
}
export function patrolStage(patrol) {
  let stage = PATROL_STAGES[0];
  for (const s of PATROL_STAGES) if (patrol >= s.from) stage = s;
  return stage.name;
}

// The loot: pay, weight (slows and rattles), `back` s to respawn, `loud`: heard when taken.
export const LOOT = {
  cash: { value: 300, weight: 1, back: 3 },
  duffel: { value: 700, weight: 2, back: 6 },
  jewels: { value: 1100, weight: 1.5, back: 8, loud: true },
  painting: { value: 1500, weight: 3, back: 10 },
  gold: { value: 1700, weight: 3.5, back: 7 },
};
// radius: HALF's body for walls, hits and grabs. Empty-handed HALF is quick; loaded, slow.
export const PLAYER = { radius: 27, speed: 300, slowPerWeight: 0.085, minSpeedShare: 0.38, rattlePerWeight: 5 };
// The dash: `dist` px in `time` s, uncatchable; loaded it throws the top bag `throw` px back.
export const DASH = { dist: 170, time: 0.16, rest: 1.1, loadedRest: 0.3, throw: 90 };
/** Who hears a noise: guards within `hear` px (from ALARM, the two nearest, anywhere, running). */
export const NOISE = { hear: 330, look: 4, run: 1.7 };
/** A guard who sees HALF starts back for `startle` s, then runs at them at `chase` x their walk. */
export const CHASE = { startle: 0.3, chase: 1.45 };
export const UNDER_THE_BEAM = { reach: 52, multiplier: 2 };
// A beam takes most of a second to fill the meter: time to see it climb and break away.
export const SUSPICION = { fill: 0.8, drain: 1.3, closeCall: 0.3, response: 1.35 };
// The response is called at 45 s, a hard jump in patrol speed.
const ALARM = { jam: 0.04, vault: 0.15, closeCall: 0.035, responseAt: 45, response: 0.6 };
// No corner stays safe: HALF within `radius` of one spot for `warn` s sends the nearest guard.
export const LOITER = { radius: 80, warn: { QUIET: 10, SUSPICIOUS: 8, ALARM: 6, 'FULL RESPONSE': 3.5 }, look: 7, reach: 110 };

export const EV_SNATCH = 1;
export const EV_BANK = 2;
export const EV_CLOSE_CALL = 4;
export const EV_CAUGHT = 8;
export const EV_TIME_UP = 16;
export const EV_VAULT = 32;
export const EV_STAGE = 64;
export const EV_KICK = 128;
export const EV_SPOTTED = 256;
export const EV_JAM = 512;
export const EV_DASH = 1024;
/** A dash that went through a beam (the frame holds a moment). */
export const EV_DASH_BEAM = 2048;
export const EV_NOISE = 4096;
export const EV_POCKET = 8192;

/** HALF's speed with this much weight on their back. */
export function carrySpeed(weight) {
  return PLAYER.speed * Math.max(PLAYER.minSpeedShare, 1 - PLAYER.slowPerWeight * weight);
}
/** The radius a cone can catch: HALF's body plus the rattle of every bag carried. */
export function rattleRadius(weight) {
  return PLAYER.radius + PLAYER.rattlePerWeight * weight;
}

const OPEN_WALLS = WALLS;
const SHUT_WALLS = [...WALLS, ...GRILLES];
/** Every wall standing now: the fixed ones, and the vault's grilles until the drill opens them. */
export function wallsOf(run) {
  return run.drill.open ? OPEN_WALLS : SHUT_WALLS;
}

/** A fresh run from a seed. Everything that happens next follows from the seed and the inputs. */
export function createRun(seed) {
  const rngTmp = seedRandom(seed);
  const run = {
    seed,
    rng: rngTmp,
    time: 0,
    over: false,
    endReason: '',
    caughtBy: '',
    alarm: 0,
    responseCalled: false,
    patrol: 1,
    stage: 'QUIET',
    stageReached: 'QUIET',
    // dash: time left in a dash; rest: the wait before the next; trail: its last positions.
    player: { x: PLAYER_START.x, y: PLAYER_START.y, facing: 0, face: 0, walk: 0, moving: false, carry: [], weight: 0, suspicion: 0, peak: 0, seenBy: -1, dash: 0, dx: 1, dy: 0, rest: 0, trail: [] },
    dashes: 0,
    dropped: 0,
    pocketed: 0,
    noises: 0,
    loiter: { x: PLAYER_START.x, y: PLAYER_START.y, t: 0 },
    visits: 0,
    guards: [],
    loot: [],
    respawns: [],
    drill: { progress: 0, jammed: false, kick: 0, stuck: 0, jamCount: 0, jams: drillJams(rngTmp), open: false, openedAt: 0 },
    banked: 0,
    snatches: 0,
    risky: 0,
    closeCalls: 0,
    kicks: 0,
    lost: 0,
    popups: [],
    nextLootId: 1,
    shake: 0,
    flash: 0,
  };
  run.rng = rngTmp;
  // The seed sets where on its beat each guard starts, the camera's swing, and which places start
  // filled (the rest fill within a few seconds).
  GUARDS.forEach((g, i) => {
    const k = Math.floor(nextRandom(rngTmp) * g.route.length);
    const a = g.route[k];
    const b = g.route[(k + 1) % g.route.length];
    const u = nextRandom(rngTmp);
    const look = g.kind === 'camera' ? g.base : Math.atan2(b.y - a.y, b.x - a.x);
    run.guards.push({
      name: g.name, kind: g.kind, x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, target: (k + 1) % g.route.length,
      heading: look, look, phase: nextRandom(rngTmp) * 6, active: g.joins === 0, arrive: g.joins === 0 ? 1 : 0, step: i,
    });
  });
  LOOT_SPOTS.forEach((s, i) => {
    if (s.kind === 'gold') return;
    if (nextRandom(rngTmp) < 0.75) placeLoot(run, i);
    else run.respawns.push({ spot: i, at: 1 + nextRandom(rngTmp) * 6 });
  });
  return run;
}

/** Where the drill jams, as shares of its bore: once about halfway, and in some runs once more late. */
function drillJams(rng) {
  const first = 0.42 + nextRandom(rng) * 0.16;
  const again = nextRandom(rng) < DRILL.secondJamChance;
  const late = 0.76 + nextRandom(rng) * 0.1;
  return again ? [first, late] : [first];
}

/** Put the piece for place `i` back (after a beat, if HALF is standing on it). */
function placeLoot(run, i) {
  const s = LOOT_SPOTS[i];
  if (Math.hypot(run.player.x - s.x, run.player.y - s.y) < 90) {
    run.respawns.push({ spot: i, at: run.time + 1 });
    return;
  }
  run.loot.push({ id: run.nextLootId++, spot: i, kind: s.kind, x: s.x, y: s.y, value: LOOT[s.kind].value, weight: LOOT[s.kind].weight, age: 0 });
}

/** The top bag flies back in a dash and lands, heard; the first guard there pockets it. */
function dropBag(run, events, walls) {
  const p = run.player;
  const bag = p.carry.pop();
  p.weight = Math.max(0, p.weight - LOOT[bag.kind].weight);
  const land = { x: p.x - p.dx * DASH.throw, y: p.y - p.dy * DASH.throw };
  pushOut(land, 20, walls);
  land.x = Math.max(30, Math.min(FIELD.right - 30, land.x));
  land.y = Math.max(WALKABLE.top, Math.min(WALKABLE.bottom, land.y));
  run.loot.push({ id: run.nextLootId++, spot: -1, kind: bag.kind, x: land.x, y: land.y, value: bag.value, weight: LOOT[bag.kind].weight, age: 0, from: { x: p.x, y: p.y }, dropped: true });
  run.dropped += 1;
  noise(run, land.x, land.y, events, run.loot[run.loot.length - 1].id);
}

/** A noise: guards who hear it go to look (`bag`: a dropped bag's id, to pocket). */
function noise(run, x, y, events, bag = 0) {
  run.noises += 1;
  events.value |= EV_NOISE;
  const guards = run.guards.filter((g) => canSee(g) && g.kind !== 'camera').map((g) => ({ g, d: Math.hypot(g.x - x, g.y - y) })).sort((a, b) => a.d - b.d);
  const loud = run.patrol >= 1.55;
  const go = loud ? guards.slice(0, 2) : guards.filter((o) => o.d < NOISE.hear);
  for (const [k, { g, d }] of go.entries()) {
    // The nearest goes for the bag; the rest stop short on their own side.
    const off = k ? 80 / (d || 1) : 0;
    g.visit = { x: x + (g.x - x) * off, y: y + (g.y - y) * off, until: run.time + NOISE.look + d / 200, run: loud, bag: k ? 0 : bag };
    g.look = Math.atan2(y - g.y, x - g.x);
  }
  if (go.length) popup(run, x, y - 60, `${go[0].g.name}${go.length > 1 ? ' +' + (go.length - 1) : ''} HEARD IT`, 'hear');
}

/** $1,200 style. */
export function dollars(n) {
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

/** A floating message; a '|' splits it into a big first line and a smaller second. */
function popup(run, x, y, text, tone) {
  run.popups.push({ x, y, text, tone, age: 0 });
}

function carriedValue(player) {
  return player.carry.reduce((sum, c) => sum + c.value, 0);
}

// A joining guard fades in over ARRIVE_SECONDS and sees nothing until fully in.
export const ARRIVE_SECONDS = 1;
// How far apart guards keep: half-axes of an ellipse round the feet.
export const GUARD_GAP = { x: 54, y: 100 };
export function canSee(guard) {
  return guard.active && guard.arrive >= 1;
}

/** True when any watching cone reaches (x,y) within `pr`: HALF is snatching under one. */
function nearBeam(run, x, y, pr, walls) {
  return run.guards.some((g) => canSee(g) && coneSees(torchOf(g), coneRange(run.patrol, g.kind), x, y, pr, walls));
}

/** HALF standing too long in one spot sends the nearest guard to look (see LOITER). */
function watchLoiter(run, dt) {
  const p = run.player;
  const L = run.loiter;
  // The van is a refuge until the full response; after that, nowhere is.
  const refuge = run.stage !== 'FULL RESPONSE' && Math.hypot(p.x - VAN.x, p.y - VAN.y) < VAN.r + 40;
  if (Math.hypot(p.x - L.x, p.y - L.y) > LOITER.radius || refuge) {
    L.x = p.x;
    L.y = p.y;
    L.t = 0;
    return;
  }
  L.t += dt;
  // The guards grow less patient as the patrol stage climbs.
  if (L.t < LOITER.warn[run.stage] || run.guards.some((g) => g.visit)) return;
  let pick = null;
  let best = Infinity;
  for (const g of run.guards) {
    if (!canSee(g) || g.kind === 'camera') continue;
    const d = Math.hypot(g.x - L.x, g.y - L.y);
    if (d < best) {
      best = d;
      pick = g;
    }
  }
  if (!pick) return;
  pick.visit = { x: L.x, y: L.y, until: run.time + LOITER.look + best / 80, loiter: true, bag: 0 };
  L.t = 0;
  run.visits += 1;
  popup(run, p.x, p.y - 40, `${pick.name} IS COMING|YOU STOOD TOO LONG`, 'close');
}

function moveGuards(run, dt, walls, events) {
  const speedUp = run.patrol;
  run.guards.forEach((w, i) => {
    const def = GUARDS[i];
    if (!w.active) {
      // Joining, but not on top of another guard.
      if (run.patrol < def.joins || run.guards.some((o) => o.active && o.kind !== 'camera' && ((o.x - w.x) / GUARD_GAP.x) ** 2 + ((o.y - w.y) / GUARD_GAP.y) ** 2 < 1.2)) return;
      w.active = true;
    }
    w.arrive = Math.min(1, w.arrive + dt / ARRIVE_SECONDS);
    if (def.kind === 'camera') {
      // From ALARM on the cameras pan half as fast again.
      w.phase += def.rate * (run.patrol >= 1.55 ? 1.5 : 1) * speedUp * dt;
      w.look = def.base + def.amp * Math.sin(w.phase);
      w.heading = w.look;
      return;
    }
    const p = run.player;
    if (w.chase) {
      // Seen: start back a moment, torch on HALF, then run at them while the beam holds.
      w.chase.t += dt;
      w.look = Math.atan2(p.y - w.y, p.x - w.x);
      if (run.player.seenBy !== i) {
        w.visit = { x: w.chase.x, y: w.chase.y, until: run.time + 2.5, run: true, bag: 0 };
        w.chase = null;
      } else {
        w.chase.x = p.x;
        w.chase.y = p.y;
        if (w.chase.t < CHASE.startle) return;
      }
    }
    if (w.visit && run.time >= w.visit.until) {
      // Back to the beat by its nearest point.
      w.visit = null;
      let near = Infinity;
      def.route.forEach((q, k) => {
        const e = Math.hypot(q.x - w.x, q.y - w.y);
        if (e < near) {
          near = e;
          w.target = k;
        }
      });
    }
    const aim = w.chase || w.visit || def.route[w.target];
    if (w.visit && w.visit.bag) {
      const bag = run.loot.find((l) => l.id === w.visit.bag);
      if (!bag) w.visit.bag = 0;
      else if (Math.hypot(bag.x - w.x, bag.y - w.y) < 30 && bag.age > 0.35) {
        // First there: the money goes inside the coat, gone.
        run.loot.splice(run.loot.indexOf(bag), 1);
        run.pocketed += bag.value;
        popup(run, w.x, w.y - 60, `${w.name} POCKETS IT|-${dollars(bag.value)}`, 'hear');
        events.value |= EV_POCKET;
        w.visit.bag = 0;
        w.visit.until = Math.min(w.visit.until, run.time + 1.5);
      }
    }
    const goal = nextWaypoint(w, aim, run.drill.open);
    const dx = goal.x - w.x;
    const dy = goal.y - w.y;
    const d = Math.hypot(dx, dy);
    const reach = w.chase ? 30 : w.visit ? (w.visit.bag ? 4 : w.visit.loiter ? LOITER.reach : 50) : 0;
    if ((w.visit || w.chase) && goal === aim && d <= reach) {
      // There: stand and sweep the torch across the spot.
      w.heading = Math.atan2(dy, dx);
      w.phase += def.rate * speedUp * dt;
      if (!w.chase) w.look = w.heading + 0.5 * Math.sin(w.phase * 1.6);
      return;
    }
    const pace = w.chase ? CHASE.chase : w.visit && w.visit.run ? NOISE.run : 1;
    const ox = w.x;
    const oy = w.y;
    const stepLen = def.speed * speedUp * pace * dt;
    // A step that would close on a guard earlier in the list waits.
    const nx = w.x + (dx / (d || 1)) * Math.min(d, stepLen);
    const ny = w.y + (dy / (d || 1)) * Math.min(d, stepLen);
    const apart = (o, x, y) => ((o.x - x) / GUARD_GAP.x) ** 2 + ((o.y - y) / GUARD_GAP.y) ** 2;
    const blocked = run.guards.some((o, j) => j !== i && o.active && o.kind !== 'camera' && apart(o, nx, ny) < 1 && apart(o, nx, ny) < apart(o, w.x, w.y));
    // Kept waiting 0.6 s, a guard gives up the look or turns back; boxed in 1.5 s, he sidesteps.
    w.wait = blocked ? (w.wait || 0) + dt : 0;
    w.jam = blocked ? (w.jam || 0) + dt : 0;
    if (w.wait > 0.6 && !w.chase) {
      w.wait = 0;
      if (w.visit) w.visit.until = run.time;
      else w.target = (w.target + def.route.length - 1) % def.route.length;
    }
    if (blocked && w.jam < 1.5) {
      w.phase += def.rate * speedUp * dt;
      if (!w.visit && !w.chase) w.look = w.heading + def.amp * Math.sin(w.phase);
      return;
    }
    if (blocked) {
      // Boxed in: step across the way, away from the nearest guard (or the other way), if clear.
      const others = run.guards.filter((q, j) => j !== i && q.active && q.kind !== 'camera');
      const o = others.sort((q, r) => apart(q, w.x, w.y) - apart(r, w.x, w.y))[0];
      const sx = -dy / (d || 1);
      const sy = dx / (d || 1);
      const s0 = (o.x - w.x) * sx + (o.y - w.y) * sy > 0 ? -1 : 1;
      const s = [s0, -s0].find((k) => !others.some((q) => apart(q, w.x + sx * k * stepLen, w.y + sy * k * stepLen) < Math.min(1, apart(q, w.x, w.y))));
      if (s) {
        w.x += sx * s * stepLen;
        w.y += sy * s * stepLen;
        w.offBeat = true;
      }
    } else if (d <= stepLen) {
      w.x = goal.x;
      w.y = goal.y;
      if (!w.visit && !w.chase && goal === aim) {
        w.target = (w.target + 1) % def.route.length;
        w.offBeat = false;
      }
    } else {
      w.x += (dx / d) * stepLen;
      w.y += (dy / d) * stepLen;
    }
    // Off the beat (going to look, or walking back to it), a guard slides along walls.
    if (w.visit || w.chase) w.offBeat = true;
    if (w.offBeat) pushOut(w, 22, walls);
    // The legs follow the ground actually covered (for the drawing).
    w.step += Math.hypot(w.x - ox, w.y - oy) * 0.06;
    w.heading = turnTo(w.heading, Math.atan2(dy, dx), dt * 6 * speedUp);
    // The feet come round after the shoulders (for the drawing).
    w.feet = turnTo(w.feet ?? w.heading, w.heading, dt * 4 * speedUp);
    w.phase += def.rate * speedUp * dt;
    // Going to a noise the torch stays on the spot; on the beat it sweeps about the way ahead.
    if (w.chase) return;
    if (w.visit && !w.visit.loiter) w.look = Math.atan2(w.visit.y - w.y, w.visit.x - w.x) + 0.3 * Math.sin(w.phase * 1.6);
    else w.look = w.heading + def.amp * Math.sin(w.phase);
  });
}

/** Angle `a` turned toward `b` by the share `k` of the way (the short way round). */
function turnTo(a, b, k) {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return a + d * Math.min(1, k);
}

/** Push a body of radius r at p out of every wall it overlaps. */
function pushOut(p, r, walls) {
  for (const w of walls) {
    if (w.w !== undefined) {
      const cx = Math.max(w.x, Math.min(w.x + w.w, p.x));
      const cy = Math.max(w.y, Math.min(w.y + w.h, p.y));
      const ox = p.x - cx;
      const oy = p.y - cy;
      const d = Math.hypot(ox, oy);
      if (d >= r) continue;
      if (d > 0) {
        p.x = cx + (ox / d) * r;
        p.y = cy + (oy / d) * r;
      } else {
        // Centre inside the rectangle (a closing shutter): out by the nearest side.
        const out = [[w.x - r - p.x, 0], [w.x + w.w + r - p.x, 0], [0, w.y - r - p.y], [0, w.y + w.h + r - p.y]];
        out.sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]));
        p.x += out[0][0];
        p.y += out[0][1];
      }
      continue;
    }
    const ox = p.x - w.x;
    const oy = p.y - w.y;
    const d = Math.hypot(ox, oy);
    const min = w.r + r;
    if (d < min && d > 0) {
      p.x = w.x + (ox / d) * min;
      p.y = w.y + (oy / d) * min;
    }
  }
}

function movePlayer(run, dx, dy, dt, walls, dash, events) {
  const p = run.player;
  const len = Math.hypot(dx, dy);
  p.rest = Math.max(0, p.rest - dt);
  if (dash && p.dash <= 0 && p.rest <= 0) {
    // The dash goes the way of the push (or the way HALF faces), at once.
    if (len > 0) {
      p.dx = dx / len;
      p.dy = dy / len;
    } else {
      p.dx = Math.cos(p.facing);
      p.dy = Math.sin(p.facing);
    }
    p.dash = DASH.time;
    p.rest = p.carry.length ? DASH.loadedRest : DASH.rest;
    p.trail = [];
    run.dashes += 1;
    run.shake = Math.max(run.shake, 0.3);
    events.value |= EV_DASH;
    if (p.carry.length) dropBag(run, events, walls);
  }
  const vx0 = p.x;
  const vy0 = p.y;
  // Dashing this step (the landing frame included): uncatchable, no grabs.
  p.dashing = p.dash > 0;
  if (p.dashing) {
    const s = Math.min(dt, p.dash);
    p.dash -= dt;
    p.x += p.dx * (DASH.dist / DASH.time) * s;
    p.y += p.dy * (DASH.dist / DASH.time) * s;
    p.trail.push([p.x, p.y]);
    p.facing = Math.atan2(p.dy, p.dx);
    p.moving = true;
    // For the drawing: a short skid to land on.
    if (p.dash <= 0) p.skid = 0.15;
    // Through a beam: the frame holds a moment.
    if (nearBeam(run, p.x, p.y, PLAYER.radius, walls) && !p.thru) {
      p.thru = true;
      events.value |= EV_DASH_BEAM;
    }
  } else {
    p.thru = false;
    p.skid = Math.max(0, (p.skid || 0) - dt);
    if (p.trail.length) p.trail.shift();
    p.moving = len > 0;
    if (p.moving) {
      const speed = carrySpeed(p.weight);
      p.x += (dx / len) * speed * dt;
      p.y += (dy / len) * speed * dt;
      p.facing = Math.atan2(dy, dx);
    }
  }
  // For the drawing only: the body turns in about a tenth of a second; the bags follow late.
  p.face = turnTo(p.face, p.facing, dt * 14);
  p.back = turnTo(p.back ?? p.face, p.face, dt * 5);
  pushOut(p, PLAYER.radius, walls);
  p.x = Math.max(FIELD.left + PLAYER.radius, Math.min(FIELD.right - PLAYER.radius, p.x));
  p.y = Math.max(WALKABLE.top, Math.min(WALKABLE.bottom, p.y));
  // The legs follow the ground actually covered (for the drawing).
  if (p.dash <= 0) p.walk += Math.hypot(p.x - vx0, p.y - vy0) * 0.045;
}

function snatchLoot(run, events, walls) {
  const p = run.player;
  for (let i = run.loot.length - 1; i >= 0; i -= 1) {
    const l = run.loot[i];
    if (Math.hypot(l.x - p.x, l.y - p.y) > PLAYER.radius + 24 || (l.dropped && l.age < 0.35) || p.dashing) continue;
    // A bag picked up again is worth what it was; the beam doubles only a fresh grab.
    const risky = !l.dropped && nearBeam(run, l.x, l.y, rattleRadius(p.weight) + UNDER_THE_BEAM.reach, walls);
    const value = risky ? l.value * UNDER_THE_BEAM.multiplier : l.value;
    p.carry.push({ kind: l.kind, value });
    p.weight += l.weight;
    run.snatches += 1;
    if (risky) run.risky += 1;
    const loud = LOOT[l.kind].loud;
    popup(run, l.x, l.y - 40, `+${dollars(value)}|${risky ? 'UNDER THE BEAM x2' : l.dropped ? 'GOT IT BACK' : loud ? 'GLASS BROKEN!' : 'GRABBED'}`, risky ? 'risk' : 'gold');
    run.loot.splice(i, 1);
    if (l.spot >= 0) run.respawns.push({ spot: l.spot, at: run.time + LOOT[l.kind].back * (0.7 + nextRandom(run.rng) * 0.6) });
    run.shake = Math.max(run.shake, risky || loud ? 0.35 : 0.15);
    events.value |= EV_SNATCH;
    if (loud) noise(run, l.x, l.y, events);
  }
}

/** The drill bores, jams once (some runs twice), restarts at HALF's touch; through, the vault opens. */
function runDrill(run, dt, events) {
  const d = run.drill;
  const p = run.player;
  if (d.open) return;
  if (d.jammed) {
    d.stuck += dt;
    if (Math.hypot(DRILL.x - p.x, DRILL.y - p.y) <= DRILL.kickRadius + PLAYER.radius) {
      d.kick += dt;
      events.value |= EV_KICK;
    } else d.kick = Math.max(0, d.kick - dt);
    // A second, late jam clears itself quicker: one jam is tension, two long ones are a chore.
    if (d.kick >= DRILL.kickSeconds || d.stuck >= (d.jamCount > 1 ? DRILL.lateRestart : DRILL.selfRestart)) {
      if (d.kick >= DRILL.kickSeconds) run.kicks += 1;
      d.jammed = false;
      d.kick = 0;
      d.stuck = 0;
      popup(run, DRILL.x, DRILL.y, 'DRILL RUNNING', 'drill');
    }
    return;
  }
  d.progress = Math.min(1, d.progress + dt / DRILL.runSeconds);
  if (d.jams.length > 0 && d.progress >= d.jams[0]) {
    d.jams.shift();
    d.jammed = true;
    d.kick = 0;
    d.stuck = 0;
    d.jamCount += 1;
    run.alarm += ALARM.jam;
    events.value |= EV_JAM;
    return;
  }
  if (d.progress >= 1) {
    d.open = true;
    d.openedAt = run.time;
    run.alarm += ALARM.vault;
    LOOT_SPOTS.forEach((s, i) => {
      if (s.kind === 'gold') placeLoot(run, i);
    });
    popup(run, 1140, 330, 'VAULT OPEN!', 'risk');
    run.shake = 0.6;
    run.flash = 0.5;
    events.value |= EV_VAULT;
  }
}

function bankHaul(run, events) {
  const p = run.player;
  if (p.carry.length === 0 || Math.hypot(p.x - VAN.x, p.y - VAN.y) > VAN.r) return;
  const value = carriedValue(p);
  run.banked += value;
  popup(run, VAN.x + 60, VAN.y - 90, `+${dollars(value)}|IN THE VAN`, 'bank');
  p.carry = [];
  p.weight = 0;
  run.flash = Math.max(run.flash, 0.3);
  events.value |= EV_BANK;
}

function watchForHalf(run, dt, events, walls) {
  const p = run.player;
  const pr = rattleRadius(p.weight);
  let seenBy = -1;
  let closest = Infinity;
  let range = CONE.range;
  run.guards.forEach((w, i) => {
    const r = coneRange(run.patrol, w.kind);
    const torch = torchOf(w);
    if (!canSee(w) || !coneSees(torch, r, p.x, p.y, pr, walls)) return;
    const d = Math.hypot(p.x - torch.x, p.y - torch.y);
    if (d < closest) {
      closest = d;
      seenBy = i;
      range = r;
    }
  });
  // Mid-dash HALF cannot be caught: the beam goes right through.
  if (p.dashing) seenBy = -1;
  const wasSeen = p.seenBy >= 0;
  p.seenBy = seenBy;
  if (seenBy >= 0) {
    if (!wasSeen) events.value |= EV_SPOTTED;
    const g = run.guards[seenBy];
    if (g.kind !== 'camera' && !g.chase) g.chase = { t: 0, x: p.x, y: p.y };
    const near = 1 - Math.min(1, closest / range);
    // Once the response is called (45 s) the guards are sharper: the meter fills faster.
    p.suspicion += dt * SUSPICION.fill * (0.75 + near) * (run.responseCalled ? SUSPICION.response : 1);
    p.peak = Math.max(p.peak, p.suspicion);
    if (p.suspicion >= 1) {
      p.suspicion = 1;
      run.caughtBy = run.guards[seenBy].name;
      endRun(run, 'caught');
      run.shake = 1;
      run.flash = 1;
      events.value |= EV_CAUGHT;
    }
    return;
  }
  p.suspicion = Math.max(0, p.suspicion - dt * SUSPICION.drain);
  if (p.suspicion === 0 && p.peak >= SUSPICION.closeCall) {
    run.closeCalls += 1;
    run.alarm += ALARM.closeCall;
    popup(run, p.x, p.y - 40, 'CLOSE CALL!', 'close');
    events.value |= EV_CLOSE_CALL;
  }
  if (p.suspicion === 0) p.peak = 0;
}

function endRun(run, reason) {
  run.over = true;
  run.endReason = reason;
  run.lost = carriedValue(run.player);
}

/** One fixed step, HALF pushed (dx, dy), dashing if `dash`. Returns EV_* bits. */
export function stepRun(run, dx, dy, dt = STEP, dash = false) {
  const events = { value: 0 };
  if (run.over) return 0;
  run.time += dt;
  if (!run.responseCalled && run.time >= ALARM.responseAt) {
    run.responseCalled = true;
    run.alarm += ALARM.response;
  }
  run.patrol = patrolSpeed(run.time, run.alarm);
  const stage = patrolStage(run.patrol);
  if (stage !== run.stage) {
    run.stage = stage;
    run.stageReached = stage;
    popup(run, 640, 250, stage, 'stage');
    events.value |= EV_STAGE;
  }
  const walls = wallsOf(run);
  moveGuards(run, dt, walls, events);
  movePlayer(run, dx, dy, dt, walls, dash, events);
  watchLoiter(run, dt);
  snatchLoot(run, events, walls);
  runDrill(run, dt, events);
  bankHaul(run, events);
  watchForHalf(run, dt, events, walls);
  for (let i = run.respawns.length - 1; i >= 0; i -= 1) {
    if (run.time >= run.respawns[i].at) {
      placeLoot(run, run.respawns[i].spot);
      run.respawns.splice(i, 1);
    }
  }
  for (const l of run.loot) l.age += dt;
  for (const pp of run.popups) pp.age += dt;
  run.popups = run.popups.filter((pp) => pp.age < 1.6);
  run.shake = Math.max(0, run.shake - dt * 2.5);
  run.flash = Math.max(0, run.flash - dt * 2.2);
  if (!run.over && run.time >= RUN_SECONDS) {
    run.time = RUN_SECONDS;
    endRun(run, 'time');
    events.value |= EV_TIME_UP;
  }
  // The HUD's number is always the formula on the state as it now stands.
  run.patrol = patrolSpeed(run.time, run.alarm);
  return events.value;
}

/** Seconds left on the 60-second clock. */
export function secondsLeft(run) {
  return Math.max(0, RUN_SECONDS - run.time);
}

/** The haul being carried, not yet banked. */
export function carrying(run) {
  return carriedValue(run.player);
}

/** The rank a banked haul earns on the game-over screen. */
export function rankFor(banked) {
  if (banked >= 8000) return 'MASTER THIEF';
  if (banked >= 5500) return 'VAULT CRACKER';
  if (banked >= 3500) return 'PROFESSIONAL';
  if (banked >= 1800) return 'SMASH AND GRAB';
  if (banked > 0) return 'PICKPOCKET';
  return 'EMPTY-HANDED';
}

export { CONE, wallBlocks };
