// One 60-second job, as plain data and rules (no drawing, no DOM): Pip moves by arrows/WASD,
// snatches honey, chews open the Royal Jelly, and banks the haul at the crack. Warden beams sweep
// and catch; the patrol speed escalates; the run ends at 60 s or the moment Pip is caught.
import { CONE, coneRange, coneSees, wallBlocks } from './guard-cones.js';
import { EXIT, FIELD, JELLY_CELL, LOOT_SPOTS, PLAYER_START, WARDENS, WAX_PILLARS } from './hive-map.js';
import { nextRandom, seedRandom } from './rng.js';

export const RUN_SECONDS = 60;
export const STEP = 1 / 60;

/**
 * Patrol speed: the one number the HUD shows as PATROL xN.NN. Every warden's flying and sweeping
 * speed is multiplied by it. It climbs 0.016 a second, plus alarm bumps (cracking the jelly,
 * close calls, the SWARM horn at 50 s). Its stage is named from the number alone.
 */
export const PATROL_CLIMB_PER_SECOND = 0.016;
export const PATROL_STAGES = [
  { name: 'HUM', from: 0 },
  { name: 'BUZZ', from: 1.25 },
  { name: 'STIR', from: 1.55 },
  { name: 'SWARM', from: 1.85 },
];
export function patrolSpeed(elapsed, alarm) {
  return 1 + PATROL_CLIMB_PER_SECOND * elapsed + alarm;
}
export function patrolStage(patrol) {
  let stage = PATROL_STAGES[0];
  for (const s of PATROL_STAGES) if (patrol >= s.from) stage = s;
  return stage.name;
}

/** The loot: what it pays, how heavy it is (weight slows Pip and grows the glow). */
export const LOOT = {
  drop: { value: 100, weight: 1 },
  comb: { value: 350, weight: 2.5 },
  jelly: { value: 1500, weight: 4 },
};
export const PLAYER = { radius: 18, speed: 255, slowPerWeight: 0.085, minSpeedShare: 0.4, glowPerWeight: 6 };
export const UNDER_THE_BEAM = { reach: 52, multiplier: 2 };
export const SUSPICION = { fill: 3.4, drain: 1.3, closeCall: 0.3 };
const ALARM = { jelly: 0.2, closeCall: 0.035, swarmAt: 50, swarm: 0.15 };
const DROPS_ON_FIELD = 6;
const COMBS_ON_FIELD = 2;
const RESPAWN_SECONDS = 2.2;

export const EV_SNATCH = 1;
export const EV_BANK = 2;
export const EV_CLOSE_CALL = 4;
export const EV_CAUGHT = 8;
export const EV_TIME_UP = 16;
export const EV_CRACK = 32;
export const EV_STAGE = 64;
export const EV_CHEW = 128;
export const EV_SPOTTED = 256;

/** Pip's speed with this much weight on their back. */
export function carrySpeed(weight) {
  return PLAYER.speed * Math.max(PLAYER.minSpeedShare, 1 - PLAYER.slowPerWeight * weight);
}
/** The radius a beam can catch: Pip's body plus the glow of everything carried. */
export function glowRadius(weight) {
  return PLAYER.radius + PLAYER.glowPerWeight * weight;
}

/** A fresh run from a seed. Everything that happens next follows from the seed and the inputs. */
export function createRun(seed) {
  const run = {
    seed,
    rng: seedRandom(seed),
    time: 0,
    over: false,
    endReason: '',
    caughtBy: '',
    alarm: 0,
    swarmSounded: false,
    patrol: 1,
    stage: 'HUM',
    stageReached: 'HUM',
    player: { x: PLAYER_START.x, y: PLAYER_START.y, facing: 0, walk: 0, moving: false, carry: [], weight: 0, suspicion: 0, peak: 0, seenBy: -1 },
    wardens: [],
    loot: [],
    respawns: [],
    jelly: { x: JELLY_CELL.x, y: JELLY_CELL.y, chew: 0, ready: true, refill: 0 },
    banked: 0,
    snatches: 0,
    risky: 0,
    closeCalls: 0,
    jellies: 0,
    lost: 0,
    popups: [],
    nextLootId: 1,
    shake: 0,
    flash: 0,
  };
  WARDENS.forEach((w, i) => {
    const start = w.route[0];
    run.wardens.push({
      name: w.name, kind: w.kind, x: start.x, y: start.y, target: w.route.length > 1 ? 1 : 0,
      heading: w.kind === 'sentry' ? Math.PI : 0, look: w.kind === 'sentry' ? Math.PI : 0,
      phase: i * 1.7, active: w.joins === 0, arrive: w.joins === 0 ? 1 : 0, flap: i,
    });
  });
  for (let i = 0; i < DROPS_ON_FIELD; i += 1) placeLoot(run, 'drop');
  for (let i = 0; i < COMBS_ON_FIELD; i += 1) placeLoot(run, 'comb');
  return run;
}

function placeLoot(run, kind) {
  const free = LOOT_SPOTS.filter((s) => !run.loot.some((l) => Math.hypot(l.x - s.x, l.y - s.y) < 40)
    && Math.hypot(run.player.x - s.x, run.player.y - s.y) > 120);
  if (free.length === 0) return;
  const spot = free[Math.floor(nextRandom(run.rng) * free.length)];
  run.loot.push({ id: run.nextLootId++, kind, x: spot.x, y: spot.y, value: LOOT[kind].value, weight: LOOT[kind].weight, age: 0 });
}

function popup(run, x, y, text, tone) {
  run.popups.push({ x, y, text, tone, age: 0 });
}

function carriedValue(player) {
  return player.carry.reduce((sum, c) => sum + c.value, 0);
}

/** How close any active beam comes to (x,y), within `pr`: true when Pip is snatching under one. */
function nearBeam(run, x, y, pr) {
  const range = coneRange(run.patrol);
  return run.wardens.some((w) => w.active && coneSees(w, range, x, y, pr, WAX_PILLARS));
}

function moveWardens(run, dt) {
  const speedUp = run.patrol;
  run.wardens.forEach((w, i) => {
    const def = WARDENS[i];
    if (!w.active) {
      if (run.patrol >= def.joins) w.active = true;
      else return;
    }
    w.arrive = Math.min(1, w.arrive + dt * 1.5);
    w.flap += dt * 30;
    if (def.kind === 'sentry') {
      w.look += def.rate * speedUp * dt;
      w.heading = w.look;
      return;
    }
    const goal = def.route[w.target];
    const dx = goal.x - w.x;
    const dy = goal.y - w.y;
    const d = Math.hypot(dx, dy);
    const stepLen = def.speed * speedUp * dt;
    if (d <= stepLen) {
      w.x = goal.x;
      w.y = goal.y;
      w.target = (w.target + 1) % def.route.length;
    } else {
      w.x += (dx / d) * stepLen;
      w.y += (dy / d) * stepLen;
    }
    const want = Math.atan2(dy, dx);
    let turn = want - w.heading;
    while (turn > Math.PI) turn -= 2 * Math.PI;
    while (turn < -Math.PI) turn += 2 * Math.PI;
    w.heading += turn * Math.min(1, dt * 4 * speedUp);
    w.phase += def.rate * speedUp * dt;
    w.look = w.heading + def.amp * Math.sin(w.phase);
  });
}

function movePlayer(run, dx, dy, dt) {
  const p = run.player;
  const len = Math.hypot(dx, dy);
  p.moving = len > 0;
  if (!p.moving) return;
  const speed = carrySpeed(p.weight);
  p.x += (dx / len) * speed * dt;
  p.y += (dy / len) * speed * dt;
  p.facing = Math.atan2(dy, dx);
  p.walk += speed * dt * 0.06;
  for (const w of WAX_PILLARS) {
    const ox = p.x - w.x;
    const oy = p.y - w.y;
    const d = Math.hypot(ox, oy);
    const min = w.r + PLAYER.radius;
    if (d < min && d > 0) {
      p.x = w.x + (ox / d) * min;
      p.y = w.y + (oy / d) * min;
    }
  }
  p.x = Math.max(FIELD.left + PLAYER.radius, Math.min(FIELD.right - PLAYER.radius, p.x));
  p.y = Math.max(FIELD.top + PLAYER.radius + 4, Math.min(FIELD.bottom - PLAYER.radius, p.y));
}

function snatchLoot(run, events) {
  const p = run.player;
  for (let i = run.loot.length - 1; i >= 0; i -= 1) {
    const l = run.loot[i];
    if (Math.hypot(l.x - p.x, l.y - p.y) > PLAYER.radius + 20) continue;
    const risky = nearBeam(run, l.x, l.y, glowRadius(p.weight) + UNDER_THE_BEAM.reach);
    const value = risky ? l.value * UNDER_THE_BEAM.multiplier : l.value;
    p.carry.push({ kind: l.kind, value });
    p.weight += l.weight;
    run.snatches += 1;
    if (risky) run.risky += 1;
    popup(run, l.x, l.y - 30, risky ? `+${value} UNDER THE BEAM x2` : `+${value}`, risky ? 'risk' : 'gold');
    run.loot.splice(i, 1);
    run.respawns.push({ kind: l.kind, at: run.time + RESPAWN_SECONDS });
    run.shake = Math.max(run.shake, risky ? 0.35 : 0.15);
    events.value |= EV_SNATCH;
  }
}

function chewJelly(run, dt, events) {
  const j = run.jelly;
  const p = run.player;
  if (!j.ready) {
    j.refill -= dt;
    if (j.refill <= 0) {
      j.ready = true;
      j.chew = 0;
    }
    return;
  }
  if (Math.hypot(j.x - p.x, j.y - p.y) > JELLY_CELL.r + PLAYER.radius + 14) return;
  j.chew += dt;
  events.value |= EV_CHEW;
  if (j.chew < JELLY_CELL.chewSeconds) return;
  j.ready = false;
  j.refill = JELLY_CELL.refillSeconds;
  p.carry.push({ kind: 'jelly', value: LOOT.jelly.value });
  p.weight += LOOT.jelly.weight;
  run.jellies += 1;
  run.snatches += 1;
  run.alarm += ALARM.jelly;
  popup(run, j.x, j.y - 56, `+${LOOT.jelly.value} ROYAL JELLY!`, 'risk');
  run.shake = 0.6;
  run.flash = 0.5;
  events.value |= EV_CRACK | EV_SNATCH;
}

function bankHaul(run, events) {
  const p = run.player;
  if (p.carry.length === 0 || Math.hypot(p.x - EXIT.x, p.y - EXIT.y) > EXIT.r) return;
  const value = carriedValue(p);
  run.banked += value;
  popup(run, EXIT.x + 70, EXIT.y - 60, `+${value} BANKED`, 'bank');
  p.carry = [];
  p.weight = 0;
  run.flash = Math.max(run.flash, 0.3);
  events.value |= EV_BANK;
}

function watchForPip(run, dt, events) {
  const p = run.player;
  const range = coneRange(run.patrol);
  const pr = glowRadius(p.weight);
  let seenBy = -1;
  let closest = Infinity;
  run.wardens.forEach((w, i) => {
    if (!w.active || !coneSees(w, range, p.x, p.y, pr, WAX_PILLARS)) return;
    const d = Math.hypot(p.x - w.x, p.y - w.y);
    if (d < closest) {
      closest = d;
      seenBy = i;
    }
  });
  const wasSeen = p.seenBy >= 0;
  p.seenBy = seenBy;
  if (seenBy >= 0) {
    if (!wasSeen) events.value |= EV_SPOTTED;
    const near = 1 - Math.min(1, closest / range);
    p.suspicion += dt * SUSPICION.fill * (0.75 + near);
    p.peak = Math.max(p.peak, p.suspicion);
    if (p.suspicion >= 1) {
      p.suspicion = 1;
      run.caughtBy = run.wardens[seenBy].name;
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
 * Advance the run one fixed step with Pip pushed along (dx, dy) (each -1, 0 or 1). Returns the
 * events of the step as EV_* bits (for sound, shake and the screenshots' timing).
 */
export function stepRun(run, dx, dy, dt = STEP) {
  const events = { value: 0 };
  if (run.over) return 0;
  run.time += dt;
  if (!run.swarmSounded && run.time >= ALARM.swarmAt) {
    run.swarmSounded = true;
    run.alarm += ALARM.swarm;
  }
  run.patrol = patrolSpeed(run.time, run.alarm);
  const stage = patrolStage(run.patrol);
  if (stage !== run.stage) {
    run.stage = stage;
    run.stageReached = stage;
    popup(run, 640, 250, stage, 'stage');
    events.value |= EV_STAGE;
  }
  moveWardens(run, dt);
  movePlayer(run, dx, dy, dt);
  snatchLoot(run, events);
  chewJelly(run, dt, events);
  bankHaul(run, events);
  watchForPip(run, dt, events);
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
  if (banked >= 6000) return 'QUEEN OF THIEVES';
  if (banked >= 4000) return 'HIVE ROBBER';
  if (banked >= 2400) return 'COMB CRACKER';
  if (banked >= 1000) return 'SUGAR RUNNER';
  if (banked > 0) return 'CRUMB SNATCHER';
  return 'EMPTY-HANDED';
}

export { CONE, wallBlocks };
