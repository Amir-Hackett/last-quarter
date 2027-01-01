// The comic-ink renderer: the depository floor in warm dark ink, lit cream and amber only where
// torch and camera cones fall; the people standing on it, seen from the front; then the HUD (IN
// THE VAN, the 60-second clock, PATROL xN.NN and its named stage) and the game-over screen.
import { AMBER, GOLD, INK, PAPER, RED, drawCamera, drawDrill, drawVan, drawVaultDoor } from './ink-crew.js';
import { coneRange, conePolygon, torchOf } from './guard-cones.js';
import { CASH, drawCrew, drawGuard, drawHalf, drawLoot, halfTop } from './people-front.js';
import { drawKerbPanel, drawNightTitle } from './cover-night.js';
import { DRILL, FIELD, FLOOR_VIEW, PANEL, SHUTTER, VAN, VAULT_DOOR, VIEW, WALLS, toScreen } from './bank-floor.js';
import { PATROL_STAGES, RUN_SECONDS, canSee, carrying, rankFor, rattleRadius, secondsLeft, shutterClosed, wallsOf } from './stealth-run.js';

const FONT = '"Arial Black", "Arial Bold", Impact, "Helvetica Neue", sans-serif';
const TILE = 80;
/** How tall the people stand on the floor plan (HALF a little taller, so the pile reads). */
export const HEIGHTS = { half: 160, guard: 148, crew: 124 };
const STAGE_COLOR = { QUIET: '#ffd45e', SUSPICIOUS: '#ffab2e', ALARM: '#ff7a22', 'FULL RESPONSE': '#ff3b2a' };

/**
 * The floor's areas, each its own quiet tone: a clear, cool middle grey under the night lights
 * (so amber cones, green cash, the black thief and the blue coats all stand off it), warm cream
 * under a beam. The banking hall, the tellers' side of the counter, the loading bay, the vault room.
 */
const AREAS = [
  { x: 0, y: FIELD.top, w: 1280, h: 616, dark: ['#8a96a6', '#838fa0'], lit: ['#ffc95a', '#fbc150'], inlay: true },
  { x: 318, y: FIELD.top, w: 762, h: 110, dark: ['#9a948a', '#938d83'], lit: ['#ffcf66', '#fbc85c'] },
  { x: 0, y: FIELD.top, w: 292, h: 616, dark: ['#7a8799', '#748193'], lit: ['#ffcc60', '#f8c458'] },
  { x: 1110, y: FIELD.top, w: 170, h: 616, dark: ['#a09d9a', '#999693'], lit: ['#ffd070', '#fbca66'] },
];

/** The hall's inlay: a dark band round the edge and a diamond lattice of brass-brown lines. */
function inlay(ctx, a, lit) {
  ctx.strokeStyle = lit ? 'rgba(150,80,0,0.35)' : 'rgba(30,44,74,0.32)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let k = -12; k < 20; k += 1) {
    ctx.moveTo(a.x + k * 160, a.y);
    ctx.lineTo(a.x + k * 160 + 616, a.y + 616);
    ctx.moveTo(a.x + k * 160, a.y);
    ctx.lineTo(a.x + k * 160 - 616, a.y + 616);
  }
  ctx.stroke();
  ctx.strokeStyle = lit ? 'rgba(140,70,0,0.4)' : 'rgba(26,36,62,0.4)';
  ctx.lineWidth = 10;
  ctx.strokeRect(a.x + 330, a.y + 130, 740, 470);
  ctx.strokeStyle = lit ? 'rgba(255,240,190,0.5)' : 'rgba(210,170,90,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(a.x + 338, a.y + 138, 724, 454);
}

/** The floor: each area's tiles in its own tone, hazard paint on the bay's shutter line. */
function floorTiles(ctx, lit) {
  for (const a of AREAS) {
    const [c1, c2] = lit ? a.lit : a.dark;
    ctx.save();
    ctx.beginPath();
    ctx.rect(a.x, a.y, a.w, a.h);
    ctx.clip();
    for (let y = a.y; y < a.y + a.h; y += TILE) {
      for (let x = a.x; x < a.x + a.w; x += TILE) {
        ctx.fillStyle = Math.round((x - a.x + y - a.y) / TILE) % 2 ? c1 : c2;
        ctx.fillRect(x, y, TILE, TILE);
      }
    }
    if (a.inlay) inlay(ctx, a, lit);
    ctx.strokeStyle = lit ? 'rgba(150,80,10,0.3)' : 'rgba(30,40,56,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = a.x; x <= a.x + a.w; x += TILE) {
      ctx.moveTo(x, a.y);
      ctx.lineTo(x, a.y + a.h);
    }
    for (let y = a.y; y <= a.y + a.h; y += TILE) {
      ctx.moveTo(a.x, y);
      ctx.lineTo(a.x + a.w, y);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(SHUTTER.x - 30, SHUTTER.top, 30, SHUTTER.bottom - SHUTTER.top);
  ctx.clip();
  for (let y = SHUTTER.top - 40; y < SHUTTER.bottom; y += 28) {
    ctx.fillStyle = lit ? '#ffc23a' : '#8a6420';
    ctx.beginPath();
    ctx.moveTo(SHUTTER.x - 30, y);
    ctx.lineTo(SHUTTER.x, y + 14);
    ctx.lineTo(SHUTTER.x, y + 28);
    ctx.lineTo(SHUTTER.x - 30, y + 14);
    ctx.fill();
  }
  ctx.restore();
}

/** The back wall above the floor: dark brick, night windows, amber lamps, the areas named. */
function backWall(ctx) {
  ctx.fillStyle = '#130d0a';
  ctx.fillRect(-40, 40, 1360, FIELD.top - 40);
  ctx.fillStyle = '#1d2638';
  for (let x = 40; x < 1260; x += 150) ctx.fillRect(x, 56, 70, 30);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  for (let x = 40; x < 1260; x += 150) ctx.strokeRect(x, 56, 70, 30);
  for (const lx of [300, 700, 1090]) {
    const g = ctx.createRadialGradient(lx, FIELD.top - 6, 2, lx, FIELD.top - 6, 70);
    g.addColorStop(0, 'rgba(255,190,80,0.55)');
    g.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - 70, 40, 140, FIELD.top - 40);
  }
  ctx.fillStyle = AMBER;
  ctx.fillRect(-40, FIELD.top - 5, 1360, 5);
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
  ctx.fillStyle = counter ? (lit ? '#7a5a3a' : '#4a3222') : lit ? '#6a5a4a' : '#38332f';
  ctx.fillRect(w.x, w.y, w.w, w.h);
  // The lit top edge.
  ctx.fillStyle = counter ? (lit ? '#e0b070' : '#b8875a') : lit ? '#c8a878' : '#9a8e80';
  ctx.fillRect(w.x + 4, w.y + 4, w.w - 8, Math.min(9, w.h - 8));
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.strokeRect(w.x, w.y, w.w, w.h);
  if (counter) {
    // Teller windows along the counter.
    ctx.strokeStyle = lit ? 'rgba(255,240,200,0.7)' : 'rgba(255,200,120,0.25)';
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
  floorTiles(ctx, lit);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, FIELD.top, VIEW.width, VIEW.height - FIELD.top);
  ctx.clip();
  halftone(ctx, c.width, c.height, lit ? 'rgba(170,80,0,0.16)' : 'rgba(20,30,45,0.07)', lit ? 11 : 9, lit ? 2.4 : 2.1);
  if (!lit) {
    // Warm pools under the night lamps.
    for (const [px, py] of [[160, 250], [700, 330], [1195, 250], [560, 620], [1000, 600]]) {
      const g = ctx.createRadialGradient(px, py, 10, px, py, 150);
      g.addColorStop(0, 'rgba(255,196,110,0.3)');
      g.addColorStop(1, 'rgba(255,196,110,0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - 150, py - 150, 300, 300);
    }
  }
  ctx.restore();
  // Every wall throws a hard, angular shadow down and to the right.
  ctx.fillStyle = lit ? 'rgba(120,70,10,0.3)' : 'rgba(25,32,46,0.32)';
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
  if (!lit) {
    backWall(ctx);
    // The areas named on the floor in dark stencil paint, readable but quiet.
    ctx.font = `900 28px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(28,36,50,0.5)';
    ctx.fillText('VAULT', 1195, 706);
    ctx.fillText('LOADING BAY', 150, 706);
  }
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
  const edgeLayer = document.createElement('canvas');
  edgeLayer.width = canvas.width;
  edgeLayer.height = canvas.height;
  const withOutline = (x, y, s, filter, draw) => withOutlineOn(ctx, x, y, s, filter, draw);

  /**
   * The torch beams: every wedge's light first, then every edge on top, so two beams that cross
   * stay two beams. Each is exactly the shape that catches (conePolygon, cut where a wall cuts it):
   * white-hot at the lamp, amber toward its rounded far end, red only while it is catching HALF.
   */
  function drawBeams(run, walls) {
    const beams = [];
    run.guards.forEach((w, i) => {
      if (!w.active) return;
      const torch = torchOf(w);
      const range = coneRange(run.patrol, w.kind);
      beams.push({ w, torch, range, pts: conePolygon(torch, range, walls, 96), catching: run.player.seenBy === i, alpha: canSee(w) ? 1 : w.arrive * 0.5 });
    });
    cones = beams.map((b) => b.pts.flatMap((v, k) => (k % 2 ? [] : toScreen(v, b.pts[k + 1]))));
    for (const b of beams) {
      ctx.save();
      ctx.globalAlpha = b.alpha;
      polyPath(ctx, b.pts);
      ctx.clip();
      ctx.drawImage(lit, 0, 0);
      drawDynamic(run, true);
      const g = ctx.createRadialGradient(b.torch.x, b.torch.y, 6, b.torch.x, b.torch.y, b.range);
      g.addColorStop(0, 'rgba(255,250,225,0.8)');
      g.addColorStop(0.3, b.catching ? 'rgba(255,120,90,0.35)' : 'rgba(255,200,90,0.2)');
      g.addColorStop(1, b.catching ? 'rgba(255,40,20,0.55)' : 'rgba(255,150,10,0.3)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.restore();
    }
    // One outline round the lit area, not round each wedge: every edge is stroked on a layer of
    // its own, then every wedge's inside is cut out of it, so where beams cross only the outer
    // edge of the union is left.
    const m = ctx.getTransform();
    const o = edgeLayer.getContext('2d');
    o.setTransform(1, 0, 0, 1, 0, 0);
    o.clearRect(0, 0, edgeLayer.width, edgeLayer.height);
    o.setTransform(m);
    o.lineJoin = 'round';
    for (const b of beams) {
      o.globalAlpha = b.alpha;
      polyPath(o, b.pts);
      o.strokeStyle = INK;
      o.lineWidth = 12;
      o.stroke();
      o.strokeStyle = b.catching ? '#ff3b2a' : '#ffa814';
      o.lineWidth = 6;
      o.stroke();
    }
    o.globalAlpha = 1;
    o.globalCompositeOperation = 'destination-out';
    for (const b of beams) {
      polyPath(o, b.pts);
      o.fill();
    }
    o.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(edgeLayer, 0, 0);
    ctx.restore();
  }

  /**
   * The room's light follows the patrol stage, so the danger shows with the panel covered: QUIET
   * cool and still; SUSPICIOUS warmer; ALARM red light sweeping the walls from the two beacons;
   * FULL RESPONSE the sweeps doubled and fast over a red wash. Drawn under the people.
   */
  function stageLight(run, t) {
    const W = VIEW.width;
    const top = FIELD.top;
    const H = VIEW.height - top;
    const stage = run.stage;
    const wash = { QUIET: 'rgba(60,100,190,0.07)', SUSPICIOUS: 'rgba(255,150,40,0.08)', ALARM: 'rgba(255,60,30,0.05)', 'FULL RESPONSE': 'rgba(255,30,20,0.11)' }[stage];
    ctx.fillStyle = wash;
    ctx.fillRect(0, top, W, H);
    if (stage !== 'ALARM' && stage !== 'FULL RESPONSE') return;
    const full = stage === 'FULL RESPONSE';
    for (const [bx, k] of [[330, 0], [1066, 1]]) {
      for (let j = 0; j < (full ? 2 : 1); j += 1) {
        const a = Math.PI / 2 + Math.sin(t * (full ? 2.6 : 1.5) + k * 2 + j * Math.PI) * 1.25;
        const g = ctx.createRadialGradient(bx, top, 20, bx, top, 900);
        g.addColorStop(0, `rgba(255,40,20,${full ? 0.3 : 0.2})`);
        g.addColorStop(1, 'rgba(255,40,20,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(bx, top);
        ctx.arc(bx, top, 900, a - 0.2, a + 0.2);
        ctx.closePath();
        ctx.fill();
      }
    }
    // The walls' lit tops go red.
    ctx.fillStyle = `rgba(255,50,30,${full ? 0.55 : 0.35 + 0.15 * Math.sin(t * 6)})`;
    for (const w of WALLS) ctx.fillRect(w.x + 4, w.y + 4, w.w - 8, Math.min(9, w.h - 8));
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

  /**
   * Everyone standing on the floor this moment, with how to draw them and the box they fill on the
   * floor plan (shared by the drawing, the popups that must keep clear of people, and the tests).
   */
  function castOf(run, t) {
    const cast = [];
    // NEW keeps to the dark corner of the bay until the getaway, then waves HALF in at the van.
    // NEW, the driver, stays at the wheel (drawn in the van's cab) until the last ten seconds,
    // then jumps down at the van's doors and waves HALF in.
    if (secondsLeft(run) <= 10) {
      const crescent = { x: 214, y: 540 };
      cast.push({ x: crescent.x, y: crescent.y, h: HEIGHTS.crew, draw: () => drawCrew(ctx, crescent.x, crescent.y, HEIGHTS.crew, { phase: 'crescent', fx: 1, wave: t }) });
    }
    // FULL kneels at the drill on the vault door (or loads the vault once it is open).
    const full = run.drill.open ? { x: 1150, y: 330 } : { x: 952, y: 380 };
    cast.push({ x: full.x, y: full.y, h: HEIGHTS.crew, draw: () => drawCrew(ctx, full.x, full.y, HEIGHTS.crew, { phase: 'full', fx: 1, kneel: !run.drill.open }) });
    run.guards.forEach((w, i) => {
      if (!w.active || w.kind === 'camera') return;
      const torch = torchOf(w);
      const spotted = run.player.seenBy === i;
      cast.push({ x: w.x, y: w.y, h: HEIGHTS.guard, guard: w, draw: () => {
        ctx.save();
        ctx.globalAlpha = w.arrive;
        // A guard whose beam is on HALF leans a step toward them, a red mark over the cap.
        const d = Math.hypot(run.player.x - w.x, run.player.y - w.y) || 1;
        const lean = spotted ? 10 : 0;
        ctx.translate(((run.player.x - w.x) / d) * lean, ((run.player.y - w.y) / d) * lean * 0.5);
        drawGuard(ctx, w.x, w.y, HEIGHTS.guard, { heading: w.heading, look: w.look, walk: w.step, tx: torch.x, ty: torch.y, alarm: run.patrol >= 1.55 });
        // Over the cap: ! while the beam is on HALF, ? while coming to look where HALF stood.
        if (spotted || w.visit) {
          const mx = w.x;
          const my = w.y - HEIGHTS.guard * 0.62 - 26;
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.arc(mx, my, 19, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = spotted ? '#ff3b2a' : '#ffb21e';
          ctx.beginPath();
          ctx.arc(mx, my, 15, 0, Math.PI * 2);
          ctx.fill();
          outlinedText(ctx, spotted ? '!' : '?', mx, my + 10, 28, spotted ? PAPER : INK, { align: 'center', width: 0.1 });
        }
        ctx.restore();
      } });
    });
    const p = run.player;
    cast.push({ x: p.x, y: p.y, h: HEIGHTS.half, top: halfTop(p.weight), half: true, draw: () => {
      const fx = Math.cos(p.facing) < -0.2 ? -1 : 1;
      // HALF stamped inside a heavy ink outline with a cream edge outside it, the one figure drawn so.
      withOutline(p.x, p.y, HEIGHTS.half, `${inkOutline(INK, 3)} ${inkOutline('#fff1d0', 2.5)}`, (c) => drawHalf(c, p.x, p.y, HEIGHTS.half, { fx, walk: p.walk, moving: p.moving, weight: p.weight, kinds: p.carry.filter((cc) => cc.kind !== 'cash').map((cc) => cc.kind) }));
    } });
    return cast;
  }

  /** What the last drawn frame put where on the screen: people's boxes and every placed word (for the tests). */
  let layout = null;
  /** This frame's beams in screen space (flat [x, y, ...] polygons), for keeping words off them. */
  let cones = [];
  /** Is the screen point (x, y) inside the flat polygon `pts`? */
  function inside(pts, x, y) {
    let hit = false;
    for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
      if ((pts[i + 1] > y) !== (pts[j + 1] > y) && x < ((pts[j] - pts[i]) * (y - pts[i + 1])) / (pts[j + 1] - pts[i + 1]) + pts[i]) hit = !hit;
    }
    return hit;
  }

  /** The screen box a standing person fills, head (or HALF's pile) to feet. */
  function personBox(c) {
    const k = c.h / 120;
    const [x0, y0] = toScreen(c.x - (c.half ? 50 : 32) * k, c.y + (c.top ?? -70) * k);
    const [x1, y1] = toScreen(c.x + (c.half ? 50 : 32) * k, c.y + 52 * k);
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

  /**
   * Draw a stack of `lines` ([text, size, fill]) beside the screen point `at`, `gap` px off it, on
   * the first side where the box covers no person and no other word (or the least-covered side),
   * inside the screen below the panel. `plate` backs it with a dark plate, `burst` with a comic burst.
   */
  function placeWords(lines, [ax, ay, tall = 0], gap, people, placed, alpha, plate = false, burst = false, sticky = null) {
    const widths = lines.map(([text, size]) => {
      const m = measure(ctx, text, size);
      return m.actualBoundingBoxLeft + m.actualBoundingBoxRight + size * 0.3;
    });
    const w = Math.max(...widths) + (burst ? 34 : 24);
    const h = lines.reduce((s, [, size]) => s + size * 1.12, 0) + (burst ? 24 : 14);
    const spots = [];
    // Just above the anchor first, then up and to the sides, then beside, then further out, so a
    // clear place is nearly always found.
    for (const g of [gap, gap + 60, gap + 140]) spots.push([ax, ay - g - h / 2], [ax + w * 0.45, ay - g - h / 2], [ax - w * 0.45, ay - g - h / 2], [ax + g + w / 2, ay - h * 0.55], [ax - g - w / 2, ay - h * 0.55], [ax, ay + tall + g + h / 2], [ax + g + w / 2, ay + h * 0.5], [ax - g - w / 2, ay + h * 0.5]);
    const boxAt = ([cx, cy]) => {
      const x = Math.max(8, Math.min(VIEW.width - 8 - w, cx - w / 2));
      const y = Math.max(PANEL.height + 6, Math.min(VIEW.height - 6 - h, cy - h / 2));
      return { x, y, w, h };
    };
    // A word on a cone costs as much as a word on a person: sample the box against every beam.
    const onCones = (b) => {
      let n = 0;
      for (let i = 0; i <= 4; i += 1) for (let j = 0; j <= 2; j += 1) if (cones.some((c) => inside(c, b.x + (b.w * i) / 4, b.y + (b.h * j) / 2))) n += 1;
      return (n * b.w * b.h) / 15;
    };
    // People first (a word on a person hides the game), then other words, then cones.
    const cost = (b) => people.reduce((s, q) => s + overlap(b, q) * 4, 0) + placed.reduce((s, q) => s + overlap(b, q), 0) + onCones(b);
    let best = null;
    let bestCost = Infinity;
    const order = sticky && sticky.side !== undefined ? [sticky.side, ...spots.keys()] : [...spots.keys()];
    for (const i of order) {
      const b = boxAt(spots[i]);
      const c = cost(b);
      if (c < bestCost) {
        best = { ...b, side: i };
        bestCost = c;
      }
      if (c === 0) break;
    }
    if (sticky) sticky.side = best.side;
    placed.push(best);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    const cx = best.x + w / 2;
    if (burst) {
      ctx.beginPath();
      const n = 18;
      for (let i = 0; i < n * 2; i += 1) {
        const a = (Math.PI * i) / n;
        const r = i % 2 ? 0.86 : 1.06 + ((i * 7) % 3) * 0.04;
        ctx.lineTo(cx + Math.cos(a) * (w / 2) * r, best.y + h / 2 + Math.sin(a) * (h / 2) * r);
      }
      ctx.closePath();
      ctx.fillStyle = '#1a0f08';
      ctx.fill();
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 4;
      ctx.stroke();
    } else if (plate) {
      ctx.fillStyle = 'rgba(14,9,6,0.88)';
      ctx.beginPath();
      ctx.roundRect(best.x, best.y, w, h, 10);
      ctx.fill();
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    let y = best.y + (burst ? 20 : 7);
    for (const [text, size, fill] of lines) {
      y += size * 0.95;
      outlinedText(ctx, text, cx, y, size, fill, { align: 'center', width: Math.max(5, size * 0.2) });
      y += size * 0.17;
    }
    ctx.restore();
  }

  /**
   * The floor, the loot, the cones and the cast for one moment of a run: the whole floor (at
   * FLOOR_VIEW), standing still, below the panel, so every guard and beam is in view.
   */
  function drawWorld(run, t) {
    ctx.fillStyle = INK;
    ctx.fillRect(0, PANEL.height, VIEW.width, VIEW.height - PANEL.height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, PANEL.height, VIEW.width, VIEW.height - PANEL.height);
    ctx.clip();
    ctx.translate(FLOOR_VIEW.x, FLOOR_VIEW.y);
    ctx.scale(FLOOR_VIEW.scale, FLOOR_VIEW.scale);
    ctx.translate(0, -FIELD.top);
    if (run.shake > 0) ctx.translate(Math.sin(t * 90) * run.shake * 5, Math.cos(t * 77) * run.shake * 5);
    ctx.drawImage(dark, 0, 0);
    drawDynamic(run, false);
    // The exit: the van's open back doors, the only place the haul counts, labelled as such.
    const hurry = run.stage === 'FULL RESPONSE' || secondsLeft(run) <= 10;
    drawVan(ctx, 26, VAN.y - 120, 190, 240, t, { hurry });
    ctx.save();
    ctx.beginPath();
    ctx.arc(VAN.x, VAN.y, VAN.r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,214,94,0.12)';
    ctx.fill();
    ctx.setLineDash([12, 9]);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.setLineDash([]);
    // EXIT stencilled on the van's side, low, where no guard's beat crosses it.
    const ey = VAN.y + 62;
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.roundRect(VAN.x - 190, ey - 30, 150, 52, 8);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.stroke();
    outlinedText(ctx, 'EXIT', VAN.x - 115, ey + 12, 38, INK, { align: 'center', width: 0.1 });
    ctx.restore();
    const walls = wallsOf(run);
    drawBeams(run, walls);
    drawDrill(ctx, DRILL.x, DRILL.y, 34, run.drill.progress, run.drill.jammed, run.drill.kick / DRILL.kickSeconds, t);
    if (run.drill.jammed) {
      // The jam, plain at the drill: a red ring round where to stand, pulsing.
      ctx.strokeStyle = RED;
      ctx.lineWidth = 5;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.arc(DRILL.x, DRILL.y, DRILL.kickRadius + 6 + Math.sin(t * 8) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // The floor a little darker away from HALF, so the eye lands on them.
    const p = run.player;
    {
      const dim = ctx.createRadialGradient(p.x, p.y, 120, p.x, p.y, 320);
      dim.addColorStop(0, 'rgba(0,0,0,0)');
      dim.addColorStop(1, 'rgba(20,28,40,0.1)');
      ctx.fillStyle = dim;
      ctx.fillRect(-40, FIELD.top, VIEW.width + 80, VIEW.height - FIELD.top);
    }
    // HALF's ring on the floor: how far out a beam can catch them (it grows with every bag),
    // white on ink, filling red as a beam fills the meter.
    const gr = rattleRadius(p.weight);
    const glow = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, gr + 40);
    glow.addColorStop(0, 'rgba(255,244,220,0.75)');
    glow.addColorStop(1, 'rgba(255,244,220,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, gr + 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.arc(p.x, p.y, gr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = p.seenBy >= 0 ? '#ff9a7a' : '#f4f0e6';
    ctx.stroke();
    if (p.suspicion > 0) {
      ctx.lineWidth = 9;
      ctx.strokeStyle = RED;
      ctx.beginPath();
      ctx.arc(p.x, p.y, gr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.suspicion);
      ctx.stroke();
    }
    if (!run.over) stageLight(run, t);
    for (const l of run.loot) drawLoot(ctx, l.x, l.y, l.kind, l.kind === 'cash' ? 44 : 46, Math.hypot(l.x - p.x, l.y - p.y) < 170);
    // The people, nearest the bottom drawn last.
    const cast = castOf(run, t).sort((a, b) => a.y - b.y);
    for (const c of cast) c.draw();
    for (const w of run.guards) if (w.active && w.kind === 'camera') drawCamera(ctx, w.x, w.y, w.look, 40, t);
    // ALARM and up: red beacons turning on the back wall.
    if (run.patrol >= 1.55 && !run.over) {
      for (const [bx, by] of [[330, FIELD.top - 14], [1066, FIELD.top - 14]]) {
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
    // Words on the floor, in screen space: each kept clear of every person (and of the panel).
    const people = cast.map((c) => personBox(c));
    const placed = [];
    // The drill's state, at the drill: its bore as a plate, or JAMMED with what to do.
    if (!run.drill.open) {
      const lines = run.drill.jammed
        ? [['DRILL JAMMED', 34, '#ff5a3a'], ...(run.drill.jamCount === 1 ? [['TOUCH IT TO RESTART', 24, PAPER]] : [])]
        : [[`DRILL ${Math.floor(run.drill.progress * 100)}%`, 24, GOLD]];
      placeWords(lines, toScreen(DRILL.x, DRILL.y), 70, people, placed, run.drill.jammed ? 1 : 0.92, !run.drill.jammed);
    }
    // One popup at a time: the newest money popup if there is one, else the newest of the rest.
    const isMoney = (pp) => pp.tone === 'risk' || pp.tone === 'gold' || pp.tone === 'bank';
    const pool = run.popups.filter((pp) => pp.tone !== 'stage');
    const money = pool.filter(isMoney);
    const shown = (money.length ? money : pool).reduce((best, pp) => (!best || pp.age < best.age ? pp : best), null);
    if (shown) {
      const pp = shown;
      const big = pp.tone === 'risk' || pp.tone === 'bank' || pp.tone === 'gold';
      const fill = pp.tone === 'risk' ? '#ffe36b' : pp.tone === 'bank' ? GOLD : pp.tone === 'close' ? '#ff8a6b' : pp.tone === 'gold' ? '#fff1c0' : GOLD;
      const [first, second] = pp.text.split('|');
      const lines = [[first, big ? 34 : 26, fill], ...(second ? [[second, 17, PAPER]] : [])];
      // Grabs and close calls sit just above HALF's head (or pile); banking by the van; the drill
      // and vault at the vault. Small, and never on a cone or a person.
      const hb = people[cast.findIndex((c) => c.half)];
      const at = pp.tone === 'risk' || pp.tone === 'gold' || pp.tone === 'close' ? [hb.x + hb.w / 2, hb.y, hb.h] : toScreen(pp.x, pp.y);
      placeWords(lines, at, 8 + pp.age * 16, people, placed, Math.max(0, Math.min(1, 2.2 - pp.age * 1.4)), false, big, pp);
    }
    layout = { people, words: placed, half: people[cast.findIndex((c) => c.half)], cones, popups: placed.length };
    // ALARM and up, red spills in at the edges; in the last ten seconds it throbs.
    const left = secondsLeft(run);
    if ((left <= 10 || run.patrol >= 1.55) && !run.over) {
      // Kept faint, so it never competes with the cones.
      const pulse = left <= 10 ? 0.12 + 0.07 * Math.sin(t * 10) : 0.07 + 0.02 * Math.sin(t * 5);
      const v = ctx.createRadialGradient(640, 408, 340, 640, 408, 760);
      v.addColorStop(0, 'rgba(255,40,20,0)');
      v.addColorStop(1, `rgba(255,40,20,${pulse})`);
      ctx.fillStyle = v;
      ctx.fillRect(0, PANEL.height, VIEW.width, VIEW.height - PANEL.height);
    }
    if (run.flash > 0) {
      ctx.fillStyle = `rgba(255,245,210,${run.flash * 0.45})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  /** The HUD band: $ IN THE VAN and what's in the bags, the clock, PATROL xN.NN with its named stage. */
  function drawHud(run, best, t) {
    // The controls, for the first seconds of a job, low on the floor and clear of everyone.
    // One fixed place, low in the middle of the floor, away from where HALF starts; it steps aside
    // (hides) while HALF walks under it.
    const text = 'ARROWS / WASD sneak  ·  bags go in the van  ·  M mute';
    const m = measure(ctx, text, 22);
    const bw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight + 28;
    const box = { x: 640 - bw / 2, y: 672, w: bw, h: 40 };
    if (run.time < 4 && layout && !(layout.people || []).some((q) => overlap(box, q) > 0)) {
      layout.words.push(box);
      ctx.save();
      ctx.globalAlpha = Math.min(1, 4 - run.time);
      ctx.fillStyle = 'rgba(14,9,6,0.88)';
      ctx.beginPath();
      ctx.roundRect(box.x, box.y, box.w, box.h, 10);
      ctx.fill();
      outlinedText(ctx, text, 640, 700, 22, PAPER, { align: 'center', width: 0.1 });
      ctx.restore();
    }
    const H = PANEL.height;
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, VIEW.width, H);
    outlinedText(ctx, 'IN THE VAN', 22, 24, 20, AMBER, { width: 0.1 });
    outlinedText(ctx, `$${money(run.banked)}`, 18, 72, 54, GOLD, { width: 2, stroke: INK });
    const sack = carrying(run);
    ctx.font = `900 54px ${FONT}`;
    const bx = Math.max(32 + ctx.measureText(`$${money(run.banked)}`).width, 170);
    if (sack > 0) {
      outlinedText(ctx, `+$${money(sack)}`, bx, 46, 30, CASH, { width: 0.1 });
      outlinedText(ctx, 'IN THE BAGS', bx, 72, 20, CASH, { width: 0.1 });
    }
    // The 60-second clock.
    const left = secondsLeft(run);
    const urgent = left <= 10;
    const secs = Math.ceil(left);
    const clock = `0:${String(Math.min(59, secs)).padStart(2, '0')}`;
    const cs = urgent ? 68 + Math.max(0, Math.sin(t * 10)) * 4 : 66;
    outlinedText(ctx, secs >= 60 ? '1:00' : clock, 640, 70, cs, urgent ? '#ff5a3a' : PAPER, { align: 'center', width: 2 });
    // The amber rule under the HUD burns down with the clock.
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(0, H - 6, VIEW.width, 6);
    ctx.fillStyle = urgent ? '#ff5a3a' : AMBER;
    ctx.fillRect(0, H - 6, VIEW.width * (left / RUN_SECONDS), 6);
    // Patrol speed and stage. A new stage is announced here, in the panel: the chip flashes.
    const col = STAGE_COLOR[run.stage];
    outlinedText(ctx, 'PATROL SPEED', 770, 24, 20, AMBER, { width: 0.1 });
    outlinedText(ctx, `x${run.patrol.toFixed(2)}`, 768, 72, 52, col, { width: 2 });
    const fresh = run.popups.find((pp) => pp.tone === 'stage' && run.time > 1);
    const flash = fresh && Math.floor(fresh.age * 6) % 2 === 0;
    const sx = 1002;
    ctx.fillStyle = flash ? PAPER : col;
    ctx.beginPath();
    ctx.roundRect(sx, 8, 264, 52, 12);
    ctx.fill();
    ctx.strokeStyle = fresh ? col : PAPER;
    ctx.lineWidth = fresh ? 5 : 3;
    ctx.stroke();
    const fs = fitSize(40, 236, (s) => {
      const m = measure(ctx, run.stage, s);
      return m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    });
    outlinedText(ctx, run.stage, sx + 132, 34 + fs * 0.36, fs, INK, { align: 'center', width: 0.1 });
    PATROL_STAGES.forEach((s, i) => {
      ctx.fillStyle = run.patrol >= s.from ? STAGE_COLOR[s.name] : 'rgba(255,214,94,0.2)';
      ctx.beginPath();
      ctx.arc(sx + 78 + i * 36, 69, 5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  /** The title screen: HALF pinned in the beam under the tower of bags, the title, one key, the hook. */
  function drawTitle(run, t) {
    drawNightTitle(ctx, VIEW.width, VIEW.height, t);
    keyButton(40, 436, 'PRESS SPACE', t, true);
  }

  /** The one bright key prompt, used on the title and on game over; `left` puts its left edge at x. */
  function keyButton(x, y, text, t, left = false) {
    const pulse = 1 + Math.sin(t * 5) * 0.04;
    ctx.save();
    ctx.font = `900 46px ${FONT}`;
    const half = ctx.measureText(text).width / 2 + 34;
    ctx.translate(left ? x + half * 1.04 : x, y);
    ctx.scale(pulse, pulse);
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
      // They fall at the photo's edges and the margins, never across the face or the score tiles.
      if (x > 590 && x < 1270 && y > 160 && y < 700) continue;
      if (x > 90 && x < 520 && y > 560 && y < 700) continue;
      // HALF's face (left) and the guard's (right) in the photo.
      if (x > 100 && x < 400 && y > 200 && y < 480) continue;
      if (x > 330 && x < 590 && y > 60 && y < 560) continue;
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
    // The torch flares every 2.4 s, as if the camera flash went off again.
    const pop = Math.max(0, 1 - (since % 2.4) / 0.35);
    drawKerbPanel(ctx, photo, caught, pop);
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
    const secs = Math.floor(run.time);
    const tally = caught ? `AT ${secs >= 60 ? '1:00' : `0:${String(secs).padStart(2, '0')}`}, ${run.stageReached}` : 'WITHOUT YOU';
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
    // One huge number: the haul, once.
    const haul = `$${money(run.banked)}`;
    outlinedText(ctx, 'IN THE VAN', 616, 222, 28, AMBER, { width: 0.1 });
    // (Under a NEW BEST banner the number stays low enough to clear it.)
    const hs = fitSize(isNewBest ? 136 : 176, 1252 - 616, (s) => {
      const m = measure(ctx, haul, s);
      return m.actualBoundingBoxLeft + m.actualBoundingBoxRight + 6;
    });
    outlinedText(ctx, haul, 616, 388, hs, GOLD, { width: 4, shadow: 8 });
    // A new best shouts; an old one is a quiet line.
    if (isNewBest) {
      ctx.save();
      ctx.translate(1120, 226);
      ctx.rotate(-0.12);
      const s = 1 + 0.06 * Math.sin(t * 7);
      ctx.scale(s, s);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.roundRect(-128, -34, 266, 66, 12);
      ctx.fill();
      ctx.fillStyle = '#3ee07a';
      ctx.beginPath();
      ctx.roundRect(-132, -40, 264, 64, 12);
      ctx.fill();
      outlinedText(ctx, 'NEW BEST!', 0, 8, 40, INK, { align: 'center', width: 0.1 });
      ctx.restore();
    } else outlinedText(ctx, `BEST $${money(best)}`, 1252, 222, 28, PAPER, { align: 'right', width: 0.1 });
    // The rank, a rubber stamp in words that say what the job was.
    const rank = rankFor(run.banked);
    ctx.save();
    ctx.translate(934, 516);
    ctx.rotate(-0.07);
    const rs = fitSize(58, 560, (s) => {
      const m = measure(ctx, rank, s);
      return m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    });
    ctx.strokeStyle = RED;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(-300, -52, 600, 92, 10);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-288, -42, 576, 72, 6);
    ctx.stroke();
    outlinedText(ctx, rank, 0, rs * 0.36 - 6, rs, '#ff5a40', { align: 'center', width: 0.1 });
    ctx.restore();
    keyButton(934, 646, 'SPACE: NEXT JOB', t);
    fallingNotes(since);
  }

  return { ctx, drawWorld, drawHud, drawTitle, drawGameOver, layout: () => layout };
}
