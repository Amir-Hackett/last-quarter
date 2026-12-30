// The comic-ink renderer: the depository floor dark at night, lit amber only where torch and
// camera cones fall, the crew and guards on top, then the HUD (IN THE VAN, the 60-second clock,
// PATROL xN.NN and its named stage) and the title and game-over screens.
import { AMBER, GOLD, INK, PAPER, RED, inked, drawCamera, drawCash, drawDrill, drawDuffel, drawGuard, drawMask, drawRobber, drawVan, drawVaultDoor } from './ink-crew.js';
import { CONE, coneRange, conePolygon } from './guard-cones.js';
import { DRILL, FIELD, GUARDS, SHUTTER, VAN, VAULT_DOOR, VIEW, WALLS } from './bank-floor.js';
import { PATROL_STAGES, RUN_SECONDS, carrying, rankFor, rattleRadius, secondsLeft, shutterClosed, wallsOf } from './stealth-run.js';

const FONT = '"Arial Black", "Arial Bold", Impact, "Helvetica Neue", sans-serif';
const TILE = 64;
/** The play camera's zoom: close enough that HALF, the guards and the bags read at thumbnail size. */
const ZOOM = 1.45;
const STAGE_COLOR = { QUIET: '#ffd45e', SUSPICIOUS: '#ffab2e', ALARM: '#ff7a22', 'FULL RESPONSE': '#ff3b2a' };

/** The hall's stone tiles, the bay's concrete with hazard paint, the vault's steel plate. */
function floorTiles(ctx, w, h, lit) {
  const a = lit ? '#eaa947' : '#2a211a';
  const b = lit ? '#d99434' : '#221a14';
  for (let y = 0; y < h; y += TILE) {
    for (let x = 0; x < w; x += TILE) {
      ctx.fillStyle = ((x + y) / TILE) % 2 ? a : b;
      ctx.fillRect(x, y, TILE, TILE);
    }
  }
  ctx.strokeStyle = lit ? 'rgba(120,60,10,0.45)' : 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= w; x += TILE) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += TILE) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  // The loading bay: concrete, with hazard stripes along the shutter line.
  ctx.fillStyle = lit ? '#c9b08a' : '#1c1d21';
  ctx.fillRect(0, FIELD.top, SHUTTER.x, h - FIELD.top);
  ctx.save();
  ctx.beginPath();
  ctx.rect(SHUTTER.x - 34, SHUTTER.top, 34, SHUTTER.bottom - SHUTTER.top);
  ctx.clip();
  for (let y = SHUTTER.top - 40; y < SHUTTER.bottom; y += 28) {
    ctx.fillStyle = lit ? '#ffcf3a' : '#7a6420';
    ctx.beginPath();
    ctx.moveTo(SHUTTER.x - 34, y);
    ctx.lineTo(SHUTTER.x, y + 14);
    ctx.lineTo(SHUTTER.x, y + 28);
    ctx.lineTo(SHUTTER.x - 34, y + 14);
    ctx.fill();
  }
  ctx.restore();
  // The vault's floor: steel plate.
  ctx.fillStyle = lit ? '#b9b2a4' : '#1a1c20';
  ctx.fillRect(1110, FIELD.top, w - 1110, h - FIELD.top);
  ctx.strokeStyle = lit ? 'rgba(60,50,40,0.4)' : 'rgba(255,255,255,0.05)';
  for (let y = FIELD.top; y < h; y += 40) {
    ctx.beginPath();
    ctx.moveTo(1110, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

function halftone(ctx, w, h, color, step, size) {
  ctx.fillStyle = color;
  for (let y = 0; y < h; y += step) {
    for (let x = (y / step) % 2 ? step / 2 : 0; x < w; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** A wall block: heavy ink, a lit top edge; the teller counter gets a wooden top. */
function wallBlock(ctx, w, lit) {
  const counter = w.h === 40 && w.w > 300;
  ctx.fillStyle = counter ? (lit ? '#9a5a26' : '#3e2414') : lit ? '#6b5a4a' : '#0e0c0b';
  ctx.fillRect(w.x, w.y, w.w, w.h);
  ctx.fillStyle = counter ? (lit ? '#d8904a' : '#5a3620') : lit ? '#a8927a' : '#2c2622';
  ctx.fillRect(w.x + 4, w.y + 4, w.w - 8, Math.min(10, w.h - 8));
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.strokeRect(w.x, w.y, w.w, w.h);
  if (counter) {
    // Teller windows along the counter.
    ctx.strokeStyle = lit ? 'rgba(255,240,200,0.7)' : 'rgba(200,220,255,0.25)';
    ctx.lineWidth = 3;
    for (let x = w.x + 60; x < w.x + w.w - 20; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, w.y + 6);
      ctx.lineTo(x, w.y + w.h - 6);
      ctx.stroke();
    }
  }
}

function makeLayer(lit) {
  const c = document.createElement('canvas');
  c.width = VIEW.width;
  c.height = VIEW.height;
  const ctx = c.getContext('2d');
  floorTiles(ctx, c.width, c.height, lit);
  halftone(ctx, c.width, c.height, lit ? 'rgba(255,248,215,0.2)' : 'rgba(0,0,0,0.3)', lit ? 11 : 9, lit ? 2.4 : 2.1);
  for (const w of WALLS) wallBlock(ctx, w, lit);
  // The loading bay's outer wall, night sky through the roller door.
  ctx.fillStyle = '#0b1430';
  ctx.fillRect(0, FIELD.top, 14, VIEW.height - FIELD.top);
  ctx.fillStyle = INK;
  ctx.fillRect(14, FIELD.top, 6, VIEW.height - FIELD.top);
  return c;
}

function polyPath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
}

function outlinedText(ctx, text, x, y, size, fill, opts = {}) {
  const { align = 'left', stroke = INK, width = Math.max(4, size * 0.16), base = 'alphabetic', shadow = 0 } = opts;
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  ctx.lineJoin = 'round';
  if (shadow) {
    ctx.fillStyle = INK;
    ctx.strokeStyle = INK;
    ctx.lineWidth = width;
    ctx.strokeText(text, x + shadow, y + shadow);
    ctx.fillText(text, x + shadow, y + shadow);
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function money(n) {
  return Math.round(n).toLocaleString('en-US');
}

function guardMood(run, i) {
  if (run.player.seenBy === i) return 'angry';
  if (run.stage === 'FULL RESPONSE' || run.stage === 'ALARM') return 'angry';
  if (run.stage === 'QUIET') return 'calm';
  return 'alert';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dark = makeLayer(false);
  const lit = makeLayer(true);

  /** One cone: where it may sweep (dashed), the lit wedge that catches, its ink edge. */
  function drawBeam(run, w, i, walls) {
    const def = GUARDS[i];
    const range = coneRange(run.patrol, w.kind);
    const swarm = run.stage === 'FULL RESPONSE' || run.stage === 'ALARM';
    ctx.save();
    ctx.globalAlpha = w.arrive;
    // Where the cone is about to sweep: the whole arc it swings through.
    const span = def.amp + CONE.halfAngle;
    const centre = def.kind === 'camera' ? def.base : w.heading;
    ctx.setLineDash([10, 12]);
    ctx.strokeStyle = swarm ? 'rgba(255,120,90,0.55)' : 'rgba(255,220,140,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w.x, w.y, range, centre - span, centre + span);
    ctx.stroke();
    ctx.setLineDash([]);
    const pts = conePolygon(w, range, walls);
    ctx.save();
    polyPath(ctx, pts);
    ctx.clip();
    ctx.drawImage(lit, 0, 0);
    drawDynamic(run, true);
    const g = ctx.createRadialGradient(w.x, w.y, 10, w.x, w.y, range);
    g.addColorStop(0, swarm ? 'rgba(255,240,200,0.7)' : 'rgba(255,250,225,0.75)');
    g.addColorStop(0.6, swarm ? 'rgba(255,110,60,0.22)' : 'rgba(255,215,120,0.15)');
    g.addColorStop(1, swarm ? 'rgba(255,60,30,0.35)' : 'rgba(255,190,80,0.05)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();
    polyPath(ctx, pts);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.strokeStyle = swarm ? '#ffb199' : '#fff0c0';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  /** What changes on the floor during a run: the shutter coming down, the vault door, its drill. */
  function drawDynamic(run, litPass) {
    const c = shutterClosed(run.time);
    if (c > 0) {
      const half = ((SHUTTER.bottom - SHUTTER.top) / 2) * c;
      for (const [y, h] of [[SHUTTER.top, half], [SHUTTER.bottom - half, half]]) {
        ctx.fillStyle = litPass ? '#8d8a80' : '#4a4a4e';
        ctx.fillRect(SHUTTER.x, y, SHUTTER.w, h);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5;
        ctx.strokeRect(SHUTTER.x, y, SHUTTER.w, h);
      }
    }
    drawVaultDoor(ctx, VAULT_DOOR.x, VAULT_DOOR.y, VAULT_DOOR.r, run.drill.open);
  }

  function drawCrew(run, t) {
    const hurry = run.stage === 'FULL RESPONSE' || secondsLeft(run) <= 10;
    drawVan(ctx, 26, VAN.y - 120, 190, 240, t, { hurry });
    // CRESCENT watching the bay door; FULL working the drill (or loading the vault once it's open).
    drawRobber(ctx, 250, 196, Math.PI / 2 + Math.sin(t * 0.7) * 0.4, 24, { phase: 'crescent', mood: 'alert', look: Math.PI / 2 + Math.sin(t * 0.7) * 0.6, pose: 'stand' });
    const full = run.drill.open ? { x: 1150, y: 330 } : { x: 1030, y: 330 };
    drawRobber(ctx, full.x, full.y, Math.PI / 2, 24, { phase: 'full', mood: run.drill.jammed ? 'scared' : 'sly', look: Math.PI / 2, pose: 'reach', walk: t * 3 });
  }

  /**
   * The floor, the loot, the cones and the cast for one moment of a run, seen through a camera
   * that follows HALF at `zoom` (clamped to the building's walls).
   */
  function drawWorld(run, t, zoom = ZOOM) {
    ctx.fillStyle = INK;
    ctx.fillRect(0, FIELD.top, VIEW.width, VIEW.height - FIELD.top);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, FIELD.top, VIEW.width, VIEW.height - FIELD.top);
    ctx.clip();
    const fh = VIEW.height - FIELD.top;
    const vw = VIEW.width / zoom;
    const vh = fh / zoom;
    const cx = Math.max(vw / 2, Math.min(VIEW.width - vw / 2, run.player.x));
    const cy = Math.max(FIELD.top + vh / 2, Math.min(VIEW.height - vh / 2, run.player.y));
    ctx.translate(VIEW.width / 2, FIELD.top + fh / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-cx, -cy);
    if (run.shake > 0) ctx.translate(Math.sin(t * 90) * run.shake * 7, Math.cos(t * 77) * run.shake * 7);
    ctx.drawImage(dark, 0, 0);
    drawDynamic(run, false);
    // The bank zone: the van's open back doors.
    ctx.save();
    ctx.beginPath();
    ctx.arc(VAN.x, VAN.y, VAN.r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(90,150,255,0.16)';
    ctx.fill();
    ctx.setLineDash([12, 9]);
    ctx.strokeStyle = 'rgba(170,200,255,0.85)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    const walls = wallsOf(run);
    run.guards.forEach((w, i) => { if (w.active) drawBeam(run, w, i, walls); });
    drawDrill(ctx, DRILL.x, DRILL.y, 34, run.drill.progress, run.drill.jammed, run.drill.kick / 0.7, t);
    if (run.drill.jammed) outlinedText(ctx, 'JAMMED', DRILL.x, DRILL.y + 72, 26, RED, { align: 'center', width: 7 });
    for (const l of run.loot) {
      const bob = Math.sin(t * 3 + l.id) * 2;
      if (l.kind === 'cash') drawCash(ctx, l.x, l.y + bob, 16);
      else drawDuffel(ctx, l.x, l.y + bob, l.kind === 'gold' ? 30 : 26, 0.2, l.kind === 'gold' ? 'gold' : 'cash', 1);
    }
    drawCrew(run, t);
    // HALF, with the rattle a cone can catch drawn as a ring.
    const p = run.player;
    const gr = rattleRadius(p.weight);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, gr + 16);
    g.addColorStop(0, 'rgba(255,214,94,0.4)');
    g.addColorStop(1, 'rgba(255,214,94,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, gr + 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.setLineDash([8, 7]);
    ctx.strokeStyle = p.seenBy >= 0 ? RED : GOLD;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, gr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const scared = p.suspicion > 0.05 || run.endReason === 'caught';
    drawRobber(ctx, p.x, p.y, p.facing, 33, { walk: p.walk, mood: scared ? 'scared' : 'sly', bags: p.weight, bagKinds: p.carry.filter((c) => c.kind !== 'cash').map((c) => c.kind), look: p.facing, head: 1.2, pose: p.moving ? 'walk' : 'stand' });
    if (p.suspicion > 0) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(p.x, p.y, gr + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.suspicion);
      ctx.stroke();
      ctx.strokeStyle = RED;
      ctx.lineWidth = 5;
      ctx.stroke();
      outlinedText(ctx, '!', p.x + 26, p.y - 34, 40, RED, { align: 'center', width: 8 });
    }
    run.guards.forEach((w, i) => {
      if (!w.active) return;
      ctx.save();
      ctx.globalAlpha = w.arrive;
      if (w.kind === 'camera') drawCamera(ctx, w.x, w.y, w.look, 34, t);
      else drawGuard(ctx, w.x, w.y, w.heading, w.look, 30, { walk: w.step, mood: guardMood(run, i), head: 1.2 });
      ctx.restore();
    });
    // ALARM and up: red beacons turning in the hall's corners.
    if (run.patrol >= 1.55 && !run.over) {
      for (const [bx, by] of [[330, FIELD.top + 8], [1066, FIELD.top + 8], [330, 712], [1066, 712]]) {
        const a = t * 5 + bx;
        const g2 = ctx.createRadialGradient(bx, by, 4, bx, by, 150);
        g2.addColorStop(0, `rgba(255,50,30,${0.45 + 0.3 * Math.sin(a)})`);
        g2.addColorStop(1, 'rgba(255,50,30,0)');
        ctx.fillStyle = g2;
        ctx.beginPath();
        ctx.arc(bx, by, 150, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff3b2a';
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const pp of run.popups) {
      if (pp.tone === 'stage') continue;
      const rise = pp.age * 46;
      const a = Math.min(1, 2.2 - pp.age * 1.4);
      ctx.save();
      ctx.globalAlpha = Math.max(0, a);
      const size = pp.tone === 'risk' ? 40 : pp.tone === 'bank' ? 40 : 30;
      const fill = pp.tone === 'risk' ? '#ffe36b' : pp.tone === 'bank' ? '#9cc4ff' : pp.tone === 'close' ? '#ff8a6b' : GOLD;
      // Grab popups sit beside HALF, on the side away from the nearest guard, so they never cover one.
      let x = pp.x;
      let y = pp.y - rise;
      if (pp.tone === 'risk' || pp.tone === 'gold') {
        let near = null;
        for (const g of run.guards) if (g.active && (!near || Math.hypot(g.x - p.x, g.y - p.y) < Math.hypot(near.x - p.x, near.y - p.y))) near = g;
        const side = near && near.x > p.x ? -1 : 1;
        x = p.x + side * 205;
        y = p.y - 46 - rise;
      }
      x = Math.max(140, Math.min(VIEW.width - 140, x));
      const [first, second] = pp.text.split('|');
      outlinedText(ctx, first, x, y, size, fill, { align: 'center', width: 9 });
      if (second) outlinedText(ctx, second, x, y + 26, 20, PAPER, { align: 'center', width: 6 });
      ctx.restore();
    }
    ctx.restore();
    // Stage banner.
    const stagePop = run.popups.find((pp) => pp.tone === 'stage');
    if (stagePop && run.time > 1) {
      const a = Math.max(0, Math.min(1, 1.6 - stagePop.age));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(20,12,7,0.72)';
      ctx.fillRect(0, 300, VIEW.width, 110);
      outlinedText(ctx, `${stagePop.text}!  PATROL x${run.patrol.toFixed(2)}`, 640, 375, 54, STAGE_COLOR[stagePop.text], { align: 'center', width: 12 });
      ctx.restore();
    }
    // The last ten seconds: the getaway. The floor throbs red at the edges.
    const left = secondsLeft(run);
    if (left <= 10 && !run.over) {
      const pulse = 0.35 + 0.25 * Math.sin(t * 10);
      const v = ctx.createRadialGradient(640, 408, 260, 640, 408, 760);
      v.addColorStop(0, 'rgba(255,40,20,0)');
      v.addColorStop(1, `rgba(255,40,20,${pulse})`);
      ctx.fillStyle = v;
      ctx.fillRect(0, FIELD.top, VIEW.width, VIEW.height - FIELD.top);
    }
    if (run.flash > 0) {
      ctx.fillStyle = `rgba(255,245,210,${run.flash * 0.45})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  /** The HUD band: $ IN THE VAN and what's in the bags, the clock, PATROL xN.NN with its named stage. */
  function drawHud(run, best, t) {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, VIEW.width, FIELD.top);
    ctx.fillStyle = AMBER;
    ctx.fillRect(0, FIELD.top - 6, VIEW.width, 6);
    outlinedText(ctx, 'IN THE VAN', 24, 28, 20, AMBER, { width: 0.1 });
    outlinedText(ctx, `$${money(run.banked)}`, 20, 90, 66, GOLD, { width: 2, stroke: INK });
    const sack = carrying(run);
    ctx.font = `900 66px ${FONT}`;
    const bw = ctx.measureText(`$${money(run.banked)}`).width;
    if (sack > 0) {
      outlinedText(ctx, `+$${money(sack)}`, 34 + bw, 62, 30, '#ffe9a8', { width: 0.1 });
      outlinedText(ctx, 'IN THE BAGS', 34 + bw, 88, 18, AMBER, { width: 0.1 });
    }
    // The 60-second clock.
    const left = secondsLeft(run);
    const urgent = left <= 10;
    const secs = Math.ceil(left);
    const clock = `0:${String(Math.min(59, secs)).padStart(2, '0')}`;
    const cs = urgent ? 80 + Math.max(0, Math.sin(t * 10)) * 6 : 78;
    outlinedText(ctx, secs >= 60 ? '1:00' : clock, 640, 88, cs, urgent ? '#ff5a3a' : PAPER, { align: 'center', width: 2 });
    // The amber rule under the HUD burns down with the clock.
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(0, FIELD.top - 6, VIEW.width, 6);
    ctx.fillStyle = urgent ? '#ff5a3a' : AMBER;
    ctx.fillRect(0, FIELD.top - 6, VIEW.width * (left / RUN_SECONDS), 6);
    // Patrol speed and stage.
    const col = STAGE_COLOR[run.stage];
    outlinedText(ctx, 'PATROL SPEED', 792, 28, 20, AMBER, { width: 0.1 });
    outlinedText(ctx, `x${run.patrol.toFixed(2)}`, 788, 90, 64, col, { width: 2 });
    const sx = 1004;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(sx, 16, 262, 62, 12);
    ctx.fill();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 3;
    ctx.stroke();
    let fs = 46;
    ctx.font = `900 ${fs}px ${FONT}`;
    while (ctx.measureText(run.stage).width > 240 && fs > 20) {
      fs -= 2;
      ctx.font = `900 ${fs}px ${FONT}`;
    }
    outlinedText(ctx, run.stage, sx + 131, 47 + fs * 0.36, fs, INK, { align: 'center', width: 0.1 });
    PATROL_STAGES.forEach((s, i) => {
      ctx.fillStyle = run.patrol >= s.from ? STAGE_COLOR[s.name] : 'rgba(255,214,94,0.2)';
      ctx.beginPath();
      ctx.arc(sx + 77 + i * 36, 89, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    if (best > 0) outlinedText(ctx, `BEST $${money(best)}`, 360, FIELD.top + 30, 20, 'rgba(255,214,94,0.85)', { width: 5 });
  }

  /** The title screen: the job's own floor and cones behind, HALF and a guard large, the title, the hook, one key. */
  function drawTitle(run, t) {
    ctx.drawImage(dark, 0, 0);
    const walls = wallsOf(run);
    run.guards.forEach((w, i) => { if (w.active) drawBeam(run, w, i, walls); });
    ctx.fillStyle = 'rgba(12,9,7,0.66)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // The guard's torch slashing down across the frame.
    const bx = 1040;
    const by = 250;
    const look = 2.62 + Math.sin(t * 0.9) * 0.04;
    const big = { x: bx, y: by, look };
    const pts = conePolygon(big, 900, [], 40);
    ctx.save();
    polyPath(ctx, pts);
    ctx.clip();
    ctx.drawImage(lit, 0, 0);
    const g = ctx.createRadialGradient(bx, by, 20, bx, by, 900);
    g.addColorStop(0, 'rgba(255,252,230,0.9)');
    g.addColorStop(0.45, 'rgba(255,210,110,0.25)');
    g.addColorStop(1, 'rgba(255,170,60,0.1)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();
    polyPath(ctx, pts);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = '#fff0c0';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Loot spilled in the light.
    drawCash(ctx, 760, 470, 24);
    drawDuffel(ctx, 640, 640, 40, -0.3, 'gold', 1);
    drawCash(ctx, 880, 590, 20);
    // HALF, two duffels on the back, caught at the torch's edge and looking back at the guard.
    const hx = 400 + Math.sin(t * 1.4) * 4;
    const hy = 548;
    drawRobber(ctx, hx, hy, Math.PI + 0.3, 112, { walk: 0.6, mood: 'scared', bags: 5, bagKinds: ['gold', 'cash'], look: -0.35, head: 1.15 });
    // The guard, huge, torch up, eyes on HALF.
    drawGuard(ctx, bx, by, 2.62, look, 112, { mood: 'angry', head: 1.15, walk: 0.3 });
    // The title: the moon at its last quarter, and the name.
    outlinedText(ctx, 'A 60-SECOND STEALTH HEIST', 52, 62, 26, AMBER, { width: 7 });
    drawMask(ctx, 116, 186, 64, 'half', 0, 'sly');
    outlinedText(ctx, 'LAST', 204, 158, 76, PAPER, { width: 16, shadow: 7 });
    const tg = ctx.createLinearGradient(0, 170, 0, 290);
    tg.addColorStop(0, '#fff2a8');
    tg.addColorStop(0.5, '#ffc23a');
    tg.addColorStop(1, '#f08a12');
    outlinedText(ctx, 'QUARTER', 40, 288, 128, tg, { width: 22, shadow: 10 });
    outlinedText(ctx, 'Every bag pays more and slows you down.', 46, 344, 30, PAPER, { width: 9 });
    outlinedText(ctx, "It only counts once it's in the van.", 46, 384, 30, GOLD, { width: 9 });
    // One key prompt.
    const pulse = 1 + Math.sin(t * 5) * 0.04;
    ctx.save();
    ctx.translate(1010, 640);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(-230, -44, 460, 82, 20);
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.roundRect(-222, -50, 452, 78, 18);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.stroke();
    outlinedText(ctx, 'PRESS SPACE', 4, 6, 50, INK, { align: 'center', width: 0.1 });
    ctx.restore();
    outlinedText(ctx, 'ARROWS / WASD sneak  ·  M mute', 1010, 706, 22, PAPER, { align: 'center', width: 6 });
  }

  /** Game over: this run's story in big tiles over the frozen final moment. */
  function drawGameOver(run, best, isNewBest, t) {
    drawWorld(run, t);
    ctx.fillStyle = 'rgba(16,9,4,0.8)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const caught = run.endReason === 'caught';
    // The face of the run's end: HALF's mugshot under the guard's torch (or under the moon, if the
    // clock ran out), the height chart behind, the placard naming who did it.
    const fx = 270;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(40, 96, 460, 520, 18);
    ctx.fillStyle = caught ? '#4a2c12' : '#16224a';
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = caught ? 'rgba(255,214,94,0.35)' : 'rgba(170,200,255,0.35)';
    ctx.lineWidth = 3;
    for (let y = 150; y < 600; y += 48) {
      ctx.beginPath();
      ctx.moveTo(40, y);
      ctx.lineTo(500, y);
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(fx, 300, 20, fx, 330, 300);
    g.addColorStop(0, caught ? 'rgba(255,245,210,0.95)' : 'rgba(170,200,255,0.55)');
    g.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(40, 96, 460, 520);
    // Shoulders in the frame, then the mask, big.
    inked(ctx, () => { ctx.beginPath(); ctx.ellipse(fx, 590, 190, 120, 0, 0, Math.PI * 2); }, '#23252c', 8, 5);
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(fx - 170, 540);
    ctx.lineTo(fx + 170, 540);
    ctx.stroke();
    drawMask(ctx, fx, 330, 150, 'half', caught ? -2.2 : -1.4, caught ? 'scared' : 'sly');
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(40, 96, 460, 520, 18);
    ctx.stroke();
    if (caught) drawGuard(ctx, 452, 150, 2.5, 2.4, 52, { mood: 'angry', head: 1.25 });
    // The placard.
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(70, 530, 400, 120, 10);
    ctx.fill();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 4;
    ctx.stroke();
    outlinedText(ctx, caught ? 'CAUGHT BY' : "TIME'S UP", fx, 576, 30, caught ? '#ff6a4a' : GOLD, { align: 'center', width: 0.1 });
    outlinedText(ctx, caught ? run.caughtBy : 'THE VAN LEFT', fx, 630, 44, PAPER, { align: 'center', width: 0.1 });
    outlinedText(ctx, caught ? 'CAUGHT!' : 'OUT OF TIME!', fx, 90, 66, caught ? '#ff5a3a' : GOLD, { align: 'center', width: 14, shadow: 6 });
    // Tiles.
    const tile = (x, y, w, h, label, value, color, size) => {
      ctx.fillStyle = '#2a190b';
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 16);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.stroke();
      outlinedText(ctx, label, x + 20, y + 36, 22, AMBER, { width: 0.1 });
      outlinedText(ctx, value, x + 18, y + h - 22, size, color, { width: 3 });
    };
    tile(540, 60, 700, 170, 'HAUL IN THE VAN', `$${money(run.banked)}`, GOLD, 96);
    tile(540, 250, 340, 124, 'BEST', `$${money(Math.max(best, run.banked))}`, isNewBest ? '#7dffb0' : PAPER, 54);
    tile(900, 250, 340, 124, 'CLOSE CALLS', String(run.closeCalls), '#ff8a6b', 54);
    tile(540, 394, 340, 124, 'STAGE REACHED', run.stageReached, STAGE_COLOR[run.stageReached], run.stageReached.length > 8 ? 34 : 50);
    tile(900, 394, 340, 124, 'LEFT IN THE BAGS', run.lost > 0 ? `-$${money(run.lost)}` : '$0', run.lost > 0 ? '#ff5a3a' : PAPER, 50);
    if (isNewBest) outlinedText(ctx, 'NEW BEST!', 860, 290, 26, '#7dffb0', { align: 'right', width: 7 });
    // The rank stamp.
    ctx.save();
    ctx.translate(890, 580);
    ctx.rotate(-0.05);
    ctx.strokeStyle = RED;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(-350, -46, 700, 80, 10);
    ctx.stroke();
    outlinedText(ctx, `RANK: ${rankFor(run.banked)}`, 0, 16, 46, '#ff6a4a', { align: 'center', width: 8 });
    ctx.restore();
    const pulse = 0.75 + 0.25 * Math.sin(t * 5);
    ctx.save();
    ctx.globalAlpha = pulse;
    outlinedText(ctx, 'PRESS SPACE FOR ANOTHER JOB', 890, 690, 38, GOLD, { align: 'center', width: 9 });
    ctx.restore();
  }

  return { ctx, drawWorld, drawHud, drawTitle, drawGameOver };
}
