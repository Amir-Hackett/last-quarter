// The comic-ink renderer: the floor, the beams, the people, the HUD and the game-over screen.
import { AMBER, GOLD, INK, PAPER, RED, drawCamera, drawDrill, drawVan } from './ink-crew.js';
import { coneRange, conePolygon, torchOf } from './guard-cones.js';
import { CASH, SIZE, drawCrew, drawGuard, drawHalf, drawLoot, halfBoxes, halfReach } from './people-topdown.js';
import { drawGreedTitle, duffel } from './cover-greed.js';
import { drawArrestPhoto } from './plate-mask.js';
import { DOORS, DOOR_WIDTH, DRILL, FIELD, FLOOR_VIEW, GRILLES, PANEL, ROOMS, VAN, VIEW, WALLS, toScreen } from './bank-floor.js';
import { PATROL_STAGES, RUN_SECONDS, canSee, carrying, rankFor, rattleRadius, secondsLeft, wallsOf } from './stealth-run.js';

const FONT = '"Arial Black", "Arial Bold", Impact, "Helvetica Neue", sans-serif';
const STAGE_COLOR = { QUIET: '#ffd45e', SUSPICIOUS: '#ffab2e', ALARM: '#ff7a22', 'FULL RESPONSE': '#ff3b2a' };

/** Each room's inked floor, deep blue-green: [tone 1, tone 2, pattern, tile size]. */
const ROOM_FLOOR = [
  ['#1c2a2e', '#18252a', 'slab', 80],
  ['#243432', '#1f2d2c', 'plank', 26],
  ['#22343a', '#1a2a30', 'check', 54],
  ['#1d2b36', '#1a2731', 'carpet', 40],
  ['#1f3033', '#1b2a2e', 'tile', 32],
  ['#27343c', '#222e35', 'plate', 64],
];
const WARM = '#ffcf78';
const SOLID = [[322, 112, 358, 34], [30, 640, 70, 60], [106, 660, 56, 44], [326, 470, 20, 120], [730, 200, 110, 54], [900, 112, 96, 20], [958, 420, 42, 200], [705, 684, 250, 30], [800, 560, 90, 44], [1236, 150, 30, 120], [1236, 520, 30, 120]];
const mix = (c, d, k) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + parseInt(d.slice(i, i + 2), 16) * k)).join(',')})`;

function floorRooms(ctx, lit) {
  ROOMS.forEach((r, n) => {
    const [a, b, kind, s] = ROOM_FLOOR[n];
    const c1 = lit ? mix(a, '#ffe6a8', 0.66) : a;
    const c2 = lit ? mix(b, '#ffd98a', 0.6) : b;
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    ctx.fillStyle = c1;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = c2;
    ctx.strokeStyle = lit ? 'rgba(150,90,20,0.35)' : 'rgba(140,210,200,0.09)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let y = r.y, j = 0; y < r.y + r.h; y += s, j += 1) {
      for (let x = r.x - (kind === 'plank' && j % 2 ? s * 2 : 0), i = 0; x < r.x + r.w; x += kind === 'plank' ? s * 4 : s, i += 1) {
        if (kind === 'check' ? (i + j) % 2 : kind === 'plank' ? i % 2 : kind !== 'carpet' && (i + j) % 2) ctx.fillRect(x, y, kind === 'plank' ? s * 4 : s, s);
        if (kind !== 'carpet' && kind !== 'check') ctx.rect(x, y, kind === 'plank' ? s * 4 : s, s);
      }
    }
    ctx.stroke();
    if (kind === 'carpet') {
      ctx.strokeStyle = lit ? '#e0b060' : '#3c4f5e';
      ctx.lineWidth = 8;
      ctx.strokeRect(r.x + 34, r.y + 34, r.w - 68, r.h - 68);
    }
    if (kind === 'check') {
      // Marble diamonds set in the squares.
      ctx.fillStyle = lit ? 'rgba(255,250,230,0.35)' : 'rgba(150,200,200,0.07)';
      for (let y = r.y; y < r.y + r.h; y += s) for (let x = r.x; x < r.x + r.w; x += s) {
        polyPath(ctx, [x + s / 2, y + 6, x + s - 6, y + s / 2, x + s / 2, y + s - 6, x + 6, y + s / 2]);
        ctx.fill();
      }
    }
    if (kind === 'plate') {
      ctx.fillStyle = lit ? '#c9a95a' : '#56606c';
      for (let y = r.y + 8; y < r.y + r.h; y += s) for (let x = r.x + 8; x < r.x + r.w; x += s) for (const [dx, dy] of [[0, 0], [s - 20, 0], [0, s - 20], [s - 20, s - 20]]) ctx.fillRect(x + dx, y + dy, 4, 4);
    }
    if (kind === 'slab') {
      // Oil stains, and the hazard chevrons along the bay's edge.
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (const [x, y, rr] of [[90, 250, 30], [200, 620, 40], [60, 520, 22]]) {
        ctx.beginPath();
        ctx.ellipse(x, y, rr, rr * 0.6, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let y = r.y; y < r.y + r.h; y += 40) {
        ctx.fillStyle = lit ? '#ffc23a' : '#8a6a1c';
        polyPath(ctx, [r.x + r.w - 30, y, r.x + r.w - 12, y, r.x + r.w - 12, y + 18, r.x + r.w - 30, y + 38]);
        ctx.fill();
      }
    }
    if (!lit) {
      ctx.font = `900 20px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(160,220,210,0.2)';
      ctx.fillText(r.name, r.x + 24, r.y + r.h - 14);
    }
    ctx.restore();
  });
}

/** What stands in each room, drawn flat (none of it stops anyone). */
function furniture(ctx, lit) {
  const L = (c) => (lit ? mix(c, WARM, 0.55) : c);
  // A solid piece: hard shadow down-right, the body, a lit top edge, heavy ink.
  const box = (x, y, w, h, fill, r = 3) => {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x + 8, y + 8, w, h);
    ctx.fillStyle = L(fill);
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.fillStyle = L(mix(fill, '#ffffff', 0.35));
    ctx.fillRect(x + 4, y + 4, w - 8, Math.min(5, h / 4));
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.stroke();
  };
  const disc = (x, y, r, fill) => {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.arc(x + 6, y + 6, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = L(fill);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
  };
  const plant = (x, y) => {
    disc(x, y, 16, '#5a3a24');
    ctx.fillStyle = L('#2f7a4a');
    for (let k = 0; k < 7; k += 1) {
      const a = k * 0.9;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 14, y + Math.sin(a) * 14, 14, 6, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  };
  const BRASS = '#c9a24a';
  // Loading bay: pallets of crates and oil drums out of the way.
  box(30, 640, 70, 60, '#5a4630');
  box(106, 660, 56, 44, '#4e3c28');
  for (const [x, y] of [[270, 140], [270, 184]]) disc(x, y, 18, '#3a4a5c');
  // Tellers: the counter along the top wall, three lit windows with brass frames; rope posts.
  box(322, 112, 358, 34, '#4a3424');
  for (const x of [350, 470, 590]) {
    ctx.fillStyle = lit ? '#fff2c8' : '#5e8a96';
    ctx.fillRect(x, 116, 62, 14);
    ctx.strokeStyle = L(BRASS);
    ctx.lineWidth = 3;
    ctx.strokeRect(x, 116, 62, 14);
  }
  ctx.strokeStyle = L('#8a2a2a');
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(340, 222);
  ctx.quadraticCurveTo(390, 236, 440, 222);
  ctx.quadraticCurveTo(490, 236, 540, 222);
  ctx.stroke();
  for (const x of [340, 440, 540]) disc(x, 222, 7, BRASS);
  // Lobby: a deep red rug, a bench on the wall, plants in the corners.
  ctx.fillStyle = L('#4a1e22');
  ctx.fillRect(420, 500, 170, 130);
  ctx.strokeStyle = L('#a0683a');
  ctx.lineWidth = 4;
  ctx.strokeRect(430, 510, 150, 110);
  box(326, 470, 20, 120, '#4a3424');
  plant(345, 440);
  plant(660, 690);
  // Office: the manager's desk with a green lamp, a bookshelf, a chair.
  box(730, 200, 110, 54, '#5a3a22');
  disc(785, 276, 14, '#24303e');
  ctx.fillStyle = lit ? '#b8ffcf' : '#2fa866';
  ctx.beginPath();
  ctx.arc(748, 216, 8, 0, Math.PI * 2);
  ctx.fill();
  box(900, 112, 96, 20, '#4a3424');
  ctx.fillStyle = L('#6a3030');
  for (let x = 906; x < 990; x += 12) ctx.fillRect(x, 115, 8, 14);
  // Deposit boxes: walls of small brass doors, and the table in the middle.
  for (const [x0, y0, w, h] of [[958, 420, 42, 200], [705, 684, 250, 30]]) {
    box(x0, y0, w, h, '#8c7440', 2);
    ctx.strokeStyle = 'rgba(20,14,8,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = x0; x < x0 + w; x += 14) ctx.rect(x, y0, 14, h);
    for (let y = y0; y < y0 + h; y += 14) ctx.rect(x0, y, w, 14);
    ctx.stroke();
  }
  box(800, 560, 90, 44, '#3a4452');
  // Vault: gold racks on the far wall and the great round door swung open, shining.
  for (const y of [150, 520]) box(1236, y, 30, 120, '#5d6372', 2);
  ctx.fillStyle = L('#f2c14e');
  for (const y of [160, 190, 220, 250, 530, 560, 590, 620]) ctx.fillRect(1240, y, 22, 10);
  const vx = 1205;
  const vy = 330;
  disc(vx, vy, 62, '#8e98a8');
  const sh = ctx.createRadialGradient(vx - 20, vy - 24, 4, vx, vy, 62);
  sh.addColorStop(0, lit ? 'rgba(255,255,240,0.9)' : 'rgba(230,240,255,0.55)');
  sh.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(vx, vy, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  for (const r of [46, 20]) {
    ctx.beginPath();
    ctx.arc(vx, vy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let k = 0; k < 3; k += 1) {
    const a = (k * Math.PI) / 3;
    ctx.moveTo(vx - Math.cos(a) * 40, vy - Math.sin(a) * 40);
    ctx.lineTo(vx + Math.cos(a) * 40, vy + Math.sin(a) * 40);
  }
  ctx.stroke();
  disc(vx, vy, 10, BRASS);
}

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

/** A wall: dark ink with a lighter top edge (where the stage's colour shows in play). */
function wallBlock(ctx, w, lit) {
  ctx.fillStyle = lit ? '#7a6a58' : '#3a4a5c';
  ctx.fillRect(w.x, w.y, w.w, w.h);
  ctx.fillStyle = lit ? '#ffe0a0' : '#8fa8c4';
  ctx.fillRect(w.x + 4, w.y + 4, w.w - 8, Math.min(6, w.h - 8));
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.strokeRect(w.x, w.y, w.w, w.h);
}

function makeLayer(lit) {
  const c = document.createElement('canvas');
  c.width = VIEW.width;
  c.height = VIEW.height;
  const ctx = c.getContext('2d');
  floorRooms(ctx, lit);
  furniture(ctx, lit);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, FIELD.top, VIEW.width, VIEW.height - FIELD.top);
  ctx.clip();
  halftone(ctx, c.width, c.height, lit ? 'rgba(190,110,0,0.16)' : 'rgba(140,200,200,0.05)', lit ? 11 : 9, lit ? 2.2 : 2);
  ctx.restore();
  // Every wall throws a hard, angular shadow down and to the right.
  ctx.fillStyle = lit ? 'rgba(120,70,10,0.4)' : 'rgba(0,0,0,0.45)';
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
  ctx.fillStyle = '#0b1430';
  ctx.fillRect(0, FIELD.top, 14, VIEW.height - FIELD.top);
  ctx.fillStyle = INK;
  ctx.fillRect(14, FIELD.top, 6, VIEW.height - FIELD.top);
  if (!lit) backWall(ctx);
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

function measure(ctx, text, size) {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  return ctx.measureText(text);
}

function fitSize(size, room, extent) {
  let s = size;
  for (let i = 0; i < 12; i += 1) {
    const w = extent(s);
    if (w <= room) return s;
    s = Math.min(s - 0.25, Math.floor(s * (room / w) * 4) / 4);
  }
  return s;
}

function inkOutline(color, w) {
  return `drop-shadow(${w}px 0 0 ${color}) drop-shadow(-${w}px 0 0 ${color}) drop-shadow(0 ${w}px 0 ${color}) drop-shadow(0 -${w}px 0 ${color})`;
}

let spriteCanvas = null;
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
  // The halftone grain laid over every beam.
  const dots = document.createElement('canvas');
  dots.width = dots.height = 9;
  const dc = dots.getContext('2d');
  dc.fillStyle = 'rgba(110,50,0,0.4)';
  dc.arc(4.5, 4.5, 1.7, 0, Math.PI * 2);
  dc.fill();
  const grain = ctx.createPattern(dots, 'repeat');
  const photos = [];

  /** The beams, exactly the shapes that catch: hot at the lamp, red only while catching HALF. */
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
      // Counters, desks and everyone in the beam throw hard shadows away from the torch.
      ctx.fillStyle = 'rgba(12,6,2,0.6)';
      ctx.beginPath();
      for (const [x, y, w, h] of SOLID) {
        const a = Math.atan2(y + h / 2 - b.torch.y, x + w / 2 - b.torch.x);
        for (let k = 1; k < 7; k += 1) ctx.rect(x + Math.cos(a) * k * 7, y + Math.sin(a) * k * 7, w, h);
      }
      ctx.fill();
      furniture(ctx, true);
      for (const q of [run.player, ...run.guards.filter((g) => g.active && g.kind !== 'camera' && g !== b.w)]) {
        const a = Math.atan2(q.y - b.torch.y, q.x - b.torch.x);
        ctx.beginPath();
        ctx.ellipse(q.x + Math.cos(a) * 46, q.y + Math.sin(a) * 46, 48, 24, a, 0, Math.PI * 2);
        ctx.fill();
      }
      const g = ctx.createRadialGradient(b.torch.x, b.torch.y, 6, b.torch.x, b.torch.y, b.range);
      g.addColorStop(0, 'rgba(255,250,225,0.8)');
      g.addColorStop(0.3, b.catching ? 'rgba(255,50,30,0.5)' : 'rgba(255,200,90,0.2)');
      g.addColorStop(1, b.catching ? 'rgba(235,20,10,0.65)' : 'rgba(255,150,10,0.3)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = grain;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      // A hot centre line down the beam.
      const cl = ctx.createLinearGradient(b.torch.x, b.torch.y, b.torch.x + Math.cos(b.torch.look) * b.range, b.torch.y + Math.sin(b.torch.look) * b.range);
      cl.addColorStop(0, 'rgba(255,255,245,0.95)');
      cl.addColorStop(1, 'rgba(255,255,245,0)');
      ctx.strokeStyle = cl;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.torch.x, b.torch.y);
      ctx.lineTo(b.torch.x + Math.cos(b.torch.look) * b.range, b.torch.y + Math.sin(b.torch.look) * b.range);
      ctx.stroke();
      ctx.restore();
    }
    // One outline round the union: edges on a layer, every wedge's inside cut out.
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

  /** The danger lives in the walls: wall tops and door frames take the stage's colour. */
  function dangerWalls(run, t) {
    const s = run.stage;
    const pulse = s === 'FULL RESPONSE' ? (Math.sin(t * 12) > 0 ? 1 : 0.45) : s === 'ALARM' ? 0.65 + 0.35 * Math.sin(t * 6) : 1;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = s === 'QUIET' ? '#8fb4e8' : STAGE_COLOR[s];
    for (const w of WALLS) ctx.fillRect(w.x + 4, w.y + 4, w.w - 8, Math.min(6, w.h - 8));
    for (const d of DOORS) {
      if (d.grille && run.drill.open) continue;
      for (const k of [-1, 1]) {
        const [x, y] = d.axis === 'x' ? [d.x - 14, d.y + k * (DOOR_WIDTH / 2 + 3) - 6] : [d.x + k * (DOOR_WIDTH / 2 + 3) - 6, d.y - 14];
        ctx.fillRect(x, y, d.axis === 'x' ? 28 : 12, d.axis === 'x' ? 12 : 28);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawDynamic(run, litPass) {
    if (run.drill.open) return;
    for (const g of GRILLES) {
      ctx.fillStyle = litPass ? '#8a8e9a' : '#3a3e4a';
      ctx.fillRect(g.x, g.y, g.w, g.h);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.strokeRect(g.x, g.y, g.w, g.h);
      ctx.fillStyle = litPass ? '#e6e9f0' : '#9aa0ae';
      for (let y = g.y + 8; y < g.y + g.h; y += 14) ctx.fillRect(g.x + 3, y, g.w - 6, 4);
    }
  }

  /** Everyone on the floor now, how to draw them, and the box each fills. */
  function castOf(run, t) {
    const cast = [];
    // NEW, the driver, stays in the cab until the last ten seconds, then waves HALF in.
    if (secondsLeft(run) <= 10) {
      const crescent = { x: 214, y: 540 };
      cast.push({ x: crescent.x, y: crescent.y, r: SIZE.crew * 0.8, draw: () => drawCrew(ctx, crescent.x, crescent.y, { phase: 'crescent', face: 0, wave: t }) });
    }
    // FULL kneels at the drill on the vault door (or loads the vault once it is open).
    const full = run.drill.open ? { x: 1120, y: 330 } : { x: 930, y: 250 };
    cast.push({ x: full.x, y: full.y, r: SIZE.crew * 0.8, draw: () => drawCrew(ctx, full.x, full.y, { phase: 'full', face: 0, kneel: !run.drill.open }) });
    run.guards.forEach((w, i) => {
      if (!w.active || w.kind === 'camera') return;
      const torch = torchOf(w);
      const spotted = run.player.seenBy === i;
      cast.push({ x: w.x, y: w.y, r: SIZE.guard * 0.6, guard: w, draw: () => {
        ctx.save();
        ctx.globalAlpha = w.arrive;
        const startle = w.chase && w.chase.t < 0.3 ? 1 - w.chase.t / 0.3 : 0;
        drawGuard(ctx, w.x, w.y, { heading: w.heading, feet: w.feet ?? w.heading, look: w.look, walk: w.step, tx: torch.x, ty: torch.y, alarm: run.patrol >= 1.55, back: startle * 10, run: !!(w.chase || (w.visit && w.visit.run)), name: w.name });
        // Beside the cap: ! while the beam is on HALF, ? while coming to look where HALF stood.
        if (spotted || w.visit) {
          const mx = w.x + 30;
          const my = w.y - 44;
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
    const reach = halfReach(p.weight);
    // Under the top wall the pile swings sideways.
    let bk = Math.atan2(Math.sin(p.back ?? p.face), Math.cos(p.back ?? p.face));
    const to = Math.cos(bk) < 0 ? Math.PI : 0;
    let boxes;
    for (let i = 0; (boxes = halfBoxes(p.weight, bk, p.dash > 0)) && i < 12 && p.y + Math.min(...boxes.map(([, y, r]) => y - r)) < 50; i += 1) bk += (to - bk) * 0.3;
    cast.push({ x: p.x, y: p.y, r: reach, boxes, half: true, draw: () => {
      const opts = { face: p.face, back: bk, walk: p.walk, moving: p.moving, weight: p.weight, kinds: p.carry.map((cc) => cc.kind), dash: p.dash > 0 ? [p.dx, p.dy] : null, skid: p.skid || 0 };
      // The dash: three fading copies behind, speed lines along the way it shoots.
      if (p.trail.length > 1) {
        ctx.save();
        [0.2, 0.5, 0.8].forEach((u) => {
          const [x, y] = p.trail[Math.floor(u * (p.trail.length - 1))];
          ctx.globalAlpha = 0.15 + 0.3 * u;
          drawHalf(ctx, x, y, { ...opts, ghost: true });
        });
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (const k of [-30, -10, 10, 30]) {
          const [x0, y0] = p.trail[0];
          ctx.moveTo(x0 - p.dy * k, y0 + p.dx * k);
          ctx.lineTo(p.x - p.dx * 50 - p.dy * k, p.y - p.dy * 50 + p.dx * k);
        }
        ctx.stroke();
      }
      withOutline(p.x, p.y, reach, `${inkOutline(INK, 3)} ${inkOutline('#fff1d0', 2.5)}`, (c) => drawHalf(c, p.x, p.y, opts));
    } });
    return cast;
  }

  let layout = null;
  let cones = [];
  function inside(pts, x, y) {
    let hit = false;
    for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
      if ((pts[i + 1] > y) !== (pts[j + 1] > y) && x < ((pts[j] - pts[i]) * (y - pts[i + 1])) / (pts[j + 1] - pts[i + 1]) + pts[i]) hit = !hit;
    }
    return hit;
  }

  function personBox(c) {
    const b = c.boxes || [[0, 0, c.r]];
    const [x0, y0] = toScreen(c.x + Math.min(...b.map(([x, , r]) => x - r)), c.y + Math.min(...b.map(([, y, r]) => y - r)));
    const [x1, y1] = toScreen(c.x + Math.max(...b.map(([x, , r]) => x + r)), c.y + Math.max(...b.map(([, y, r]) => y + r)));
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

  /** Words beside `at`, `gap` px off, on the first side covering no person or word. */
  function placeWords(lines, [ax, ay, tall = 0], gap, people, placed, alpha, plate = false, burst = false, sticky = null, beside = false) {
    const widths = lines.map(([text, size]) => {
      const m = measure(ctx, text, size);
      return m.actualBoundingBoxLeft + m.actualBoundingBoxRight + size * 0.3;
    });
    const w = Math.max(...widths) + (burst ? 34 : 24);
    const h = lines.reduce((s, [, size]) => s + size * 1.12, 0) + (burst ? 24 : 14);
    const spots = [];
    for (const g of [gap, gap + 60, gap + 140, gap + 220]) spots.push([ax, ay - g - h / 2], [ax + w * 0.45, ay - g - h / 2], [ax - w * 0.45, ay - g - h / 2], [ax + g + w / 2, ay - h * 0.55], [ax - g - w / 2, ay - h * 0.55], [ax, ay + tall + g + h / 2], [ax + g + w / 2, ay + h * 0.5], [ax - g - w / 2, ay + h * 0.5]);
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
    const cost = (b) => people.reduce((s, q) => s + overlap(b, q) * 4, 0) + placed.reduce((s, q) => s + overlap(b, q) * 40, 0) + onCones(b);
    let best = null;
    let bestCost = Infinity;
    const keys = beside ? [3, 4, ...spots.keys()] : [...spots.keys()];
    const order = sticky && sticky.side !== undefined ? [sticky.side, ...keys] : keys;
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
    for (const q of placed) if (overlap(best, q)) best.y = best.y > q.y ? q.y + q.h + 2 : q.y - h - 2;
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
    if (!run.drill.open) drawDrill(ctx, DRILL.x, DRILL.y, 28, run.drill.progress, run.drill.jammed, run.drill.kick / DRILL.kickSeconds, t);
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
    if (!run.over) dangerWalls(run, t);
    const p = run.player;
    // HALF's ring: how far out a beam catches (growing with every bag), filling red with the meter.
    const gr = rattleRadius(p.weight);
    const glow = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, gr + 40);
    glow.addColorStop(0, 'rgba(255,222,160,0.6)');
    glow.addColorStop(1, 'rgba(255,200,120,0)');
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
    for (const l of run.loot) {
      // A bag thrown off in a dash flies back in an arc, spinning.
      if (l.from && l.age < 0.35) {
        const k = l.age / 0.35;
        const x = l.from.x + (l.x - l.from.x) * k;
        const y = l.from.y + (l.y - l.from.y) * k - Math.sin(Math.PI * k) * 70;
        ctx.save();
        ctx.translate(x, y - 30);
        ctx.rotate(k * 7);
        drawLoot(ctx, 0, 0, l.kind, 34);
        ctx.restore();
        continue;
      }
      if (l.from && l.age < 0.8) {
        const u = (l.age - 0.35) / 0.45;
        ctx.fillStyle = `rgba(240,232,214,${0.8 * (1 - u)})`;
        for (let i = 0; i < 6; i += 1) {
          ctx.beginPath();
          ctx.arc(l.x + Math.cos(i) * (20 + 30 * u), l.y + Math.sin(i) * (14 + 22 * u), 9 - 5 * u, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      drawLoot(ctx, l.x, l.y, l.kind, l.dropped ? 36 : 42, Math.hypot(l.x - p.x, l.y - p.y) < 140, l.dropped, 0, 0.5 + 0.5 * Math.abs(Math.sin(t * 2.5 + l.x)));
    }
    const cast = castOf(run, t).sort((a, b) => a.y - b.y);
    for (const c of cast) c.draw();
    for (const w of run.guards) if (w.active && w.kind === 'camera') drawCamera(ctx, w.x, w.y, w.look, 40, t);
    // Notes flutter out of the bags while HALF moves, trailing behind.
    if (p.carry.length && p.moving) {
      const bk = p.back ?? p.face;
      for (let i = 0; i < 5; i += 1) {
        const u = (t * 1.6 + i / 5) % 1;
        const d = halfReach(p.weight) * 0.7 + u * 70;
        ctx.globalAlpha = 1 - u;
        note(p.x - Math.cos(bk) * d + Math.sin(t * 5 + i) * 16, p.y - Math.sin(bk) * d + Math.cos(t * 4 + i) * 16, t * 6 + i, 0.3 + 0.7 * Math.abs(Math.cos(t * 7 + i)));
        ctx.globalAlpha = 1;
      }
    }
    // A grab pops: a gold ring and rays burst from HALF.
    const grab = run.popups.find((pp) => (pp.tone === 'risk' || pp.tone === 'gold') && pp.age < 0.35);
    if (grab) {
      const u = grab.age / 0.35;
      ctx.strokeStyle = `rgba(255,214,94,${1 - u})`;
      ctx.lineWidth = 7 * (1 - u) + 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 40 + 110 * u, 0, Math.PI * 2);
      for (let i = 0; i < 10; i += 1) {
        const a = (i * Math.PI) / 5;
        ctx.moveTo(p.x + Math.cos(a) * (60 + 110 * u), p.y + Math.sin(a) * (60 + 110 * u));
        ctx.lineTo(p.x + Math.cos(a) * (90 + 130 * u), p.y + Math.sin(a) * (90 + 130 * u));
      }
      ctx.stroke();
    }
    // ALARM and up: red beacons turning on the back wall, never over the floor.
    if (run.patrol >= 1.55 && !run.over) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-40, 0, 1360, FIELD.top);
      ctx.clip();
      for (const bx of [170, 500, 850, 1180]) {
        const by = FIELD.top - 22;
        const a = t * 5 + bx;
        ctx.fillStyle = 'rgba(255,50,30,0.4)';
        for (const k of [0, Math.PI]) {
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.arc(bx, by, 160, a + k - 0.35, a + k + 0.35);
          ctx.fill();
        }
        ctx.fillStyle = '#ff3b2a';
        ctx.beginPath();
        ctx.arc(bx, by, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
    const people = cast.map((c) => personBox(c));
    // Words keep 10 px off HALF.
    const room = people.map((b, i) => (cast[i].half ? { x: b.x - 10, y: b.y - 10, w: b.w + 20, h: b.h + 20 } : b));
    const placed = [];
    // The drill's state, at the drill: its bore as a plate, or JAMMED with what to do.
    if (!run.drill.open) {
      const lines = run.drill.jammed
        ? [['DRILL JAMMED', 34, '#ff5a3a'], ...(run.drill.jamCount === 1 ? [['TOUCH IT TO RESTART', 24, PAPER]] : [])]
        : [[`DRILL ${Math.floor(run.drill.progress * 100)}%`, 24, GOLD]];
      placeWords(lines, toScreen(DRILL.x, DRILL.y), 70, room, placed, run.drill.jammed ? 1 : 0.92, !run.drill.jammed);
    }
    // One popup at a time, money first.
    const isMoney = (pp) => pp.tone === 'risk' || pp.tone === 'gold' || pp.tone === 'bank';
    const pool = run.popups.filter((pp) => pp.tone !== 'stage');
    const money = pool.filter(isMoney);
    const shown = (money.length ? money : pool).reduce((best, pp) => (!best || pp.age < best.age ? pp : best), null);
    if (shown) {
      const pp = shown;
      const big = pp.tone === 'risk' || pp.tone === 'bank' || pp.tone === 'gold';
      const fill = pp.tone === 'risk' ? '#ffe36b' : pp.tone === 'bank' ? GOLD : pp.tone === 'close' || pp.tone === 'hear' ? '#ff8a6b' : pp.tone === 'gold' ? '#fff1c0' : GOLD;
      const [first, second] = pp.text.split('|');
      const lines = [[first, big ? 34 : 26, fill], ...(second ? [[second, 17, PAPER]] : [])];
      // Grabs and close calls beside HALF with a clear gap; the rest where they happened.
      const hb = people[cast.findIndex((c) => c.half)];
      const onHalf = pp.tone === 'risk' || pp.tone === 'gold' || pp.tone === 'close';
      const at = onHalf ? [hb.x + hb.w / 2, hb.y + hb.h * 0.45, 0] : toScreen(pp.x, pp.y);
      placeWords(lines, at, onHalf ? hb.w / 2 + 14 + pp.age * 10 : 8 + pp.age * 16, room, placed, Math.max(0, Math.min(1, 2.2 - pp.age * 1.4)), false, big, pp, onHalf);
    }
    layout = { people, words: placed, half: people[cast.findIndex((c) => c.half)], cones, popups: placed.length };
    if (run.flash > 0) {
      ctx.fillStyle = `rgba(255,245,210,${run.flash * 0.45})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  /** The HUD band: $ IN THE VAN and what's in the bags, the clock, PATROL xN.NN with its named stage. */
  function drawHud(run, best, t) {
    // The controls, for the first seconds, hidden while HALF is under them.
    const text = 'ARROWS move  ·  SPACE / SHIFT dash (costs a bag)  ·  bags go in the van';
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

  function drawTitle(run, t) {
    drawGreedTitle(ctx, VIEW.width, VIEW.height, t);
    keyButton(215, 548, 'PRESS SPACE', t);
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

  function note(x, y, rot, sy, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(s, s * sy);
    ctx.fillStyle = INK;
    ctx.fillRect(-13, -6, 29, 15);
    ctx.fillStyle = CASH;
    ctx.fillRect(-14, -7, 29, 15);
    ctx.fillStyle = '#f2fff6';
    ctx.fillRect(-3, -7, 6, 15);
    ctx.restore();
  }

  function fallingNotes(since) {
    for (let i = 0; i < 26; i += 1) {
      const seedX = (i * 397) % 1280;
      const speed = 150 + ((i * 53) % 90);
      const y = -60 + ((since * speed + i * 211) % 840);
      const x = seedX + Math.sin(since * 2 + i) * 40;
      if (x > 590 && x < 1270 && y > 160 && y < 700) continue;
      if (x > 90 && x < 520 && y > 560 && y < 700) continue;
      if (x > 100 && x < 400 && y > 200 && y < 480) continue;
      if (x > 330 && x < 590 && y > 60 && y < 560) continue;
      note(x, y, Math.sin(since * 3 + i * 1.7) * 1.2, Math.max(0.2, Math.abs(Math.cos(since * 4 + i))), 2);
    }
  }

  function drawGameOver(run, best, isNewBest, t, since = 1) {
    drawWorld(run, t);
    ctx.fillStyle = 'rgba(8,12,22,0.84)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const caught = run.endReason === 'caught';
    const fx = 304;
    const photo = { x: 24, y: 24, w: 560, h: 672 };
    const pop = caught ? Math.max(0, 1 - (since % 2.4) / 0.35) : 0;
    ctx.save();
    ctx.beginPath();
    ctx.rect(photo.x, photo.y, photo.w, photo.h);
    ctx.fillStyle = caught ? '#4c5874' : '#1a2236';
    ctx.fill();
    ctx.clip();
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
    const g = ctx.createRadialGradient(fx + 50, 230, 10, fx + 30, 270, 520 + 120 * pop);
    if (caught) {
      g.addColorStop(0, 'rgba(255,252,236,1)');
      g.addColorStop(0.3, `rgba(255,214,140,${0.75 + 0.25 * pop})`);
      g.addColorStop(0.7, `rgba(255,181,46,${0.25 + 0.3 * pop})`);
    } else {
      g.addColorStop(0, 'rgba(190,210,255,0.75)');
      g.addColorStop(0.5, 'rgba(90,110,170,0.35)');
    }
    g.addColorStop(1, 'rgba(6,10,20,0.35)');
    ctx.fillStyle = g;
    ctx.fillRect(photo.x, photo.y, photo.w, photo.h);
    ctx.fillStyle = '#1a2236';
    ctx.fillRect(photo.x, 600, photo.w, photo.h);
    if (!caught) {
      // The van gone down the road: two red tail-lights, small, far behind HALF.
      for (const x of [452, 500]) {
        const tl = ctx.createRadialGradient(x, 300, 0, x, 300, 30);
        tl.addColorStop(0, 'rgba(255,80,60,1)');
        tl.addColorStop(1, 'rgba(255,40,20,0)');
        ctx.fillStyle = tl;
        ctx.fillRect(x - 30, 270, 60, 60);
      }
    }
    if (!photos[+caught]) {
      const c = (photos[+caught] = document.createElement('canvas'));
      c.width = VIEW.width;
      c.height = VIEW.height;
      const x = c.getContext('2d');
      x.filter = 'brightness(0)';
      x.globalAlpha = 0.5;
      drawArrestPhoto(x, fx - 50, 452, 1.1, caught);
      x.filter = 'none';
      x.globalAlpha = 1;
      drawArrestPhoto(x, fx, 440, 1.1, caught);
      for (const [bx, by, rx, rot, leak] of [[86, 560, 74, -0.25, true], [520, 566, 70, 0.3, false], [150, 640, 86, 0.08, false], [470, 644, 90, -0.1, true]]) duffel(x, bx, by, rx, rx * 0.5, rot, leak && caught);
    }
    ctx.drawImage(photos[+caught], 0, 0);
    ctx.restore();
    if (caught) {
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
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 12;
    ctx.strokeRect(photo.x, photo.y, photo.w, photo.h);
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
    const hg = ctx.createLinearGradient(0, -92, 0, 0);
    hg.addColorStop(0, caught ? '#ffd0a0' : '#fff2a8');
    hg.addColorStop(1, caught ? '#ff3b1e' : '#f08a12');
    // Measured as drawn and fitted between x 612 and 1252.
    const word = caught ? 'CAUGHT' : "TIME'S UP";
    const slant = 0.18;
    const headSize = fitSize(120, 1252 - 612, (s) => {
      const k = s / 120;
      const m = measure(ctx, word, s);
      const half = 10 * k;
      return 8 * k + m.actualBoundingBoxRight + half + slant * (m.actualBoundingBoxAscent + half - 8 * k);
    });
    ctx.save();
    ctx.translate(612, 146);
    ctx.transform(1, 0, -slant, 1, 0, 0);
    ctx.fillStyle = hg;
    outlinedText(ctx, word, 0, 0, headSize, hg, { width: 20 * (headSize / 120), shadow: 8 * (headSize / 120) });
    ctx.restore();
    const haul = `$${money(run.banked)}`;
    outlinedText(ctx, 'IN THE VAN', 616, 222, 28, AMBER, { width: 0.1 });
    const hs = fitSize(isNewBest ? 136 : 176, 1252 - 616, (s) => {
      const m = measure(ctx, haul, s);
      return m.actualBoundingBoxLeft + m.actualBoundingBoxRight + 6;
    });
    outlinedText(ctx, haul, 616, 388, hs, GOLD, { width: 4, shadow: 8 });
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
