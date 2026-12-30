// The comic-ink renderer: the depository floor dark at night, lit amber only where torch and
// camera cones fall, the crew and guards on top, then the HUD (IN THE VAN, the 60-second clock,
// PATROL xN.NN and its named stage) and the title and game-over screens.
import { AMBER, GOLD, INK, PAPER, RED, drawCamera, drawDrill, drawVan, drawVaultDoor } from './ink-crew.js';
import { CONE, coneRange, conePolygon } from './guard-cones.js';
import { CASH, drawCrewFromAbove, drawGuardFromAbove, drawLootFromAbove } from './people-topdown.js';
import { drawArrestPhoto } from './plate-mask.js';
import { drawGreedTitle, duffel } from './cover-greed.js';
import { DRILL, FIELD, GUARDS, SHUTTER, VAN, VAULT_DOOR, VIEW, WALLS, cameraFor } from './bank-floor.js';
import { PATROL_STAGES, RUN_SECONDS, carrying, rankFor, rattleRadius, secondsLeft, shutterClosed, wallsOf } from './stealth-run.js';

const FONT = '"Arial Black", "Arial Bold", Impact, "Helvetica Neue", sans-serif';
const TILE = 64;
/**
 * The cast's size on the whole-floor view: 1.3 times the size they were drawn at under the old
 * close camera's sizes, so people read at a distance. HALF's hit radius (PLAYER.radius) grew by
 * the same factor, and the patrol lines keep the larger guards clear of the walls.
 */
const CAST = 1.3;
const STAGE_COLOR = { QUIET: '#ffd45e', SUSPICIOUS: '#ffab2e', ALARM: '#ff7a22', 'FULL RESPONSE': '#ff3b2a' };

/** The hall's stone tiles, the bay's concrete with hazard paint, the vault's steel plate. */
function floorTiles(ctx, w, h, lit) {
  // Teal-green banking-hall marble under the night lights, light enough that black figures and
  // amber beams both stand out on it.
  const a = lit ? '#ffd67e' : '#6f8f96';
  const b = lit ? '#f7c96a' : '#66868e';
  for (let y = 0; y < h; y += TILE) {
    for (let x = 0; x < w; x += TILE) {
      ctx.fillStyle = ((x + y) / TILE) % 2 ? a : b;
      ctx.fillRect(x, y, TILE, TILE);
    }
  }
  ctx.strokeStyle = lit ? 'rgba(150,80,10,0.4)' : 'rgba(18,26,38,0.55)';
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
  ctx.fillStyle = lit ? '#f2cf8a' : '#4a5361';
  ctx.fillRect(0, FIELD.top, SHUTTER.x, h - FIELD.top);
  ctx.save();
  ctx.beginPath();
  ctx.rect(SHUTTER.x - 34, SHUTTER.top, 34, SHUTTER.bottom - SHUTTER.top);
  ctx.clip();
  for (let y = SHUTTER.top - 40; y < SHUTTER.bottom; y += 28) {
    ctx.fillStyle = lit ? '#fff3d0' : '#c9ced6';
    ctx.beginPath();
    ctx.moveTo(SHUTTER.x - 34, y);
    ctx.lineTo(SHUTTER.x, y + 14);
    ctx.lineTo(SHUTTER.x, y + 28);
    ctx.lineTo(SHUTTER.x - 34, y + 14);
    ctx.fill();
  }
  ctx.restore();
  // The vault's floor: steel plate.
  ctx.fillStyle = lit ? '#e8d7b4' : '#3d4654';
  ctx.fillRect(1110, FIELD.top, w - 1110, h - FIELD.top);
  ctx.strokeStyle = lit ? 'rgba(60,50,40,0.4)' : 'rgba(200,215,235,0.12)';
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
  ctx.fillStyle = counter ? (lit ? '#6f6656' : '#1f2734') : lit ? '#5a5248' : '#11151c';
  ctx.fillRect(w.x, w.y, w.w, w.h);
  ctx.fillStyle = counter ? (lit ? '#a89a80' : '#3c475a') : lit ? '#8e8270' : '#2b3341';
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
  halftone(ctx, c.width, c.height, lit ? 'rgba(255,248,215,0.25)' : 'rgba(16,24,38,0.22)', lit ? 11 : 9, lit ? 2.4 : 2.1);
  // Every wall throws a hard, angular shadow down and to the right.
  ctx.fillStyle = lit ? 'rgba(90,40,4,0.45)' : 'rgba(12,18,30,0.55)';
  for (const w of WALLS) {
    const d = 34;
    ctx.beginPath();
    ctx.moveTo(w.x + w.w, w.y);
    ctx.lineTo(w.x + w.w + d, w.y + d);
    ctx.lineTo(w.x + w.w + d, w.y + w.h + d);
    ctx.lineTo(w.x + d, w.y + w.h + d);
    ctx.lineTo(w.x, w.y + w.h);
    ctx.lineTo(w.x + w.w, w.y + w.h);
    ctx.closePath();
    ctx.fill();
  }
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

/** The measured ink of `text` in the heavy face at `size`, left-aligned on its baseline. */
function measure(ctx, text, size) {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  return ctx.measureText(text);
}

/**
 * The largest size up to `size` at which `extent(size)`, the text's measured width as drawn,
 * fits in `room`. Text that already fits keeps its size exactly.
 */
function fitSize(size, room, extent) {
  let s = size;
  for (let i = 0; i < 12; i += 1) {
    const w = extent(s);
    if (w <= room) return s;
    s = Math.min(s - 0.25, Math.floor(s * (room / w) * 4) / 4);
  }
  return s;
}

/** A CSS filter that rings a drawn shape with `color`, `w` px thick (four hard drop shadows). */
function inkOutline(color, w) {
  return `drop-shadow(${w}px 0 0 ${color}) drop-shadow(-${w}px 0 0 ${color}) drop-shadow(0 ${w}px 0 ${color}) drop-shadow(0 -${w}px 0 ${color})`;
}

let spriteCanvas = null;
/**
 * Draw a figure of size `s` at (x, y) through `draw(ctx2)` onto a scratch sprite, then stamp the
 * sprite on the floor through `filter`, so the outline rings the whole silhouette once (a filter
 * on each stroke would outline every inner shape too).
 */
function withOutlineOn(ctx, x, y, s, filter, draw) {
  const half = Math.ceil(s * 2);
  if (!spriteCanvas) spriteCanvas = document.createElement('canvas');
  spriteCanvas.width = half * 2;
  spriteCanvas.height = half * 2;
  const sc = spriteCanvas.getContext('2d');
  sc.translate(half - x, half - y);
  draw(sc);
  ctx.save();
  ctx.filter = filter;
  ctx.drawImage(spriteCanvas, x - half, y - half);
  ctx.restore();
}

function money(n) {
  return Math.round(n).toLocaleString('en-US');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dark = makeLayer(false);
  const lit = makeLayer(true);
  const withOutline = (x, y, s, filter, draw) => withOutlineOn(ctx, x, y, s, filter, draw);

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
    ctx.strokeStyle = swarm ? 'rgba(255,150,120,0.4)' : 'rgba(255,230,170,0.35)';
    ctx.lineWidth = 2;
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
    // The cover's halftone screen inside the light: dots that grow toward the cone's far edge.
    ctx.fillStyle = swarm ? 'rgba(150,30,10,0.28)' : 'rgba(150,90,10,0.24)';
    const step = 14;
    const x0 = Math.floor((w.x - range) / step) * step;
    const y0 = Math.floor((w.y - range) / step) * step;
    ctx.beginPath();
    for (let gy = y0; gy <= w.y + range; gy += step) {
      for (let gx = x0 + ((gy / step) % 2 ? step / 2 : 0); gx <= w.x + range; gx += step) {
        const d = Math.hypot(gx - w.x, gy - w.y) / range;
        if (d > 1 || d < 0.3) continue;
        const r = 1 + 3.2 * (d - 0.3);
        ctx.moveTo(gx + r, gy);
        ctx.arc(gx, gy, r, 0, Math.PI * 2);
      }
    }
    ctx.fill();
    ctx.restore();
    polyPath(ctx, pts);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.strokeStyle = swarm ? '#ff6a3a' : '#ffc23a';
    ctx.lineWidth = 3;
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
    // CRESCENT watching the bay door; in the getaway they come to the van's open doors and wave
    // HALF in. FULL works the drill (or loads the vault once it's open).
    // Until the getaway they keep to the dark corner of the bay; then they wave from the van's
    // open doors, in its shadow, so the hall belongs to HALF and the guards.
    const waving = secondsLeft(run) <= 10;
    const crescent = waving ? { x: 214, y: 486 } : { x: 120, y: 176 };
    const full = run.drill.open ? { x: 1150, y: 330 } : { x: 1006, y: 346 };
    inkShadow(crescent.x, crescent.y, 60 * CAST);
    inkShadow(full.x, full.y, 56 * CAST);
    if (waving) drawCrewFromAbove(ctx, crescent.x, crescent.y, 0, 62 * CAST, { phase: 'crescent', moving: false, pose: 'wave', walk: t });
    else drawCrewFromAbove(ctx, crescent.x, crescent.y, Math.PI / 2 + Math.sin(t * 0.7) * 0.4, 56 * CAST, { phase: 'crescent', moving: false, pose: 'stand' });
    drawCrewFromAbove(ctx, full.x, full.y, Math.PI / 2, 56 * CAST, { phase: 'full', moving: run.drill.open, pose: 'reach', walk: t * 3 });
  }

  /** The cover's hard black shadow, thrown down-right from a figure onto the floor. */
  function inkShadow(x, y, s) {
    ctx.fillStyle = 'rgba(8,10,16,0.62)';
    ctx.beginPath();
    ctx.ellipse(x + s * 0.32, y + s * 0.36, s * 0.5, s * 0.7, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * The floor, the loot, the cones and the cast for one moment of a run, seen through the camera
   * (cameraFor): at zoom 1 the whole floor, standing still, so every guard and beam is in view.
   */
  function drawWorld(run, t) {
    // The view is clamped to the floor, so no ink shows past the building.
    const { zoom, cx, cy, fh } = cameraFor(run.player, secondsLeft(run));
    ctx.fillStyle = INK;
    ctx.fillRect(0, FIELD.top, VIEW.width, VIEW.height - FIELD.top);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, FIELD.top, VIEW.width, VIEW.height - FIELD.top);
    ctx.clip();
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
    // The drill's progress lives on the drill, not in a popup.
    if (run.drill.jammed) outlinedText(ctx, 'JAMMED', DRILL.x, DRILL.y + 72, 26, RED, { align: 'center', width: 7 });
    else if (!run.drill.open) outlinedText(ctx, `DRILL ${Math.floor(run.drill.progress * 100)}%`, DRILL.x, DRILL.y + 66, 18, PAPER, { align: 'center', width: 5 });
    // The floor a little darker away from HALF, so at the whole-floor view the eye lands on them.
    {
      const pl = run.player;
      const dim = ctx.createRadialGradient(pl.x, pl.y, 120, pl.x, pl.y, 300);
      dim.addColorStop(0, 'rgba(6,10,20,0)');
      dim.addColorStop(1, 'rgba(6,10,20,0.2)');
      ctx.fillStyle = dim;
      ctx.fillRect(0, FIELD.top, VIEW.width, VIEW.height - FIELD.top);
    }
    for (const l of run.loot) {
      const bob = Math.sin(t * 3 + l.id) * 2;
      drawLootFromAbove(ctx, l.x, l.y + bob * 0.3, l.kind, l.kind === 'cash' ? 31 : 34, t, Math.hypot(l.x - run.player.x, l.y - run.player.y) < 170);
    }
    drawCrew(run, t);
    // HALF. The bags rattle: the noise ring is how far out a cone can catch them, labelled so it
    // reads as what it is. Cool white, not amber: amber is light and money only.
    const p = run.player;
    const gr = rattleRadius(p.weight);
    if (p.weight > 0) {
      ctx.strokeStyle = p.seenBy >= 0 ? RED : 'rgba(225,236,250,0.7)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, gr, 0, Math.PI * 2);
      ctx.stroke();
    }
    // HALF is the brightest figure on the floor: a soft pool of pale light under the body.
    const back = ctx.createRadialGradient(p.x, p.y, 20, p.x, p.y, 150);
    back.addColorStop(0, 'rgba(250,252,255,0.95)');
    back.addColorStop(0.5, 'rgba(232,242,255,0.6)');
    back.addColorStop(1, 'rgba(225,236,255,0)');
    ctx.fillStyle = back;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 150, 0, Math.PI * 2);
    ctx.fill();
    // A bold ring round HALF, ink outside white, the one hard outline of its kind on the floor.
    ctx.lineWidth = 9;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 60 * CAST, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#f4f8ff';
    ctx.stroke();
    // HALF as one bold shape: the pale mask and the pile inside a heavy ink outline, so they
    // stand apart from the pool of light and from any cone behind them.
    withOutline(p.x, p.y, 68 * CAST, inkOutline(INK, 4), (c) => drawCrewFromAbove(c, p.x, p.y, p.facing, 68 * CAST, { walk: p.walk, moving: p.moving, bags: p.weight, bagKinds: p.carry.filter((cc) => cc.kind !== 'cash').map((cc) => cc.kind), phase: 'half', pose: p.moving ? 'walk' : 'stand', rim: true }));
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
      if (w.kind === 'camera') drawCamera(ctx, w.x, w.y, w.look, 40, t);
      else {
        inkShadow(w.x, w.y, 64 * CAST);
        // A pale steel edge inside a clean ink outline: each guard reads as a person on the dark floor.
        withOutline(w.x, w.y, 64 * CAST, `${inkOutline('#a9bbe0', 2.5)} ${inkOutline(INK, 2.5)}`, (c) => drawGuardFromAbove(c, w.x, w.y, w.heading, w.look, 64 * CAST, { walk: w.step, alarm: run.patrol >= 1.55 }));
      }
      ctx.restore();
    });
    // ALARM and up: red beacons turning in the hall's corners.
    if (run.patrol >= 1.55 && !run.over) {
      for (const [bx, by] of [[330, FIELD.top + 8], [1066, FIELD.top + 8], [330, 712], [1066, 712]]) {
        const a = t * 5 + bx;
        const g2 = ctx.createRadialGradient(bx, by, 4, bx, by, 100);
        g2.addColorStop(0, `rgba(255,50,30,${0.3 + 0.2 * Math.sin(a)})`);
        g2.addColorStop(1, 'rgba(255,50,30,0)');
        ctx.fillStyle = g2;
        ctx.beginPath();
        ctx.arc(bx, by, 100, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff3b2a';
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    // Popups in screen space (fixed size whatever the zoom), stacked so no two overlap. Grab popups
    // sit beside HALF on the side away from the nearest guard, so they never cover one.
    const toScreen = (wx, wy) => [(wx - cx) * zoom + VIEW.width / 2, (wy - cy) * zoom + FIELD.top + fh / 2];
    // One popup at a time: the newest money popup if there is one, else the newest of the rest.
    const placed = [];
    const isMoney = (pp) => pp.tone === 'risk' || pp.tone === 'gold' || pp.tone === 'bank';
    const pool = run.popups.filter((pp) => pp.tone !== 'stage');
    const money = pool.filter(isMoney);
    const shown = (money.length ? money : pool).reduce((best, pp) => (!best || pp.age < best.age ? pp : best), null);
    for (const pp of shown ? [shown] : []) {
      const rise = pp.age * 46;
      const a = Math.min(1, 2.2 - pp.age * 1.4);
      const size = pp.tone === 'risk' || pp.tone === 'bank' ? 54 : 30;
      const fill = pp.tone === 'risk' ? '#ffe36b' : pp.tone === 'bank' ? '#9cc4ff' : pp.tone === 'close' ? '#ff8a6b' : GOLD;
      let [x, y] = toScreen(pp.x, pp.y);
      y -= rise;
      if (pp.tone === 'risk' || pp.tone === 'gold') {
        let near = null;
        for (const g of run.guards) if (g.active && (!near || Math.hypot(g.x - p.x, g.y - p.y) < Math.hypot(near.x - p.x, near.y - p.y))) near = g;
        const side = near && near.x > p.x ? -1 : 1;
        const [sx, sy] = toScreen(p.x, p.y);
        x = sx + side * 250;
        y = sy - 70 - rise;
      }
      const [first, second] = pp.text.split('|');
      // Kept inside the frame by its measured width (outline included) with 12 px to spare, at
      // least as far in as the old 170 px.
      const wide = (text, s) => {
        const m = measure(ctx, text, s);
        return m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      };
      const half = Math.max(170, Math.max(wide(first, size) + 9, second ? wide(second, 22) + 6 : 0) / 2 + 12);
      x = Math.max(half, Math.min(VIEW.width - half, x));
      y = Math.max(FIELD.top + 50, y);
      const h = second ? size + 30 : size + 6;
      for (const r of placed) if (Math.abs(r.x - x) < 300 && y > r.y - h && y < r.y + r.h) y = r.y + r.h + 4;
      placed.push({ x, y, h });
      ctx.save();
      ctx.globalAlpha = Math.max(0, a);
      outlinedText(ctx, first, x, y, size, fill, { align: 'center', width: 9 });
      if (second) outlinedText(ctx, second, x, y + 28, 22, PAPER, { align: 'center', width: 6 });
      ctx.restore();
    }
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
    // ALARM and up, red spills in at the edges; in the last ten seconds it throbs.
    const left = secondsLeft(run);
    if ((left <= 10 || run.patrol >= 1.55) && !run.over) {
      // Kept faint, so it never competes with the cones.
      const pulse = left <= 10 ? 0.12 + 0.07 * Math.sin(t * 10) : 0.07 + 0.02 * Math.sin(t * 5);
      const v = ctx.createRadialGradient(640, 408, 340, 640, 408, 760);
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
    // The controls, for the first seconds of a job (the title keeps to one prompt).
    if (run.time < 4) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, 4 - run.time);
      outlinedText(ctx, 'ARROWS / WASD sneak  ·  bags go in the van  ·  M mute', 640, 690, 26, PAPER, { align: 'center', width: 7 });
      ctx.restore();
    }
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, VIEW.width, FIELD.top);
    ctx.fillStyle = AMBER;
    ctx.fillRect(0, FIELD.top - 6, VIEW.width, 6);
    outlinedText(ctx, 'IN THE VAN', 24, 30, 26, AMBER, { width: 0.1 });
    outlinedText(ctx, `$${money(run.banked)}`, 20, 90, 66, GOLD, { width: 2, stroke: INK });
    const sack = carrying(run);
    ctx.font = `900 66px ${FONT}`;
    const bw = ctx.measureText(`$${money(run.banked)}`).width;
    if (sack > 0) {
      outlinedText(ctx, `+$${money(sack)}`, 34 + bw, 60, 34, '#52e08c', { width: 0.1 });
      outlinedText(ctx, 'IN THE BAGS', 34 + bw, 92, 24, '#52e08c', { width: 0.1 });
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
    outlinedText(ctx, 'PATROL SPEED', 790, 30, 24, AMBER, { width: 0.1 });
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
  }

  /** The title screen: the job's own floor and cones behind, HALF and a guard large, the title, the hook, one key. */
  function drawTitle(run, t) {
    // The panel: torch burst, HALF and the guard in black ink, the notes in the air, the
    // lettering, the hook along the bottom. Then the one key prompt.
    drawGreedTitle(ctx, VIEW.width, VIEW.height, t);
    keyButton(215, 556, 'PRESS SPACE', t);
  }

  /** The one bright key prompt, used on the title and on game over. */
  function keyButton(x, y, text, t) {
    const pulse = 1 + Math.sin(t * 5) * 0.04;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.font = `900 46px ${FONT}`;
    const half = ctx.measureText(text).width / 2 + 34;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(-half + 8, -40, half * 2, 82, 18);
    ctx.fill();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.roundRect(-half, -48, half * 2, 80, 18);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.stroke();
    outlinedText(ctx, text, 0, 6, 46, INK, { align: 'center', width: 0.1 });
    ctx.restore();
  }

  /** Game over: this run's story in big tiles over the frozen final moment. */
  /** The haul coming down: green notes spilling from the top and fluttering to the floor. */
  function fallingNotes(since) {
    for (let i = 0; i < 26; i += 1) {
      const seedX = (i * 397) % 1280;
      const speed = 150 + ((i * 53) % 90);
      const y = -60 + ((since * speed + i * 211) % 840);
      const x = seedX + Math.sin(since * 2 + i) * 40;
      // They fall in front of the photo and the margins, never across the score tiles.
      if (x > 590 && x < 1270 && y > 160 && y < 700) continue;
      if (x > 90 && x < 520 && y > 560 && y < 700) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(since * 3 + i * 1.7) * 1.2);
      ctx.scale(1, Math.max(0.2, Math.abs(Math.cos(since * 4 + i))));
      ctx.fillStyle = INK;
      ctx.fillRect(-27, -13, 58, 30);
      ctx.fillStyle = CASH;
      ctx.fillRect(-29, -15, 58, 30);
      ctx.fillStyle = '#f2fff6';
      ctx.fillRect(-6, -15, 12, 30);
      ctx.restore();
    }
  }

  /**
   * Game over. `since` is the seconds since the run ended: the notes keep falling and the
   * camera's flash goes off again every few seconds.
   */
  function drawGameOver(run, best, isNewBest, t, since = 1) {
    drawWorld(run, t);
    ctx.fillStyle = 'rgba(8,12,22,0.84)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const caught = run.endReason === 'caught';
    // The arrest photo: HALF in the plate under a hard flash, the height chart behind, the
    // placard naming who made the arrest (or the van leaving without them).
    const fx = 304;
    const photo = { x: 24, y: 24, w: 560, h: 672 };
    ctx.save();
    ctx.beginPath();
    ctx.rect(photo.x, photo.y, photo.w, photo.h);
    ctx.fillStyle = '#4c5874';
    ctx.fill();
    ctx.clip();
    // Height chart: ruled lines with feet marked.
    ctx.strokeStyle = 'rgba(10,16,32,0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 17; i += 1) {
      const y = photo.y + 30 + i * 40;
      ctx.beginPath();
      ctx.moveTo(photo.x, y);
      ctx.lineTo(photo.x + (i % 2 ? 44 : photo.w), y);
      ctx.stroke();
      if (i % 2 === 0) outlinedText(ctx, `${7 - i / 2}'`, photo.x + photo.w - 14, y - 6, 20, 'rgba(10,16,32,0.75)', { align: 'right', width: 0.1 });
    }
    // The flash: a hard amber-white burst on the wall behind, falling off fast. It flares when the
    // flash fires (every 2.4 s) — on the wall only, so HALF stays hard black and bone white.
    const pop = Math.max(0, 1 - (since % 2.4) / 0.35);
    const g = ctx.createRadialGradient(fx + 50, 230, 10, fx + 30, 270, 520 + 120 * pop);
    g.addColorStop(0, 'rgba(255,252,236,1)');
    g.addColorStop(0.3, `rgba(255,214,140,${0.75 + 0.25 * pop})`);
    g.addColorStop(0.7, `rgba(255,181,46,${0.25 + 0.3 * pop})`);
    g.addColorStop(1, 'rgba(6,10,20,0.35)');
    ctx.fillStyle = g;
    ctx.fillRect(photo.x, photo.y, photo.w, photo.h);
    // The floor of the booking room, the haul dumped round HALF's feet: bags and loose notes.
    ctx.fillStyle = '#1a2236';
    ctx.fillRect(photo.x, 600, photo.w, photo.h);
    // The hard shadow the flash throws on the wall, behind and to the left, then HALF.
    ctx.save();
    ctx.filter = 'brightness(0)';
    ctx.globalAlpha = 0.5;
    drawArrestPhoto(ctx, fx - 50, 452, 1.1, caught);
    ctx.restore();
    drawArrestPhoto(ctx, fx, 440, 1.1, caught);
    for (const [bx, by, rx, rot, leak] of [[86, 560, 74, -0.25, true], [520, 566, 70, 0.3, false], [150, 640, 86, 0.08, false], [470, 644, 90, -0.1, true]]) duffel(ctx, bx, by, rx, rx * 0.5, rot, leak);
    for (let i = 0; i < 9; i += 1) {
      ctx.save();
      ctx.translate(200 + ((i * 131) % 230), 600 + ((i * 47) % 70));
      ctx.rotate(i * 1.3);
      ctx.fillStyle = CASH;
      ctx.fillRect(-17, -9, 34, 18);
      ctx.fillStyle = '#f2fff6';
      ctx.fillRect(-4, -9, 8, 18);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.strokeRect(-17, -9, 34, 18);
      ctx.restore();
    }
    ctx.restore();
    // The flashgun itself, top right of the photo, its star bigger while it fires.
    const star = 26 + 60 * pop;
    ctx.save();
    ctx.translate(photo.x + photo.w - 54, photo.y + 54);
    ctx.fillStyle = `rgba(255,${200 + 55 * pop},${110 + 130 * pop},${0.7 + 0.3 * pop})`;
    ctx.beginPath();
    for (let k = 0; k < 16; k += 1) {
      const r = k % 2 ? star * 0.3 : star;
      const a = (Math.PI * k) / 8;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 12;
    ctx.strokeRect(photo.x, photo.y, photo.w, photo.h);
    // The placard.
    ctx.fillStyle = INK;
    ctx.fillRect(114, 582, 380, 100);
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 3;
    ctx.strokeRect(122, 590, 364, 84);
    // Each line fitted inside the placard's inner frame (364 px wide), 8 px clear each side.
    const across = (text, size) => fitSize(size, 348, (s) => {
      const m = measure(ctx, text, s);
      return m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    });
    const held = caught ? `HELD BY ${run.caughtBy}` : 'THE VAN LEFT';
    const tally = `0:${String(Math.min(59, Math.floor(run.time))).padStart(2, '0')}  ·  ${money(run.banked)} IN THE VAN`;
    outlinedText(ctx, held, fx, 626, across(held, 30), caught ? '#ff6a4a' : GOLD, { align: 'center', width: 0.1 });
    outlinedText(ctx, tally, fx, 664, across(tally, 24), PAPER, { align: 'center', width: 0.1 });
    // The headline.
    const hg = ctx.createLinearGradient(0, -92, 0, 0);
    hg.addColorStop(0, caught ? '#ffd0a0' : '#fff2a8');
    hg.addColorStop(1, caught ? '#ff3b1e' : '#f08a12');
    // Measured as drawn (slant, outline and drop shadow included) and fitted between x 612 and
    // the tiles' right edge at 1252. CAUGHT fits at its full 120 px; longer words shrink, outline
    // and shadow in proportion.
    const word = caught ? 'CAUGHT' : "TIME'S UP";
    const slant = 0.18;
    const headSize = fitSize(120, 1252 - 612, (s) => {
      const k = s / 120;
      const m = measure(ctx, word, s);
      const half = 10 * k;
      // x' = x - slant * y: the tops of the letters lean right. The shadow sits 8 px lower right.
      return 8 * k + m.actualBoundingBoxRight + half + slant * (m.actualBoundingBoxAscent + half - 8 * k);
    });
    ctx.save();
    ctx.translate(612, 146);
    ctx.transform(1, 0, -slant, 1, 0, 0);
    ctx.fillStyle = hg;
    outlinedText(ctx, word, 0, 0, headSize, hg, { width: 20 * (headSize / 120), shadow: 8 * (headSize / 120) });
    ctx.restore();
    // Tiles.
    const tile = (x, y, w, h, label, value, color, size) => {
      ctx.fillStyle = '#141c2e';
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 16);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.stroke();
      outlinedText(ctx, label, x + 20, y + 36, 22, AMBER, { width: 0.1 });
      // The value fitted to the tile's width, and lifted when a comma's tail would cut the
      // tile's border, so its lowest ink stays 8 px inside (where the $ sign's tail sits).
      const vs = fitSize(size, w - 36, (s) => {
        const m = measure(ctx, value, s);
        return m.actualBoundingBoxLeft + m.actualBoundingBoxRight + 3;
      });
      const vy = Math.min(y + h - 22, y + h - 8 - measure(ctx, value, vs).actualBoundingBoxDescent - 1.5);
      outlinedText(ctx, value, x + 18, vy, vs, color, { width: 3 });
    };
    tile(612, 176, 640, 196, 'HAUL IN THE VAN', `$${money(run.banked)}`, GOLD, 120);
    // The stage tile is the wider of the two, so FULL RESPONSE has room: fitted with 32 px clear
    // each side (it was 31 px across 312 with 18 px to spare).
    tile(612, 386, 260, 124, 'BEST', `$${money(Math.max(best, run.banked))}`, isNewBest ? '#7dffb0' : PAPER, 50);
    const stageSize = fitSize(50, 364 - 64, (s) => {
      const m = measure(ctx, run.stageReached, s);
      return m.actualBoundingBoxLeft + m.actualBoundingBoxRight + 3;
    });
    tile(888, 386, 364, 124, 'STAGE REACHED', run.stageReached, STAGE_COLOR[run.stageReached], stageSize);
    if (isNewBest) outlinedText(ctx, 'NEW BEST!', 852, 422, 22, '#7dffb0', { align: 'right', width: 7 });
    // The rank stamp.
    ctx.save();
    ctx.translate(932, 560);
    ctx.rotate(-0.04);
    ctx.strokeStyle = RED;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-316, -40, 632, 70, 10);
    ctx.stroke();
    outlinedText(ctx, `RANK: ${rankFor(run.banked)}`, 0, 13, 40, '#ff6a4a', { align: 'center', width: 8 });
    ctx.restore();
    keyButton(932, 650, 'SPACE: NEXT JOB', t);
    fallingNotes(since);
  }

  return { ctx, drawWorld, drawHud, drawTitle, drawGameOver };
}
