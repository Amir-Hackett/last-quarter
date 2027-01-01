// The title: HALF runs for the van under far too many bags as the guard's torch finds the pile.
import { drawPlateMask } from './plate-mask.js';

const INK = '#0a1020';
const NIGHT = '#131c30';
const AMBER = '#ffb52e';
const BONE = '#f1ead8';
const RED = '#e8392a';
const CASH = '#52e08c';
const FONT = '"Arial Black", "Arial Bold", Impact, "Helvetica Neue", sans-serif';
/** The torch lens, and the cone it throws: wide enough to take the whole pile and the trailing heel. */
const TORCH = { x: 952, y: 338 };
const BEAM = { from: 2.45, to: 3.45 };

function poly(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

/** Fill a path, then stroke it in ink. */
function inked(ctx, path, fill, width = 5) {
  path();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.stroke();
}

/** Is a point inside the torch's cone? */
function inBeam(x, y) {
  const a = Math.atan2(y - TORCH.y, x - TORCH.x);
  const u = a < 0 ? a + Math.PI * 2 : a;
  return u >= BEAM.from && u <= BEAM.to;
}

function beamPath(ctx, far = 1700) {
  ctx.beginPath();
  ctx.moveTo(TORCH.x, TORCH.y);
  ctx.lineTo(TORCH.x + Math.cos(BEAM.from) * far, TORCH.y + Math.sin(BEAM.from) * far);
  ctx.lineTo(TORCH.x + Math.cos(BEAM.to) * far, TORCH.y + Math.sin(BEAM.to) * far);
  ctx.closePath();
}

/** The bay at night, the floor, the cone of light and its halftone screen. */
function drawBay(ctx, w, h) {
  ctx.fillStyle = NIGHT;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#18233a';
  for (let x = 300; x < w; x += 160) ctx.fillRect(x, 0, 6, 610);
  ctx.fillStyle = '#0e1526';
  ctx.fillRect(0, 610, w, h - 610);
  ctx.save();
  beamPath(ctx);
  ctx.clip();
  const g = ctx.createRadialGradient(TORCH.x, TORCH.y, 10, TORCH.x, TORCH.y, 1150);
  g.addColorStop(0, '#fff4cc');
  g.addColorStop(0.18, '#ffc94e');
  g.addColorStop(0.6, '#f0a02a');
  g.addColorStop(1, '#b8701a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(120,60,10,0.28)';
  ctx.fillRect(0, 610, w, h - 610);
  ctx.fillStyle = 'rgba(150,72,8,0.35)';
  ctx.beginPath();
  for (let y = 0; y < h; y += 16) {
    for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) {
      const d = Math.hypot(x - TORCH.x, y - TORCH.y) / 1100;
      if (d < 0.25) continue;
      const r = 1 + 4.2 * Math.min(1, d - 0.25);
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
  }
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#ffe7a0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (const a of [BEAM.from, BEAM.to]) {
    ctx.moveTo(TORCH.x, TORCH.y);
    ctx.lineTo(TORCH.x + Math.cos(a) * 1700, TORCH.y + Math.sin(a) * 1700);
  }
  ctx.stroke();
}

/** The exit at the left: the van's open back doors under the bay opening, the shutter coming down. */
function drawExit(ctx, t) {
  ctx.fillStyle = '#060a14';
  ctx.fillRect(0, 0, 268, 640);
  inked(ctx, () => poly(ctx, [[34, 352], [226, 352], [226, 612], [34, 612]]), '#1c2438', 6);
  const inside = ctx.createLinearGradient(0, 360, 0, 600);
  inside.addColorStop(0, '#6a4a1c');
  inside.addColorStop(1, '#2a1c0c');
  ctx.fillStyle = inside;
  ctx.fillRect(58, 374, 144, 214);
  inked(ctx, () => poly(ctx, [[34, 356], [-6, 340], [-6, 630], [34, 612]]), '#2b3550', 5);
  inked(ctx, () => poly(ctx, [[226, 356], [272, 334], [272, 636], [226, 612]]), '#34405e', 5);
  ctx.fillStyle = RED;
  ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 6);
  ctx.fillRect(40, 580, 22, 26);
  ctx.fillRect(198, 580, 22, 26);
  ctx.globalAlpha = 1;
  const drop = 300 + Math.sin(t * 0.8) * 4;
  inked(ctx, () => poly(ctx, [[-6, -6], [282, -6], [282, drop], [-6, drop]]), '#4a5674', 6);
  ctx.strokeStyle = '#2e3852';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let y = 20; y < drop - 20; y += 22) {
    ctx.moveTo(0, y);
    ctx.lineTo(278, y);
  }
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, drop - 26, 282, 26);
  ctx.clip();
  ctx.fillStyle = INK;
  ctx.fillRect(0, drop - 26, 282, 26);
  ctx.fillStyle = AMBER;
  for (let x = -30; x < 300; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, drop);
    ctx.lineTo(x + 22, drop);
    ctx.lineTo(x + 48, drop - 26);
    ctx.lineTo(x + 26, drop - 26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = BONE;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const x of [52, 140, 228]) {
    ctx.moveTo(x, drop + 14);
    ctx.lineTo(x, drop + 44);
  }
  ctx.stroke();
}

/** The guard: cap, coat, torch arm thrust out, lit by his own torch. */
function drawGuard(ctx, t) {
  const shout = Math.sin(t * 8) * 2;
  const lamp = ctx.createRadialGradient(1110, 300, 10, 1110, 300, 300);
  lamp.addColorStop(0, 'rgba(150,170,215,0.5)');
  lamp.addColorStop(1, 'rgba(150,170,215,0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(820, 0, 460, 720);
  const fromTorch = [-0.92, 0.38];
  ctx.save();
  ctx.translate(TORCH.x, TORCH.y);
  ctx.scale(0.7, 0.7);
  ctx.translate(-TORCH.x, -TORCH.y);
  const cloth = (col) => () => { ctx.fillStyle = col; ctx.fillRect(0, 0, 1600, 1000); };
  const BACK_LEG = [[1170, 590], [1240, 596], [1300, 720], [1322, 800], [1330, 900], [1252, 900], [1250, 816], [1206, 720]];
  const FRONT_LEG = [[1086, 580], [1156, 600], [1110, 700], [1066, 800], [1050, 900], [968, 900], [990, 800], [1030, 690]];
  litShape(ctx, (c, dx, dy) => smoothPath(c, BACK_LEG, dx, dy), fromTorch, { paint: cloth('#222a42'), rim: '#ffd27a', inkDepth: 40, rimWidth: 8 });
  litShape(ctx, (c, dx, dy) => smoothPath(c, FRONT_LEG, dx, dy), fromTorch, {
    paint: cloth('#2a3350'), rim: '#ffd27a', inkDepth: 40, rimWidth: 12,
    detail: () => fold(ctx, [1040, 760], [1060, 790], [1090, 800], 3),
  });
  const COAT = [[1066, 318], [1120, 300], [1166, 296], [1224, 292], [1270, 304], [1294, 372], [1302, 460], [1334, 580], [1376, 700], [1320, 712], [1250, 660], [1186, 604], [1124, 644], [1062, 700], [1036, 676], [1054, 560], [1068, 450], [1056, 380]];
  litShape(ctx, (c, dx, dy) => smoothPath(c, COAT, dx, dy), fromTorch, {
    paint: () => {
      ctx.fillStyle = '#2e3a5e';
      ctx.fillRect(0, 0, 1600, 1000);
      ctx.fillStyle = '#161c30';
      poly(ctx, [[1150, 306], [1196, 304], [1206, 470], [1196, 600], [1150, 640], [1128, 600], [1134, 470]]);
      ctx.fill();
      ctx.fillStyle = '#0c1020';
      ctx.fillRect(1120, 500, 100, 18);
      ctx.fillStyle = '#c9b27a';
      ctx.fillRect(1160, 500, 16, 18);
      ctx.fillStyle = '#ffd45e';
      poly(ctx, [[1100, 360], [1116, 352], [1128, 368], [1116, 390], [1100, 384]]);
      ctx.fill();
      ctx.fillStyle = '#20294a';
      poly(ctx, [[1110, 298], [1150, 340], [1172, 292], [1200, 340], [1240, 294]]);
      ctx.fill();
      ctx.fillStyle = RED;
      ctx.fillRect(1074, 312, 38, 9);
      ctx.fillRect(1232, 300, 40, 9);
    },
    rim: '#ffd27a',
    inkDepth: 90,
    rimWidth: 12,
    detail: () => {
      fold(ctx, [1140, 310], [1128, 470], [1120, 640], 3);
      fold(ctx, [1260, 470], [1290, 580], [1330, 690], 3);
      fold(ctx, [1230, 520], [1250, 600], [1280, 660], 3);
      fold(ctx, [1080, 470], [1072, 560], [1060, 650], 3);
    },
  });
  const REACH = [[1150, 400], [1170, 436], [1096, 482], [1046, 494], [1034, 468], [1080, 446], [1128, 404]];
  litShape(ctx, (c, dx, dy) => smoothPath(c, REACH, dx, dy), fromTorch, { paint: cloth('#27324f'), rim: '#ffd27a', inkDepth: 24, rimWidth: 8 });
  ctx.save();
  ctx.translate(1030, 484);
  ctx.scale(0.62, 0.62);
  drawReachingHand(ctx, 0, 0, fromTorch);
  ctx.restore();
  const ARM = [[1084, 304], [1104, 352], [1058, 414], [1022, 408], [986, 362], [968, 354], [972, 328], [1002, 334], [1036, 368], [1056, 342], [1062, 312]];
  litShape(ctx, (c, dx, dy) => smoothPath(c, ARM, dx, dy), fromTorch, {
    paint: cloth('#2e3a5e'), rim: '#ffd27a', inkDepth: 30, rimWidth: 10,
    detail: () => fold(ctx, [1030, 392], [1046, 384], [1060, 392], 3),
  });
  ctx.fillStyle = '#1a1e28';
  ctx.beginPath();
  ctx.roundRect(950, 322, 40, 38, 10);
  ctx.fill();
  ctx.fillStyle = '#3a3e4a';
  ctx.fillRect(950, 328, 14, 24);
  // Neck and head, three-quarters toward HALF, lit from below by the torch.
  ctx.fillStyle = '#7a4a34';
  poly(ctx, [[1144, 250], [1186, 250], [1192, 292], [1146, 292]]);
  ctx.fill();
  const face = ctx.createLinearGradient(1120, 270, 1150, 180);
  face.addColorStop(0, '#ffd8a0');
  face.addColorStop(0.45, '#c98a5c');
  face.addColorStop(1, '#3a2420');
  ctx.fillStyle = face;
  smoothPathFill(ctx, [[1124, 200], [1182, 186], [1206, 214], [1204, 252], [1184, 280], [1150, 286], [1126, 270], [1116, 240]]);
  ctx.fillStyle = 'rgba(20,10,10,0.6)';
  poly(ctx, [[1182, 200], [1206, 214], [1204, 252], [1188, 270], [1194, 232]]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,16,10,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(1152, 282);
  ctx.lineTo(1158, 298);
  ctx.moveTo(1172, 280);
  ctx.lineTo(1170, 298);
  ctx.stroke();
  // The mouth a shout: jaw dropped, corners dragged down, teeth bared.
  const mouth = [[1124, 258 + shout], [1132, 248], [1143, 245], [1156, 248], [1162, 258 + shout], [1160, 272 + shout], [1143, 276 + shout], [1126, 272 + shout]];
  ctx.fillStyle = '#2a0a08';
  poly(ctx, mouth);
  ctx.fill();
  ctx.save();
  poly(ctx, mouth);
  ctx.clip();
  ctx.fillStyle = '#f4ead2';
  ctx.fillRect(1120, 244, 46, 9);
  ctx.fillRect(1120, 268 + shout, 46, 10);
  ctx.strokeStyle = '#6a4a3a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const tx of [1134, 1143, 1152]) {
    ctx.moveTo(tx, 244);
    ctx.lineTo(tx, 253);
    ctx.moveTo(tx, 268 + shout);
    ctx.lineTo(tx, 278 + shout);
  }
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#3a1810';
  ctx.lineWidth = 2.5;
  poly(ctx, mouth);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(60,24,12,0.8)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(1130, 238);
  ctx.quadraticCurveTo(1120, 252, 1122, 268 + shout);
  ctx.moveTo(1160, 238);
  ctx.quadraticCurveTo(1168, 254, 1164, 268 + shout);
  ctx.stroke();
  ctx.fillStyle = 'rgba(60,24,12,0.7)';
  poly(ctx, [[1130, 214], [1122, 236], [1134, 240], [1140, 220]]);
  ctx.fill();
  ctx.fillStyle = 'rgba(10,8,12,0.5)';
  poly(ctx, [[1116, 198], [1208, 198], [1206, 224], [1118, 228]]);
  ctx.fill();
  ctx.fillStyle = '#efe2cc';
  for (const ex of [1136, 1168]) {
    ctx.beginPath();
    ctx.ellipse(ex, 222, 7, 3, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#120808';
  for (const ex of [1134, 1166]) {
    ctx.beginPath();
    ctx.arc(ex, 222, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#0a0608';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(1126, 208);
  ctx.lineTo(1148, 218);
  ctx.moveTo(1180, 206);
  ctx.lineTo(1158, 217);
  ctx.stroke();
  litShape(ctx, (c, dx, dy) => smoothPath(c, [[1114, 198], [1116, 168], [1140, 148], [1176, 144], [1206, 154], [1214, 198]], dx, dy), fromTorch, { paint: () => { ctx.fillStyle = '#1e2640'; ctx.fillRect(0, 0, 1600, 1000); ctx.fillStyle = '#c9a24a'; ctx.fillRect(1100, 184, 140, 12); }, rim: '#ffd27a', inkDepth: 40, rimWidth: 6 });
  litShape(ctx, (c, dx, dy) => poly2(c, [[1110, 194], [1092, 208], [1100, 214], [1216, 210], [1216, 198]], dx, dy), fromTorch, { paint: () => { ctx.fillStyle = '#0e1220'; ctx.fillRect(0, 0, 1600, 1000); }, rim: '#ffd27a', inkDepth: 10, rimWidth: 4, outline: 3 });
  ctx.restore();
  const hg = ctx.createRadialGradient(TORCH.x, TORCH.y, 0, TORCH.x, TORCH.y, 60 + Math.sin(t * 9) * 3);
  hg.addColorStop(0, 'rgba(255,255,255,1)');
  hg.addColorStop(0.35, 'rgba(255,244,200,0.8)');
  hg.addColorStop(1, 'rgba(255,200,90,0)');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(TORCH.x, TORCH.y, 64, 0, Math.PI * 2);
  ctx.fill();
}

/** One stuffed duffel: canvas in shadow toward us, its back edge lit by the beam, handles and seams. */
export function duffel(ctx, x, y, rx, ryIn, rot, leak = false) {
  const ry = ryIn * 1.18;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineCap = 'round';
  for (const [w, col] of [[16, INK], [9, '#8a7350']]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.42, -ry * 0.7);
    ctx.bezierCurveTo(-rx * 0.4, -ry * 1.75, rx * 0.4, -ry * 1.75, rx * 0.42, -ry * 0.7);
    ctx.stroke();
  }
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-rx * 0.85, -ry);
    ctx.bezierCurveTo(-rx * 0.3, -ry * 1.15, rx * 0.3, -ry * 1.15, rx * 0.85, -ry);
    ctx.bezierCurveTo(rx * 1.12, -ry, rx * 1.12, ry, rx * 0.85, ry);
    ctx.bezierCurveTo(rx * 0.3, ry * 1.35, -rx * 0.3, ry * 1.35, -rx * 0.85, ry);
    ctx.bezierCurveTo(-rx * 1.12, ry, -rx * 1.12, -ry, -rx * 0.85, -ry);
    ctx.closePath();
  };
  inked(ctx, body, '#5a6a8e', 6);
  ctx.save();
  body();
  ctx.clip();
  const lit = inBeam(x + rx, y);
  ctx.fillStyle = lit ? '#ffbe48' : '#7c8cb0';
  ctx.beginPath();
  ctx.ellipse(rx * 0.95, -ry * 0.2, rx * 0.42, ry * 1.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lit ? 'rgba(255,190,72,0.35)' : 'rgba(80,96,130,0.3)';
  ctx.beginPath();
  ctx.ellipse(rx * 0.45, -ry * 0.45, rx * 0.6, ry * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(6,10,20,0.55)';
  ctx.fillRect(-rx, ry * 0.35, rx * 2, ry);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.8, -ry * 0.62);
  ctx.quadraticCurveTo(0, -ry * 0.85, rx * 0.8, -ry * 0.62);
  ctx.moveTo(-rx * 0.5, ry * 0.55);
  ctx.quadraticCurveTo(0, ry * 0.95, rx * 0.5, ry * 0.55);
  ctx.stroke();
  if (leak) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(rx * 0.1, -ry * 0.62, rx * 0.38, ry * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const k of [-0.18, 0.06, 0.3]) {
      ctx.save();
      ctx.translate(rx * k, -ry * 0.72);
      ctx.rotate(k * 2);
      ctx.fillStyle = CASH;
      ctx.fillRect(-12, -9, 24, 16);
      ctx.fillStyle = BONE;
      ctx.fillRect(-3, -9, 6, 16);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.strokeRect(-12, -9, 24, 16);
      ctx.restore();
    }
  }
  ctx.restore();
}

function smoothPath(ctx, pts, dx = 0, dy = 0) {
  const n = pts.length;
  const P = (i) => pts[(i + n) % n];
  ctx.moveTo(P(0)[0] + dx, P(0)[1] + dy);
  for (let i = 0; i < n; i += 1) {
    const [x0, y0] = P(i - 1);
    const [x1, y1] = P(i);
    const [x2, y2] = P(i + 1);
    const [x3, y3] = P(i + 2);
    ctx.bezierCurveTo(x1 + (x2 - x0) / 6 + dx, y1 + (y2 - y0) / 6 + dy, x2 - (x3 - x1) / 6 + dx, y2 - (y3 - y1) / 6 + dy, x2 + dx, y2 + dy);
  }
  ctx.closePath();
}

/** Light one shape from its outline: shade away from `toLight`, rim toward it, one ink edge. */
let scratch = null;
function scratchPair(w, h) {
  if (!scratch || scratch[0].width !== w || scratch[0].height !== h) {
    scratch = [0, 1].map(() => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    });
  }
  return scratch;
}
function litShape(ctx, shape, [lx, ly], { paint, rim = '#ffc04a', ink = INK, inkDepth = 70, rimWidth = 13, detail, outline = 5 }) {
  const { width, height } = ctx.canvas;
  const [mask, work] = scratchPair(width, height);
  const m = mask.getContext('2d');
  const b = work.getContext('2d');
  const tf = ctx.getTransform();
  m.setTransform(1, 0, 0, 1, 0, 0);
  m.clearRect(0, 0, width, height);
  m.setTransform(tf);
  m.fillStyle = '#000';
  m.beginPath();
  shape(m, 0, 0);
  m.fill();
  const band = (sx, sy, fill) => {
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalCompositeOperation = 'source-over';
    b.clearRect(0, 0, width, height);
    b.drawImage(mask, 0, 0);
    b.globalCompositeOperation = 'destination-out';
    b.drawImage(mask, sx * tf.a, sy * tf.d);
    b.globalCompositeOperation = 'source-in';
    b.setTransform(tf);
    if (typeof fill === 'function') fill(b);
    else {
      b.fillStyle = fill;
      b.fillRect(0, 0, 1280, 720);
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(work, 0, 0);
    ctx.restore();
  };
  if (outline) {
    ctx.beginPath();
    shape(ctx, 0, 0);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = outline * 2;
    ctx.stroke();
  }
  ctx.save();
  ctx.beginPath();
  shape(ctx, 0, 0);
  ctx.clip();
  paint();
  band(lx * inkDepth, ly * inkDepth, (c) => {
    c.fillStyle = 'rgba(8,12,24,0.6)';
    c.beginPath();
    for (let y = 0; y < 720; y += 9) for (let x = (y / 9) % 2 ? 4.5 : 0; x < 1280; x += 9) {
      c.moveTo(x + 2.6, y);
      c.arc(x, y, 2.6, 0, Math.PI * 2);
    }
    c.fill();
  });
  band(lx * inkDepth * 0.55, ly * inkDepth * 0.55, ink);
  band(-lx * rimWidth * 3, -ly * rimWidth * 3, 'rgba(255,160,50,0.32)');
  band(-lx * rimWidth, -ly * rimWidth, rim);
  if (detail) detail();
  ctx.restore();
}

/** A fold in cloth: a dark crease with the light catching its ridge beside it. */
function fold(ctx, a, c, b, w = 4) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(6,10,22,0.75)';
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.quadraticCurveTo(c[0], c[1], b[0], b[1]);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,196,110,0.45)';
  ctx.lineWidth = w * 0.6;
  ctx.beginPath();
  ctx.moveTo(a[0] + 3, a[1] - 3);
  ctx.quadraticCurveTo(c[0] + 3, c[1] - 3, b[0] + 3, b[1] - 3);
  ctx.stroke();
}

const BODY = [
  [694, 430], [742, 492], [780, 556], [802, 594], [838, 630], [864, 660], [874, 690], [846, 696],
  [802, 666], [756, 622], [702, 564], [640, 540], [560, 522], [504, 518], [540, 566], [566, 604],
  [536, 622], [494, 576], [452, 518], [464, 470], [530, 452], [590, 446], [540, 420], [492, 398],
  [458, 392], [400, 404], [330, 412], [262, 414], [214, 416], [206, 374], [258, 368], [326, 360],
  [390, 342], [430, 318], [470, 294], [522, 282], [600, 318], [660, 372],
];
/** Below this line it is trousers; above it, the jacket. */
const LEGS = [[590, 446], [694, 430], [1000, 560], [1000, 720], [400, 720], [400, 470]];
/** The bags on HALF's back, bottom of the pile first: x, y, half-length, half-depth, tilt, split. */
const PILE = [
  [600, 356, 112, 54, -0.55, true], [740, 424, 96, 52, 0.3, true], [704, 318, 118, 56, -0.25, false],
  [830, 372, 80, 44, 0.45, false], [618, 262, 100, 48, -0.1, true], [760, 252, 90, 46, 0.05, false],
];

/** HALF, sprinting for the van under a crushing load; the mask turned to us, the one calm thing. */
function drawRunner(ctx, t) {
  const bob = Math.sin(t * 9) * 3;
  const toLight = [0.96, -0.28];
  ctx.fillStyle = 'rgba(4,7,14,0.72)';
  poly(ctx, [[930, 712], [700, 704], [420, 706], [150, 716], [140, 720], [950, 720]]);
  ctx.fill();
  const boot = (pts, sole) => {
    litShape(ctx, (c, dx, dy) => smoothPath(c, pts, dx, dy), toLight, { paint: () => { ctx.fillStyle = '#1c2232'; ctx.fillRect(0, 0, 1280, 720); ctx.fillStyle = '#4a5064'; poly(ctx, sole); ctx.fill(); }, inkDepth: 30, rimWidth: 6 });
  };
  boot([[846, 664], [880, 654], [904, 684], [924, 706], [914, 716], [880, 716], [858, 694]], [[900, 700], [928, 706], [918, 718], [880, 718]]);
  const body = (c, dx, dy) => smoothPath(c, BODY, dx, dy + bob * 0.5);
  litShape(ctx, body, toLight, {
    paint: () => {
      ctx.fillStyle = '#46557a';
      ctx.fillRect(0, 0, 1280, 720);
      ctx.fillStyle = '#3a4566';
      poly(ctx, LEGS);
      ctx.fill();
      ctx.fillStyle = 'rgba(6,10,22,0.55)';
      for (const [x, y, rx, ry, rot] of PILE) {
        ctx.beginPath();
        ctx.ellipse(x - 34, y + 30, rx, ry * 1.1, rot, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    detail: () => {
      fold(ctx, [590, 446], [640, 420], [696, 432], 5);
      fold(ctx, [462, 396], [482, 410], [514, 416]);
      fold(ctx, [466, 404], [478, 428], [500, 440]);
      fold(ctx, [330, 366], [336, 384], [348, 400]);
      fold(ctx, [312, 368], [316, 388], [326, 404]);
      fold(ctx, [640, 540], [620, 510], [606, 486]);
      fold(ctx, [640, 540], [670, 512], [700, 500]);
      fold(ctx, [506, 520], [522, 512], [544, 518]);
      fold(ctx, [512, 532], [530, 528], [550, 534]);
      fold(ctx, [756, 620], [770, 598], [794, 588]);
      fold(ctx, [462, 474], [510, 466], [560, 470]);
      fold(ctx, [470, 530], [492, 556], [512, 578], 3);
      fold(ctx, [700, 480], [740, 520], [770, 560], 3);
      fold(ctx, [600, 318], [600, 380], [612, 440], 3);
    },
  });
  boot([[532, 604], [576, 598], [590, 626], [574, 660], [528, 668], [514, 652]], [[514, 652], [574, 660], [570, 672], [520, 674]]);
  for (const [x, y, rx, ry, rot, leak] of PILE) duffel(ctx, x, y + bob, rx, ry, rot, leak);
  ctx.strokeStyle = BONE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const [dx, dy] of [[-10, -6], [9, -8], [-6, 10], [12, 6]]) {
    ctx.moveTo(566, 226 + bob);
    ctx.lineTo(566 + dx, 226 + dy + bob);
  }
  ctx.stroke();
  drawReachingHand(ctx, 168, 394 + bob * 0.5, toLight);
  // The collar, then the hood pushed forward and low, the plate tilted to us.
  const collar = [[404, 322], [444, 300], [496, 304], [514, 348], [478, 390], [422, 388]];
  litShape(ctx, (c, dx, dy) => smoothPath(c, collar, dx, dy + bob * 0.7), toLight, { paint: () => { ctx.fillStyle = '#2c3654'; ctx.fillRect(0, 0, 1280, 720); }, inkDepth: 30, rimWidth: 8 });
  fold(ctx, [432, 326], [454, 342], [478, 346], 3);
  ctx.save();
  ctx.translate(398, 322);
  ctx.scale(0.62, 0.62);
  ctx.translate(-396, -304);
  const HOOD = [[286, 224], [326, 190], [388, 182], [450, 204], [488, 254], [510, 312], [522, 364], [482, 398], [426, 422], [360, 426], [308, 398], [276, 342], [270, 278]];
  const hood = (c, dx, dy) => smoothPath(c, HOOD, dx, dy + bob);
  litShape(ctx, hood, toLight, { paint: () => { ctx.fillStyle = '#1e263c'; ctx.fillRect(0, 0, 1280, 720); }, inkDepth: 56, rimWidth: 16 });
  drawPlateMask(ctx, 368, 314 + bob, 72, 92, -0.4, 'half', true);
  ctx.strokeStyle = '#ffe6a8';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.ellipse(368, 314 + bob, 72, 92, -0.4, -1.3, 0.5);
  ctx.stroke();
  ctx.restore();
  // The near shoulder over the back of the hood and the foot of the pile.
  const SHOULDER = [[452, 326], [478, 300], [522, 290], [568, 304], [590, 346], [584, 404], [546, 440], [492, 444], [462, 424], [450, 384]];
  litShape(ctx, (c, dx, dy) => smoothPath(c, SHOULDER, dx, dy + bob * 0.7), toLight, {
    paint: () => { ctx.fillStyle = '#4a5a80'; ctx.fillRect(0, 0, 1280, 720); },
    inkDepth: 40,
    rimWidth: 12,
    detail: () => fold(ctx, [470, 330], [500, 318], [540, 322], 3),
  });
  // Webbing from the pile over the shoulder and a chest strap, pulled tight.
  const webbing = (pts, w) => {
    for (const [lw, col] of [[w + 8, INK], [w, '#7a6440'], [Math.max(3, w * 0.25), '#b0915a']]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1] + bob * 0.7);
      ctx.bezierCurveTo(pts[1][0], pts[1][1] + bob * 0.7, pts[2][0], pts[2][1] + bob * 0.7, pts[3][0], pts[3][1] + bob * 0.7);
      ctx.stroke();
    }
  };
  webbing([[596, 298], [548, 300], [500, 356], [478, 432]], 16);
  webbing([[470, 430], [524, 460], [584, 468], [640, 452]], 14);
  fold(ctx, [532, 296], [520, 314], [508, 330], 3);
  fold(ctx, [556, 308], [540, 330], [526, 352], 3);
  fold(ctx, [498, 392], [508, 410], [504, 428], 3);
  fold(ctx, [530, 440], [548, 432], [570, 436], 3);
  fold(ctx, [540, 462], [560, 474], [586, 476], 3);
}

/** Fill a smooth closed outline with the current fill style. */
function smoothPathFill(ctx, pts) {
  ctx.beginPath();
  smoothPath(ctx, pts);
  ctx.fill();
}

/** A straight-edged shape shifted by (dx, dy), for litShape. */
function poly2(ctx, pts, dx, dy) {
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + dx, y + dy) : ctx.moveTo(x + dx, y + dy)));
  ctx.closePath();
}

/** HALF's gloved hand thrown out toward us and the van: a broad palm, five tapered fingers spread. */
function drawReachingHand(ctx, x, y, toLight) {
  const FINGERS = [[-2.55, 76, 9], [-2.88, 84, 9.5], [2.98, 80, 9.5], [2.68, 68, 8.5], [-1.95, 58, 11]];
  const finger = ([a, len, w]) => {
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const bx = x + ca * 20;
    const by = y + sa * 20;
    const ex = x + ca * len;
    const ey = y + sa * len;
    return [[bx - sa * w, by + ca * w], [ex - sa * w * 0.7, ey + ca * w * 0.7], [ex + ca * 10, ey + sa * 10], [ex + sa * w * 0.7, ey - ca * w * 0.7], [bx + sa * w, by - ca * w]];
  };
  const shape = (c, dx, dy) => {
    c.moveTo(x + 38 + dx, y + dy);
    c.ellipse(x + dx, y + dy, 38, 32, -0.3, 0, Math.PI * 2);
    for (const f of FINGERS) smoothPath(c, finger(f), dx, dy);
  };
  litShape(ctx, shape, toLight, {
    paint: () => { ctx.fillStyle = '#1c2334'; ctx.fillRect(0, 0, 1280, 720); },
    inkDepth: 34,
    rimWidth: 7,
    detail: () => fold(ctx, [x + 18, y - 24], [x + 26, y], [x + 16, y + 24], 3),
  });
}

/** Notes leaking from the split bags, trailing back into the light. */
function drawLeak(ctx, t) {
  for (let i = 0; i < 14; i += 1) {
    const u = (i / 14 + t * 0.12) % 1;
    const x = 830 + u * 110 + Math.sin(i * 3.1) * 26;
    const y = 250 + i * 8 + u * u * 300 + Math.sin(t * 2 + i) * 8;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * (1 + (i % 3)) + i);
    ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(t * 3 + i))));
    ctx.fillStyle = INK;
    ctx.fillRect(-15, -8, 34, 20);
    ctx.fillStyle = CASH;
    ctx.fillRect(-17, -10, 34, 20);
    ctx.fillStyle = BONE;
    ctx.fillRect(-4, -10, 8, 20);
    ctx.restore();
  }
}

/** The title, set top left in the dark above the beam, and the strip that says what kind of game. */
function drawLettering(ctx) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  ctx.font = `900 28px ${FONT}`;
  const sw = ctx.measureText('A 60-SECOND VAULT JOB').width + 32;
  ctx.fillStyle = INK;
  ctx.fillRect(26, 12, sw, 42);
  ctx.fillStyle = AMBER;
  ctx.fillText('A 60-SECOND VAULT JOB', 42, 44);
  ctx.translate(40, 156);
  ctx.rotate(-0.035);
  ctx.transform(1, 0, -0.18, 1, 0, 0);
  ctx.font = `900 112px ${FONT}`;
  const lastW = ctx.measureText('LAST ').width;
  const word = (text, x, fill) => {
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 24;
    ctx.strokeText(text, x + 9, 9);
    ctx.fillText(text, x + 9, 9);
    ctx.lineWidth = 16;
    ctx.strokeText(text, x, 0);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, 0);
  };
  word('LAST', 0, BONE);
  word('QUARTER', lastW, AMBER);
  ctx.restore();
}

/** The whole title panel; the hook runs along the bottom, the key prompt is drawn by the caller. */
export function drawGreedTitle(ctx, w, h, t) {
  drawBay(ctx, w, h);
  drawExit(ctx, t);
  drawGuard(ctx, t);
  drawLeak(ctx, t);
  drawRunner(ctx, t);
  drawLettering(ctx);
  ctx.fillStyle = 'rgba(8,12,22,0.9)';
  ctx.fillRect(16, 604, 330, 110);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `900 19px ${FONT}`;
  ctx.fillStyle = AMBER;
  ctx.fillText('SHIFT: DASH (DROPS A BAG)', 30, 634);
  ctx.font = `900 27px ${FONT}`;
  ctx.fillStyle = BONE;
  ctx.fillText('Every bag pays more', 30, 672);
  ctx.fillText('and slows you down.', 30, 704);
}
