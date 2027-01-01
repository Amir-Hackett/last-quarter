// One 60-second job, as plain data and rules (no drawing, no DOM): HALF moves by arrows/WASD,
// snatches cash and duffels, kicks the jammed vault drill, and throws the bags into the van.
// Torch and camera cones sweep and catch; patrol speed escalates through four named stages that
// change the floor; the run ends at 60 s or the moment HALF is caught.
import { CONE, coneRange, coneSees, torchOf, wallBlocks } from './guard-cones.js';
import { DRILL, FIELD, GUARDS, LOOT_SPOTS, PLAYER_START, SHUTTER, VAN, VAULT_DOOR, VAULT_SPOTS, WALKABLE, WALLS } from './bank-floor.js';
import { nextRandom, seedRandom } from './rng.js';

export const RUN_SECONDS = 60;
export const STEP = 1 / 60;

/**
 * Patrol speed: the one number the HUD shows as PATROL xN.NN. Every guard's walking and sweeping
 * speed is multiplied by it. It climbs 0.016 a second, plus alarm bumps (a jammed drill, the vault
 * opening, close calls, the response call at 45 s). Its stage is named from the number alone, and
 * each stage changes the floor: SUSPICIOUS torches on and PIKE arrives, ALARM cameras pan faster,
 * FULL RESPONSE brings SGT. RAINES and the loading-bay shutter starts to close.
 */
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

/** The loot: what it pays, how heavy it is (weight slows HALF and widens the rattle). */
export const LOOT = {
  cash: { value: 300, weight: 1 },
  duffel: { value: 700, weight: 2.5 },
  gold: { value: 1700, weight: 4 },
};
// radius: HALF's body for walls, hits and grabs, 0.35 of the drawn size (68 x 1.3 in draw-ink).
export const PLAYER = { radius: 31, speed: 250, slowPerWeight: 0.085, minSpeedShare: 0.4, rattlePerWeight: 6 };
export const UNDER_THE_BEAM = { reach: 52, multiplier: 2 };
// With the whole floor in view the player sees every beam coming, so a beam that catches them
// now takes 0.6-1.3 s to fill (was 0.2-0.5 s, shorter than a person's reaction): time to see the
// meter climb and break away.
export const SUSPICION = { fill: 1.0, drain: 1.3, closeCall: 0.3, response: 1.35 };
// The response is called at 45 s: the last quarter of the minute is the full response, and the
// call itself is a hard jump in the patrol speed so the last quarter is the tensest.
const ALARM = { jam: 0.04, vault: 0.15, closeCall: 0.035, responseAt: 45, response: 0.6 };
/**
 * No corner stays safe: when HALF keeps within `radius` of one spot for `warn` seconds (the van
 * aside), the nearest guard is told, a warning goes up over HALF, and that guard walks over to
 * look (a ? over the cap), sweeping the spot until `look` seconds have passed.
 */
export const LOITER = { radius: 80, warn: { QUIET: 10, SUSPICIOUS: 8, ALARM: 6, 'FULL RESPONSE': 3.5 }, look: 7, reach: 110 };
// A calm floor: at most six pieces out at once (three cash, one duffel, two gold bags once the
// vault opens; was up to ten). Taken loot comes back sooner, so the haul stays in its old range.
const CASH_ON_FLOOR = 3;
const DUFFELS_ON_FLOOR = 1;
const GOLD_IN_VAULT = 2;
const RESPAWN_SECONDS = 1.2;
const GOLD_RESPAWN_SECONDS = 7;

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

/** HALF's speed with this much weight on their back. */
export function carrySpeed(weight) {
  return PLAYER.speed * Math.max(PLAYER.minSpeedShare, 1 - PLAYER.slowPerWeight * weight);
}
/** The radius a cone can catch: HALF's body plus the rattle of every bag carried. */
export function rattleRadius(weight) {
  return PLAYER.radius + PLAYER.rattlePerWeight * weight;
}

/** How far the loading-bay shutter has come down (0 open, 1 sealed). */
export function shutterClosed(time) {
  return Math.max(0, Math.min(1, (time - SHUTTER.closeFrom) / (SHUTTER.closedAt - SHUTTER.closeFrom)));
}

/** Every wall standing now: the fixed ones, the vault door until it is open, the shutter as it closes. */
export function wallsOf(run) {
  const walls = run.drill.open ? WALLS.slice() : [...WALLS, VAULT_DOOR];
  const c = shutterClosed(run.time);
  if (c > 0) {
    const half = ((SHUTTER.bottom - SHUTTER.top) / 2) * c;
    walls.push({ x: SHUTTER.x, y: SHUTTER.top, w: SHUTTER.w, h: half });
    walls.push({ x: SHUTTER.x, y: SHUTTER.bottom - half, w: SHUTTER.w, h: half });
  }
  return walls;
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
    player: { x: PLAYER_START.x, y: PLAYER_START.y, facing: 0, walk: 0, moving: false, carry: [], weight: 0, suspicion: 0, peak: 0, seenBy: -1 },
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
  GUARDS.forEach((g, i) => {
    const start = g.route[0];
    const look = g.kind === 'camera' ? g.base : 0;
    run.guards.push({
      name: g.name, kind: g.kind, x: start.x, y: start.y, target: g.route.length > 1 ? 1 : 0,
      heading: look, look, phase: i * 1.7, active: g.joins === 0, arrive: g.joins === 0 ? 1 : 0, step: i,
    });
  });
  for (let i = 0; i < CASH_ON_FLOOR; i += 1) placeLoot(run, 'cash');
  for (let i = 0; i < DUFFELS_ON_FLOOR; i += 1) placeLoot(run, 'duffel');
  return run;
}

/** Where the drill jams, as shares of its bore: once about halfway, and in some runs once more late. */
function drillJams(rng) {
  const first = 0.42 + nextRandom(rng) * 0.16;
  const again = nextRandom(rng) < DRILL.secondJamChance;
  const late = 0.76 + nextRandom(rng) * 0.1;
  return again ? [first, late] : [first];
}

function placeLoot(run, kind) {
  const spots = kind === 'gold' ? VAULT_SPOTS : LOOT_SPOTS;
  const free = spots.filter((s) => !run.loot.some((l) => Math.hypot(l.x - s.x, l.y - s.y) < 40)
    && (kind === 'gold' || Math.hypot(run.player.x - s.x, run.player.y - s.y) > 120));
  if (free.length === 0) return;
  const spot = free[Math.floor(nextRandom(run.rng) * free.length)];
  run.loot.push({ id: run.nextLootId++, kind, x: spot.x, y: spot.y, value: LOOT[kind].value, weight: LOOT[kind].weight, age: 0 });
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

/**
 * Fairness: a guard who joins fades in over a second (ARRIVE_SECONDS) and sees nothing until fully
 * in view, so no one can catch HALF without having been on the screen for a second first.
 */
export const ARRIVE_SECONDS = 1;
/**
 * How far apart two guards keep, as the half-axes of an ellipse round each one's feet: a drawn
 * body's width across, and most of a body's height up and down (people stand tall on the plan, so
 * one a little behind another would merge with it).
 */
export const GUARD_GAP = { x: 64, y: 118 };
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
  pick.visit = { x: L.x, y: L.y, until: run.time + LOITER.look };
  L.t = 0;
  run.visits += 1;
  popup(run, p.x, p.y - 40, `${pick.name} IS COMING|YOU STOOD TOO LONG`, 'close');
}

function moveGuards(run, dt, walls) {
  const speedUp = run.patrol;
  run.guards.forEach((w, i) => {
    const def = GUARDS[i];
    if (!w.active) {
      if (run.patrol >= def.joins) w.active = true;
      else return;
    }
    w.arrive = Math.min(1, w.arrive + dt / ARRIVE_SECONDS);
    if (def.kind === 'camera') {
      // From ALARM on the cameras pan half as fast again.
      w.phase += def.rate * (run.patrol >= 1.55 ? 1.5 : 1) * speedUp * dt;
      w.look = def.base + def.amp * Math.sin(w.phase);
      w.heading = w.look;
      return;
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
    const goal = w.visit || def.route[w.target];
    const dx = goal.x - w.x;
    const dy = goal.y - w.y;
    const d = Math.hypot(dx, dy);
    if (w.visit && d <= LOITER.reach) {
      // There: stand and sweep the torch across the spot.
      w.heading = Math.atan2(dy, dx);
      w.phase += def.rate * speedUp * dt;
      w.look = w.heading + 0.5 * Math.sin(w.phase * 1.6);
      return;
    }
    w.step += dt * def.speed * speedUp * 0.06;
    const stepLen = def.speed * speedUp * dt;
    // Keep a body's width between guards: a step that would close on a guard earlier in the
    // list waits (the torch keeps sweeping). The first guard never waits, so none wait forever.
    const nx = w.x + (dx / (d || 1)) * Math.min(d, stepLen);
    const ny = w.y + (dy / (d || 1)) * Math.min(d, stepLen);
    const apart = (o, x, y) => ((o.x - x) / GUARD_GAP.x) ** 2 + ((o.y - y) / GUARD_GAP.y) ** 2;
    // Off the beat a guard yields to every other guard, and all of them yield to one standing to
    // look (a stand-off lasts no longer than the look).
    const blocked = run.guards.some((o, j) => j !== i && (j < i || w.offBeat || o.visit) && o.active && o.kind !== 'camera' && apart(o, nx, ny) < 1 && apart(o, nx, ny) < apart(o, w.x, w.y));
    if (blocked) {
      w.phase += def.rate * speedUp * dt;
      w.look = w.heading + def.amp * Math.sin(w.phase);
      return;
    }
    if (d <= stepLen && !w.visit) {
      w.x = goal.x;
      w.y = goal.y;
      w.target = (w.target + 1) % def.route.length;
      w.offBeat = false;
    } else {
      w.x += (dx / d) * stepLen;
      w.y += (dy / d) * stepLen;
    }
    // Off the beat (going to look, or walking back to it), a guard slides along walls.
    if (w.visit) w.offBeat = true;
    if (w.offBeat) pushOut(w, 26, walls);
    const want = Math.atan2(dy, dx);
    let turn = want - w.heading;
    while (turn > Math.PI) turn -= 2 * Math.PI;
    while (turn < -Math.PI) turn += 2 * Math.PI;
    w.heading += turn * Math.min(1, dt * 4 * speedUp);
    w.phase += def.rate * speedUp * dt;
    w.look = w.heading + def.amp * Math.sin(w.phase);
  });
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

function movePlayer(run, dx, dy, dt, walls) {
  const p = run.player;
  const len = Math.hypot(dx, dy);
  p.moving = len > 0;
  if (p.moving) {
    const speed = carrySpeed(p.weight);
    p.x += (dx / len) * speed * dt;
    p.y += (dy / len) * speed * dt;
    p.facing = Math.atan2(dy, dx);
    p.walk += speed * dt * 0.06;
  }
  pushOut(p, PLAYER.radius, walls);
  p.x = Math.max(FIELD.left + PLAYER.radius, Math.min(FIELD.right - PLAYER.radius, p.x));
  p.y = Math.max(WALKABLE.top, Math.min(WALKABLE.bottom, p.y));
}

function snatchLoot(run, events, walls) {
  const p = run.player;
  for (let i = run.loot.length - 1; i >= 0; i -= 1) {
    const l = run.loot[i];
    if (Math.hypot(l.x - p.x, l.y - p.y) > PLAYER.radius + 22) continue;
    const risky = nearBeam(run, l.x, l.y, rattleRadius(p.weight) + UNDER_THE_BEAM.reach, walls);
    const value = risky ? l.value * UNDER_THE_BEAM.multiplier : l.value;
    p.carry.push({ kind: l.kind, value });
    p.weight += l.weight;
    run.snatches += 1;
    if (risky) run.risky += 1;
    popup(run, l.x, l.y - 40, risky ? `+${dollars(value)}|UNDER THE BEAM x2` : `+${dollars(value)}|GRABBED`, risky ? 'risk' : 'gold');
    run.loot.splice(i, 1);
    run.respawns.push({ kind: l.kind, at: run.time + (l.kind === 'gold' ? GOLD_RESPAWN_SECONDS : RESPAWN_SECONDS) });
    run.shake = Math.max(run.shake, risky ? 0.35 : 0.15);
    events.value |= EV_SNATCH;
  }
}

/**
 * The vault drill: FULL keeps it running and it bores on its own timer, but once a run (twice in
 * some) it jams. HALF touches it to restart it at once; left alone, FULL gets it going again
 * after DRILL.selfRestart seconds. When it breaks through, the vault door opens, the alarm jumps,
 * and gold bags wait inside.
 */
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
    for (let i = 0; i < GOLD_IN_VAULT; i += 1) placeLoot(run, 'gold');
    popup(run, VAULT_DOOR.x - 60, VAULT_DOOR.y - 110, 'VAULT OPEN!', 'risk');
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
  const wasSeen = p.seenBy >= 0;
  p.seenBy = seenBy;
  if (seenBy >= 0) {
    if (!wasSeen) events.value |= EV_SPOTTED;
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

/**
 * Advance the run one fixed step with HALF pushed along (dx, dy) (each -1, 0 or 1). Returns the
 * events of the step as EV_* bits (for sound, shake and the screenshots' timing).
 */
export function stepRun(run, dx, dy, dt = STEP) {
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
  moveGuards(run, dt, walls);
  movePlayer(run, dx, dy, dt, walls);
  watchLoiter(run, dt);
  snatchLoot(run, events, walls);
  runDrill(run, dt, events);
  bankHaul(run, events);
  watchForHalf(run, dt, events, walls);
  for (let i = run.respawns.length - 1; i >= 0; i -= 1) {
    if (run.time >= run.respawns[i].at) {
      placeLoot(run, run.respawns[i].kind);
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
