// The title screen as one panel of a comic: the open vault floods the frame with white and amber,
// alarm red bleeds in from the left, and two people stand apart against it, painted in planes of
// colour with black only in their shadows. HALF (charcoal-blue jacket, buckled strap, half-moon
// plate) comes at the viewer chest-up; the guard (red-brown uniform, gold badge, a face mid-shout
// lit from below) grips the split duffel's handle and aims his torch, its hard cone on the mask.
import { drawPlateMask } from './cover-art.js';

const INK = '#0b0705';
const FONT = '"Arial Black", "Arial Bold", Impact, "Helvetica Neue", sans-serif';
/** The open vault behind them: the centre of the burst of light. */
const BURST = { x: 872, y: 168 };

function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) {
    const p = pts[i];
    if (p.length === 4) ctx.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    else ctx.lineTo(p[0], p[1]);
  }
  ctx.closePath();
}

/** A solid ink shape with a hot rim on the side that faces the torch: the rim is the shape,
 * offset toward the light, drawn first in hot colour. */
function cutout(ctx, path, dx, dy, rim = '#ffe3a0', fill = INK) {
  ctx.save();
  ctx.translate(dx, dy);
  path();
  ctx.fillStyle = rim;
  ctx.fill();
  ctx.restore();
  path();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** The burst: the light itself, its rays, the halftone screen over it, red from the left, night at the corners. */
function drawBurst(ctx, w, h, t) {
  ctx.fillStyle = '#1c0c06';
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(BURST.x, BURST.y, 0, BURST.x, BURST.y, 1150);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.05, '#fff6d6');
  g.addColorStop(0.2, '#ffd36a');
  g.addColorStop(0.42, '#f59a1e');
  g.addColorStop(0.7, '#a8460c');
  g.addColorStop(1, '#2a1006');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Rays: hard-edged wedges, a little lighter, turning slowly.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const n = 22;
  for (let i = 0; i < n; i += 1) {
    const a0 = (Math.PI * 2 * i) / n + t * 0.04;
    const a1 = a0 + (Math.PI * 2) / n * (i % 3 === 0 ? 0.55 : 0.32);
    ctx.fillStyle = i % 2 ? 'rgba(255,220,140,0.16)' : 'rgba(255,245,210,0.1)';
    ctx.beginPath();
    ctx.moveTo(BURST.x, BURST.y);
    ctx.lineTo(BURST.x + Math.cos(a0) * 1600, BURST.y + Math.sin(a0) * 1600);
    ctx.lineTo(BURST.x + Math.cos(a1) * 1600, BURST.y + Math.sin(a1) * 1600);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Halftone: dots that grow as the light falls away from the torch.
  ctx.fillStyle = 'rgba(70,22,4,0.42)';
  for (let y = 6; y < h; y += 13) {
    for (let x = (y / 13) % 2 ? 6 : 12.5; x < w; x += 13) {
      const d = Math.hypot(x - BURST.x, y - BURST.y);
      const r = Math.min(5.2, Math.max(0, (d - 170) / 120));
      if (r < 0.5) continue;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Alarm red bleeding in from the left edge.
  const red = ctx.createLinearGradient(0, 0, 460, 0);
  red.addColorStop(0, `rgba(230,30,18,${0.78 + Math.sin(t * 6) * 0.1})`);
  red.addColorStop(0.5, 'rgba(230,30,18,0.3)');
  red.addColorStop(1, 'rgba(230,30,18,0)');
  ctx.fillStyle = red;
  ctx.fillRect(0, 0, 460, h);
  // Night at the corners, deepest top-left where the title sits.
  const night = ctx.createRadialGradient(80, 40, 0, 80, 40, 620);
  night.addColorStop(0, 'rgba(14,6,3,0.82)');
  night.addColorStop(1, 'rgba(14,6,3,0)');
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, w, h);
  // Dust hanging in the light.
  let s = 9;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i += 1) {
    const a = -2.6 + rnd() * 2.4;
    const d = 60 + rnd() * 560;
    ctx.fillStyle = `rgba(255,250,225,${0.3 + rnd() * 0.5})`;
    ctx.beginPath();
    ctx.arc(BURST.x + Math.cos(a) * d + Math.sin(t + i) * 3, BURST.y + Math.sin(a) * d * 0.8 + Math.cos(t * 0.7 + i) * 3, 1 + rnd() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** One banknote, flipping through the air: lit paper with its band, or a black cut-out against the burst. */
function note(ctx, x, y, rot, flip, dark) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, Math.max(0.15, Math.abs(flip)));
  ctx.fillStyle = dark ? INK : '#efe3b4';
  ctx.fillRect(-26, -13, 52, 26);
  if (!dark) {
    ctx.fillStyle = 'rgba(80,90,60,0.35)';
    ctx.fillRect(-18, -8, 14, 16);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(-26, -13, 52, 26);
  }
  ctx.restore();
}

/** Fill a shape in its colour, then (clipped to it) lay the lit planes and the black shadow third. */
function painted(ctx, path, base, rim, dx, dy, planes) {
  cutout(ctx, path, dx, dy, rim, base);
  ctx.save();
  path();
  ctx.clip();
  for (const [color, pts] of planes) {
    ctx.fillStyle = color;
    poly(ctx, pts);
    ctx.fill();
  }
  ctx.restore();
}

/** A tapered ink or light line through three points. */
function line(ctx, pts, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
  ctx.stroke();
}

/** The vault behind them, its door swung open, the gold inside lighting the room. */
function drawVault(ctx, t) {
  const { x, y } = BURST;
  const r = 118;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.55, '#fff0b8');
  glow.addColorStop(1, '#ffc548');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // Gold bars stacked inside, dark against the glare.
  ctx.fillStyle = 'rgba(150,90,10,0.55)';
  for (let row = 0; row < 3; row += 1) for (let k = 0; k < 5 - row; k += 1) ctx.fillRect(x - 80 + row * 16 + k * 32, y + 70 - row * 16, 28, 13);
  // The steel ring of the doorway, bolts round it, the lock bars sticking out where the door was.
  ctx.lineWidth = 26;
  ctx.strokeStyle = '#3b4250';
  ctx.beginPath();
  ctx.arc(x, y, r + 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.arc(x, y, r + 26, 0, Math.PI * 2);
  ctx.arc(x, y, r - 1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#9aa4b4';
  for (let i = 0; i < 14; i += 1) {
    const a = (Math.PI * 2 * i) / 14 + 0.1;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * (r + 12), y + Math.sin(a) * (r + 12), 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The guard: a red-brown uniform, gold badge, collar and cap band, a whole face mid-shout lit
 * from below by the torch held at his chest. Nothing crosses the face. */
function drawGuard(ctx, t) {
  const shout = Math.sin(t * 7) * 2;
  // Body, lit on the side toward the vault, a black shadow third on the far side.
  painted(ctx, () => poly(ctx, [[934, 720], [942, 520], [958, 432], [1004, 390], [1060, 372], [1120, 372], [1190, 384], [1252, 410], [1280, 430], [1280, 720]]), '#6e2618', '#ffe3a0', -6, -3, [
    ['#a43e26', [[934, 720], [942, 520], [958, 432], [1004, 390], [1040, 382], [1010, 470], [1000, 600], [990, 720]]],
    [INK, [[1170, 380], [1280, 420], [1280, 720], [1150, 720], [1180, 600], [1150, 520], [1190, 460]]],
  ]);
  line(ctx, [[1100, 380], [1090, 540], [1104, 720]], '#3a120a', 5);
  line(ctx, [[1000, 470], [1040, 520], [1030, 620]], '#d0603c', 3);
  // Collar tabs and the badge, bright.
  ctx.fillStyle = '#ffd45e';
  poly(ctx, [[1046, 374], [1080, 396], [1070, 410], [1036, 388]]);
  ctx.fill();
  poly(ctx, [[1134, 374], [1104, 396], [1114, 410], [1146, 388]]);
  ctx.fill();
  ctx.save();
  ctx.translate(1128, 434);
  ctx.fillStyle = '#ffe27a';
  poly(ctx, [[0, -22], [18, -14], [16, 10], [0, 22], [-16, 10], [-18, -14]]);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#b07a10';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Neck.
  ctx.fillStyle = '#8a5236';
  poly(ctx, [[1056, 330], [1106, 330], [1112, 378], [1060, 378]]);
  ctx.fill();
  // The head, three-quarters toward HALF, lit from below: warm under the jaw, darker up to the brow.
  const face = ctx.createLinearGradient(0, 350, 0, 250);
  face.addColorStop(0, '#ffd9a6');
  face.addColorStop(0.55, '#d08f60');
  face.addColorStop(1, '#6a3a22');
  cutout(ctx, () => poly(ctx, [[1036, 262], [1032, 300], [1040, 330], [1062, 352], [1092, 354], [1118, 332], [1128, 290], [1124, 258]]), -5, 0, '#ffe3a0', face);
  // Far cheek in shadow, the ear.
  ctx.fillStyle = 'rgba(40,16,8,0.75)';
  poly(ctx, [[1104, 262], [1126, 258], [1128, 290], [1118, 332], [1100, 340], [1110, 300]]);
  ctx.fill();
  ctx.fillStyle = '#9a5a3a';
  ctx.beginPath();
  ctx.ellipse(1124, 300, 8, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // Brows down hard, eyes narrowed on HALF.
  ctx.fillStyle = '#2a120a';
  poly(ctx, [[1040, 270], [1066, 280], [1064, 286], [1038, 278]]);
  ctx.fill();
  poly(ctx, [[1076, 282], [1102, 272], [1104, 279], [1078, 289]]);
  ctx.fill();
  ctx.fillStyle = '#1a0a06';
  ctx.beginPath();
  ctx.ellipse(1054, 292, 9, 4, 0.15, 0, Math.PI * 2);
  ctx.ellipse(1088, 293, 8, 4, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.fillRect(1050, 290, 3, 2);
  ctx.fillRect(1084, 291, 3, 2);
  // The nose, its shadow thrown up by the light from below.
  ctx.fillStyle = 'rgba(70,30,14,0.8)';
  poly(ctx, [[1066, 290], [1058, 316], [1070, 320], [1074, 298]]);
  ctx.fill();
  ctx.fillStyle = '#ffe7c0';
  poly(ctx, [[1058, 316], [1072, 318], [1068, 322]]);
  ctx.fill();
  // The mouth, wide open, shouting: teeth, the dark throat, the lower lip catching the torch.
  ctx.fillStyle = '#2a0806';
  poly(ctx, [[1050, 328], [1082, 326], [1086, 340 + shout], [1068, 348 + shout], [1052, 342 + shout]]);
  ctx.fill();
  ctx.fillStyle = '#fff6e6';
  ctx.fillRect(1053, 328, 28, 5);
  ctx.fillStyle = '#ffcf9a';
  ctx.fillRect(1054, 345 + shout, 26, 3);
  // The cap: dark crown, a gold band and badge, the peak low over the brow.
  cutout(ctx, () => poly(ctx, [[1028, 256], [1034, 222], [1078, 206], [1130, 214], [1138, 256]]), -5, -3, '#ffe3a0', '#2b120c');
  ctx.fillStyle = '#e8b84a';
  ctx.fillRect(1030, 244, 108, 12);
  ctx.fillStyle = '#ffe27a';
  ctx.beginPath();
  ctx.arc(1066, 232, 7, 0, Math.PI * 2);
  ctx.fill();
  cutout(ctx, () => poly(ctx, [[1034, 256], [1004, 266], [1010, 272], [1062, 264]]), -3, -3, '#ffe3a0', INK);
  // The torch arm, low at the chest, the torch aimed past the bag at HALF's mask.
  painted(ctx, () => poly(ctx, [[1196, 410], [1214, 446], [1170, 486], [1110, 500], [1096, 474], [1150, 452], [1170, 430]]), '#6e2618', '#ffe3a0', -4, -3, [
    [INK, [[1200, 420], [1220, 446], [1180, 500], [1160, 470]]],
  ]);
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.roundRect(1080, 464, 40, 40, 12);
  ctx.fill();
  ctx.save();
  ctx.translate(1084, 474);
  ctx.rotate(Math.PI + 0.12);
  ctx.fillStyle = '#2a2a2e';
  ctx.fillRect(-6, -12, 58, 24);
  ctx.fillStyle = '#8a8e98';
  ctx.fillRect(-6, -12, 58, 5);
  ctx.restore();
}

/** HALF's split duffel, slung behind the far shoulder: olive canvas, the handle loop on top,
 * torn open at one end with banded cash pushing out. */
function drawBag(ctx) {
  painted(ctx, () => poly(ctx, [[650, 450], [680, 392], [760, 370], [850, 380], [886, 430], [874, 494], [800, 524], [700, 518], [660, 490]]), '#5d5a3a', '#ffe3a0', 5, -5, [
    ['#8f8a5a', [[760, 370], [850, 380], [886, 430], [874, 494], [820, 470], [800, 400]]],
    [INK, [[650, 450], [680, 392], [720, 380], [700, 450], [720, 520], [660, 490]]],
  ]);
  // Seam and zip along the top, open at the torn end.
  line(ctx, [[690, 404], [760, 386], [820, 392]], '#2a2818', 4);
  // The torn mouth, cash pushing out.
  ctx.fillStyle = '#1a1810';
  poly(ctx, [[820, 392], [858, 392], [884, 428], [850, 436]]);
  ctx.fill();
  for (const [x, y, r] of [[842, 404, -0.5], [860, 418, 0.3], [836, 420, 0.1]]) note(ctx, x, y, r, 1, false);
  // The handle loop the guard has hold of.
  ctx.strokeStyle = '#7b6a46';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(744, 378);
  ctx.quadraticCurveTo(786, 320, 832, 382);
  ctx.stroke();
}

/** The guard's gloved fist closed on the bag's handle, his sleeve reaching across the gap. */
function drawGrab(ctx, t) {
  const pull = Math.sin(t * 3) * 3;
  painted(ctx, () => poly(ctx, [[990, 400], [960, 360], [890, 352], [822, 348], [818, 380], [880, 392], [950, 420]]), '#6e2618', '#ffe3a0', -4, -4, [
    ['#a43e26', [[960, 360], [890, 352], [822, 348], [826, 360], [890, 366]]],
  ]);
  ctx.save();
  ctx.translate(800 + pull, 362);
  // Four fingers wrapped over the handle, knuckles lit.
  for (let k = 0; k < 4; k += 1) {
    ctx.fillStyle = '#141210';
    ctx.beginPath();
    ctx.roundRect(-30 + k * 15, -26 + (k % 3 === 0 ? 4 : 0), 15, 42, 7);
    ctx.fill();
    ctx.fillStyle = '#8a95a8';
    ctx.fillRect(-27 + k * 15, -22 + (k % 3 === 0 ? 4 : 0), 9, 3);
  }
  ctx.fillStyle = '#141210';
  ctx.beginPath();
  ctx.roundRect(-34, 6, 40, 16, 8);
  ctx.fill();
  ctx.restore();
}

/** HALF: chest up, coming at the viewer, one shoulder forward, a fist on the strap, the plate tilted.
 * Charcoal-blue work jacket in lit planes, black only in the shadow third. */
function drawRobber(ctx, t) {
  const bob = Math.sin(t * 1.6) * 3;
  ctx.save();
  ctx.translate(0, 24);
  const JACKET = '#33415a';
  const LIT = '#58709a';
  // Shoulders and torso, the near shoulder thrown forward.
  painted(ctx, () => poly(ctx, [[60, 720], [96, 620], [180, 560], [318, 520], [410, 540], [540, 544], [630, 522], [700, 550], [742, 620], [760, 720]]), JACKET, '#ffe3a0', 7, -5, [
    [LIT, [[540, 544], [630, 522], [700, 550], [742, 620], [760, 720], [600, 720], [640, 620], [560, 580]]],
    [LIT, [[318, 520], [410, 540], [460, 560], [380, 600], [300, 580]]],
    [INK, [[40, 580], [180, 548], [250, 580], [210, 640], [270, 720], [40, 760]]],
  ]);
  // Folds catching the light, seams in ink.
  line(ctx, [[620, 560], [660, 600], [650, 680]], '#8aa2c8', 4);
  line(ctx, [[580, 600], [600, 640], [590, 700]], '#8aa2c8', 3);
  line(ctx, [[300, 600], [330, 640], [320, 720]], '#1a2132', 4);
  line(ctx, [[180, 600], [200, 650], [190, 720]], '#1a2132', 4);
  // The zip, down the middle: teeth and the pull.
  ctx.strokeStyle = '#c9d3e2';
  ctx.lineWidth = 6;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(478, 560);
  ctx.lineTo(490, 720);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#e6ecf5';
  ctx.fillRect(480, 590, 10, 24);
  // Raised collar, two hard points either side of the neck.
  painted(ctx, () => poly(ctx, [[330, 526], [350, 456], [420, 508], [540, 512], [612, 452], [640, 526], [540, 560], [410, 560]]), '#2c3850', '#ffe3a0', 6, -5, [
    [LIT, [[540, 512], [612, 452], [640, 526], [580, 540]]],
    [INK, [[330, 526], [350, 456], [400, 494], [380, 550]]],
  ]);
  // The strap: flat webbing from the bag over the far shoulder, down across the chest, a buckle on it.
  const strap = [[656, 496], [690, 404], [716, 410], [690, 512], [254, 760], [222, 720]];
  painted(ctx, () => poly(ctx, strap), '#7b6a46', '#ffe3a0', 5, -5, [
    ['#b59a62', [[690, 404], [716, 410], [690, 512], [254, 760], [244, 744], [676, 500]]],
  ]);
  ctx.strokeStyle = 'rgba(30,22,10,0.8)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(664, 500);
  ctx.lineTo(234, 736);
  ctx.moveTo(682, 510);
  ctx.lineTo(250, 750);
  ctx.stroke();
  ctx.setLineDash([]);
  // The buckle.
  ctx.save();
  ctx.translate(560, 566);
  ctx.rotate(-0.5);
  ctx.fillStyle = '#d9e0ea';
  ctx.fillRect(-26, -22, 52, 44);
  ctx.fillStyle = '#7b6a46';
  ctx.fillRect(-16, -12, 32, 24);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.strokeRect(-26, -22, 52, 44);
  ctx.fillStyle = '#d9e0ea';
  ctx.fillRect(-3, -12, 6, 24);
  ctx.restore();
  // The fist on the strap: four gloved fingers wrapped over it, knuckles lit, the thumb across them.
  ctx.save();
  ctx.translate(392, 646 + bob * 0.3);
  ctx.rotate(-0.5);
  painted(ctx, () => poly(ctx, [[-60, 40], [-40, 160], [70, 160], [60, 30]]), JACKET, '#ffe3a0', 5, -5, [[INK, [[-60, 40], [-40, 160], [0, 160], [-10, 40]]]]);
  for (let k = 0; k < 4; k += 1) {
    const fx = -48 + k * 28;
    cutout(ctx, () => { ctx.beginPath(); ctx.roundRect(fx, -46 + (k === 0 || k === 3 ? 8 : 0), 27, 78, 12); }, 3, -4, '#ffe3a0', '#16130f');
    ctx.fillStyle = '#8a95a8';
    ctx.fillRect(fx + 6, -40 + (k === 0 || k === 3 ? 8 : 0), 15, 4);
  }
  cutout(ctx, () => { ctx.beginPath(); ctx.roundRect(-58, 10, 66, 26, 12); }, 3, -4, '#ffe3a0', '#16130f');
  ctx.restore();
  // Hood: cloth around the head, tilted with it, shadow on the far side.
  ctx.save();
  ctx.translate(478, 404 + bob);
  ctx.rotate(-0.2);
  painted(ctx, () => poly(ctx, [[-112, 120], [-140, 20], [-128, -96], [-70, -158], [0, -176], [74, -160], [128, -100], [142, 10], [116, 120], [40, 150], [-40, 150]]), '#29344c', '#ffe3a0', 7, -5, [
    ['#4a5f86', [[40, -170], [74, -160], [128, -100], [142, 10], [116, 120], [90, 120], [100, 0], [80, -110]]],
    [INK, [[-112, 120], [-140, 20], [-128, -96], [-90, -140], [-96, 0], [-70, 130]]],
  ]);
  line(ctx, [[-120, 40], [-130, -60], [-76, -130]], '#111826', 4);
  line(ctx, [[110, 100], [70, 140], [20, 140]], '#8aa2c8', 3);
  ctx.restore();
  // The plate, a third of the frame high, tilted, coming straight at the viewer.
  drawPlateMask(ctx, 474, 408 + bob, 94, 120, -0.2, 'half');
  ctx.restore();
}

/** The torch's beam: a hard-edged cone from the guard's torch, across the gap, onto HALF's mask. */
function drawCone(ctx, t) {
  const ox = 1026;
  const oy = 467;
  const a = Math.atan2(452 - oy, 478 - ox) + Math.sin(t * 0.8) * 0.01;
  const spread = 0.085;
  const far = 1300;
  const edge = (s) => [ox + Math.cos(a + s) * far, oy + Math.sin(a + s) * far];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.lineTo(...edge(-spread));
  ctx.lineTo(...edge(spread));
  ctx.closePath();
  const g = ctx.createLinearGradient(ox, oy, ox + Math.cos(a) * far, oy + Math.sin(a) * far);
  g.addColorStop(0, 'rgba(255,250,225,0.5)');
  g.addColorStop(0.45, 'rgba(255,235,180,0.2)');
  g.addColorStop(1, 'rgba(255,220,150,0.06)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  // The hard edges of the cone.
  ctx.strokeStyle = 'rgba(255,246,214,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.lineTo(...edge(-spread));
  ctx.moveTo(ox, oy);
  ctx.lineTo(...edge(spread));
  ctx.stroke();
  // The lens: the hot white point.
  const hg = ctx.createRadialGradient(ox, oy, 0, ox, oy, 44);
  hg.addColorStop(0, 'rgba(255,255,255,1)');
  hg.addColorStop(0.4, 'rgba(255,244,210,0.7)');
  hg.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(ox, oy, 44, 0, Math.PI * 2);
  ctx.fill();
}

/** The money in the air: notes streaming out of the split bag, up through the light. */
function drawNotes(ctx, t) {
  let s = 23;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 34; i += 1) {
    const u = (rnd() + t * 0.05) % 1;
    const spread = (rnd() - 0.5) * 160;
    // A curve from the bag's torn mouth up past the vault's glare, fanning out at the top; it
    // keeps to the gap between the lettering and the guard's face.
    const x = (1 - u) * (1 - u) * 862 + 2 * (1 - u) * u * 900 + u * u * 920 + spread * (0.2 + u * 0.4);
    const y = (1 - u) * (1 - u) * 400 + 2 * (1 - u) * u * 200 + u * u * -40 + spread * 0.2;
    note(ctx, x, y, rnd() * 6 + t * (0.6 + rnd()), Math.cos(t * (2 + rnd() * 3) + i), i % 4 === 0);
  }
  // A few still clearing the bag, nearer and larger.
  for (const [x, y, r] of [[880, 370, -0.6], [910, 330, 0.4], [860, 300, -0.2]]) note(ctx, x, y - Math.sin(t * 2 + x) * 6, r + Math.sin(t + x) * 0.2, 1, false);
}

/** LAST QUARTER, drawn: slanted heavy letters with ink edges, a hard torch beam cutting through
 * them, and a quarter moon bitten out of the Q. */
function drawLettering(ctx, t) {
  ctx.save();
  ctx.translate(46, 0);
  ctx.transform(1, 0, -0.2, 1, 0, 0);
  ctx.lineJoin = 'round';
  const word = (text, x, y, size, fill) => {
    ctx.font = `900 ${size}px ${FONT}`;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.strokeStyle = INK;
    ctx.lineWidth = size * 0.2;
    ctx.strokeText(text, x + 8, y + 8);
    ctx.fillText(text, x + 8, y + 8);
    ctx.lineWidth = size * 0.16;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  };
  // The beam cutting the letters: a hard white band across a warm fill.
  const cut = ctx.createLinearGradient(80, 60, 520, 260);
  cut.addColorStop(0, '#fff3d0');
  cut.addColorStop(0.46, '#ffcf55');
  cut.addColorStop(0.46, '#ffffff');
  cut.addColorStop(0.6, '#ffffff');
  cut.addColorStop(0.6, '#ffdc5a');
  cut.addColorStop(1, '#ffc23a');
  // The strip: what kind of game this is, in the same lettering.
  ctx.fillStyle = INK;
  ctx.fillRect(34, 16, 452, 40);
  ctx.font = `900 26px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd45e';
  ctx.fillText('A 60-SECOND VAULT JOB', 50, 46);
  word('LAST', 40, 124, 66, '#fff3d0');
  word('QUARTER', 40, 230, 112, cut);
  // The quarter moon in the Q's bowl: the plate's own black and white halves.
  ctx.font = `900 112px ${FONT}`;
  const qx = 40 + ctx.measureText('Q').width * 0.5;
  ctx.restore();
  ctx.save();
  ctx.translate(46, 0);
  ctx.transform(1, 0, -0.2, 1, 0, 0);
  ctx.beginPath();
  ctx.arc(qx, 186, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#fbf7ee';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(qx, 186, 22, Math.PI / 2, Math.PI * 1.5);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.arc(qx, 186, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * The whole title panel. `prompt(ctx)` draws the key prompt on top; the hook line runs along
 * the bottom in a band of night.
 */
export function drawBlazeTitle(ctx, w, h, t) {
  drawBurst(ctx, w, h, t);
  drawVault(ctx, t);
  drawGuard(ctx, t);
  drawBag(ctx);
  drawRobber(ctx, t);
  drawNotes(ctx, t);
  drawGrab(ctx, t);
  drawCone(ctx, t);
  drawLettering(ctx, t);
  // The hook: one line, in a band of night along the bottom.
  ctx.fillStyle = 'rgba(11,7,5,0.88)';
  ctx.fillRect(0, h - 58, w, 58);
  ctx.font = `900 27px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff1d6';
  ctx.fillText('Every bag pays more and slows you down.', w * 0.33, h - 29);
  ctx.fillStyle = '#ffd45e';
  ctx.fillText("It only counts in the van.", w * 0.78, h - 29);
}
