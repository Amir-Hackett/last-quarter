// The title screen as one panel of a comic, lit by the guard's torch: a hard burst of white and
// amber floods the frame from just behind HALF's shoulder, alarm red bleeds in from the left, and
// both people are solid black ink cut out against it. HALF comes at the viewer chest-up, the
// half-moon plate tilted, one fist on the strap; behind them the duffel has split and notes
// stream through the light; the guard looms in, shouting, a glove one second from the strap.
import { drawPlateMask } from './cover-art.js';

const INK = '#0b0705';
const FONT = '"Arial Black", "Arial Bold", Impact, "Helvetica Neue", sans-serif';
/** Where the torch is: the centre of the burst. */
const BURST = { x: 800, y: 214 };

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

/** The guard, behind and to the right: cap, the jaw lit from below the peak, mouth open, shouting. */
function drawGuard(ctx, t) {
  const lean = Math.sin(t * 2.2) * 3;
  // Body: a long coat, shoulders squared toward HALF.
  cutout(ctx, () => poly(ctx, [[792, 720], [806, 470], [842, 372], [930, 334], [1010, 336], [1130, 352], [1236, 392], [1280, 430], [1280, 720]]), -6, -3);
  // Collar band and a badge catching the light.
  ctx.fillStyle = '#ffd36a';
  poly(ctx, [[1040, 420], [1064, 414], [1070, 440], [1046, 446]]);
  ctx.fill();
  // Head and the peaked cap.
  cutout(ctx, () => poly(ctx, [[912, 250], [930, 214], [1006, 206], [1030, 250], [1022, 312], [990, 344], [946, 346], [916, 312]]), -6, -2);
  cutout(ctx, () => poly(ctx, [[900, 214], [906, 172], [960, 150], [1030, 156], [1056, 186], [1046, 216]]), -5, -3);
  // The peak, low and hard, jutting at HALF.
  cutout(ctx, () => poly(ctx, [[910, 210], [1046, 214], [1040, 228], [884, 236], [858, 232]]), -4, -3, '#fff1c4');
  // Under the peak: eyes lost in shadow; the jaw and the shouting mouth lit by the torch's spill.
  const jaw = ctx.createLinearGradient(920, 250, 1000, 340);
  jaw.addColorStop(0, '#ffe7a6');
  jaw.addColorStop(1, '#c46a1a');
  ctx.fillStyle = jaw;
  poly(ctx, [[914, 268], [952, 262], [982, 274], [990, 312], [968, 338], [940, 340], [918, 318]]);
  ctx.fill();
  // The open mouth, shouting.
  ctx.fillStyle = INK;
  poly(ctx, [[924, 290 + lean * 0.2], [948, 284], [966, 294], [960, 322 + lean], [934, 326 + lean]]);
  ctx.fill();
  ctx.fillStyle = '#fff4d6';
  ctx.fillRect(930, 288, 26, 5);
  // Hard ink across the jaw's shadow side.
  ctx.fillStyle = INK;
  poly(ctx, [[972, 276], [992, 270], [1000, 320], [970, 342]]);
  ctx.fill();
  // The torch arm, raised, the torch pointing past HALF at the viewer.
  cutout(ctx, () => poly(ctx, [[930, 360], [900, 300], [870, 262], [850, 236], [870, 222], [900, 246], [942, 300], [970, 352]]), -5, -3);
  ctx.save();
  ctx.translate(836, 226);
  ctx.rotate(-2.5);
  ctx.fillStyle = INK;
  ctx.fillRect(-16, -14, 66, 28);
  ctx.restore();
}

/** The guard's reaching arm and gloved hand, fingers spread, one second from closing on the strap.
 * Drawn after HALF, so it comes over the split bag. */
function drawGrab(ctx, t) {
  const reach = Math.sin(t * 3) * 4;
  cutout(ctx, () => poly(ctx, [[930, 470], [860, 440], [780, 428], [736, 420], [740, 396], [790, 392], [870, 404], [940, 430]]), -5, -4);
  const hx = 712 - reach;
  const hy = 412;
  cutout(ctx, () => { ctx.beginPath(); ctx.ellipse(hx, hy, 34, 28, -0.3, 0, Math.PI * 2); }, -4, -4);
  for (const [ax, ay, bx, by] of [[-20, -18, -52, -30], [-28, -4, -66, 2], [-24, 10, -58, 34], [-12, 20, -34, 54], [14, -22, 2, -58]]) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffe3a0';
    ctx.lineWidth = 19;
    ctx.beginPath();
    ctx.moveTo(hx + ax - 3, hy + ay - 3);
    ctx.quadraticCurveTo(hx + (ax + bx) / 2 - 3, hy + (ay + by) / 2 - 8, hx + bx - 3, hy + by - 3);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(hx + ax, hy + ay);
    ctx.quadraticCurveTo(hx + (ax + bx) / 2, hy + (ay + by) / 2 - 5, hx + bx, hy + by);
    ctx.stroke();
  }
}

/** HALF: chest up, coming at the viewer, one shoulder forward, a fist on the strap, the plate tilted. */
function drawRobber(ctx, t) {
  const bob = Math.sin(t * 1.6) * 3;
  // The split duffel behind the far shoulder, its mouth torn open.
  cutout(ctx, () => poly(ctx, [[600, 470], [640, 404], [760, 372], [880, 400], [930, 470], [900, 560], [800, 610], [680, 600], [610, 550]]), 6, -5);
  ctx.fillStyle = '#ffcf6a';
  poly(ctx, [[688, 404], [730, 392], [776, 400], [822, 392], [860, 410], [820, 420], [776, 414], [730, 424]]);
  ctx.fill();
  // Shoulders and torso: work jacket, near shoulder thrown forward.
  cutout(ctx, () => poly(ctx, [[60, 720], [96, 610], [180, 548], [318, 506], [410, 528], [540, 532], [640, 506], [740, 540], [808, 610], [836, 720]]), 7, -5);
  // Raised collar, two hard points either side of the neck.
  cutout(ctx, () => poly(ctx, [[330, 512], [350, 444], [420, 496], [540, 500], [612, 440], [640, 512], [540, 548], [410, 548]]), 6, -5);
  // Folds and seams as dark-brown planes inside the black, so the ink has a body under it.
  ctx.fillStyle = '#2a1c12';
  poly(ctx, [[180, 600], [300, 560], [250, 650], [150, 700]]);
  ctx.fill();
  poly(ctx, [[600, 560], [720, 600], [700, 690], [620, 640]]);
  ctx.fill();
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(470, 548);
  ctx.lineTo(486, 720);
  ctx.moveTo(240, 560);
  ctx.quadraticCurveTo(220, 620, 250, 700);
  ctx.stroke();
  // The zip pull, catching the light.
  ctx.fillStyle = '#ffd36a';
  ctx.fillRect(482, 596, 9, 22);
  // The strap from the far shoulder down across the chest.
  ctx.lineCap = 'butt';
  ctx.strokeStyle = '#ffd88a';
  ctx.lineWidth = 50;
  ctx.beginPath();
  ctx.moveTo(670, 500);
  ctx.lineTo(244, 730);
  ctx.stroke();
  ctx.strokeStyle = '#18100a';
  ctx.lineWidth = 44;
  ctx.beginPath();
  ctx.moveTo(666, 506);
  ctx.lineTo(240, 736);
  ctx.stroke();
  ctx.strokeStyle = '#3c2a1a';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(656, 498);
  ctx.lineTo(234, 726);
  ctx.stroke();
  ctx.setLineDash([]);
  // The fist on the strap: four gloved fingers wrapped over it, the thumb across them.
  ctx.save();
  ctx.translate(392, 646 + bob * 0.3);
  ctx.rotate(-0.5);
  // Forearm coming up from below the frame.
  cutout(ctx, () => poly(ctx, [[-60, 40], [-40, 160], [70, 160], [60, 30]]), 5, -5);
  for (let k = 0; k < 4; k += 1) {
    const fx = -48 + k * 28;
    cutout(ctx, () => { ctx.beginPath(); ctx.roundRect(fx, -46 + (k === 0 || k === 3 ? 8 : 0), 27, 78, 12); }, 3, -4, '#ffe3a0', '#120c08');
  }
  // Knuckle creases.
  ctx.strokeStyle = '#3e2c1c';
  ctx.lineWidth = 2.5;
  for (let k = 0; k < 4; k += 1) {
    ctx.beginPath();
    ctx.moveTo(-44 + k * 28, -8);
    ctx.lineTo(-26 + k * 28, -8);
    ctx.stroke();
  }
  // Thumb, over the first two fingers.
  cutout(ctx, () => { ctx.beginPath(); ctx.roundRect(-58, 10, 66, 26, 12); }, 3, -4, '#ffe3a0', '#120c08');
  ctx.restore();
  // Hood: cloth around the head, peaked a little over the brow, tilted with the head.
  ctx.save();
  ctx.translate(478, 404 + bob);
  ctx.rotate(-0.2);
  cutout(ctx, () => poly(ctx, [[-112, 120], [-140, 20], [-128, -96], [-70, -158], [0, -176], [74, -160], [128, -100], [142, 10], [116, 120], [40, 150], [-40, 150]]), 7, -5);
  ctx.strokeStyle = '#3a2818';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-120, 40);
  ctx.quadraticCurveTo(-130, -60, -76, -130);
  ctx.moveTo(110, 100);
  ctx.quadraticCurveTo(70, 140, 20, 140);
  ctx.stroke();
  ctx.restore();
  // The plate, a third of the frame high, tilted, coming straight at the viewer.
  drawPlateMask(ctx, 474, 408 + bob, 94, 120, -0.2, 'half');
}

/** The money in the air: notes streaming out of the split bag, up through the light. */
function drawNotes(ctx, t) {
  let s = 23;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 34; i += 1) {
    const u = (rnd() + t * 0.05) % 1;
    const spread = (rnd() - 0.5) * 160;
    // A curve from the bag's torn mouth straight up through the torch's light, fanning out at the
    // top; it keeps to the gap between the lettering and the guard's face.
    const x = (1 - u) * (1 - u) * 790 + 2 * (1 - u) * u * 770 + u * u * 840 + spread * (0.25 + u * 0.6);
    const y = (1 - u) * (1 - u) * 400 + 2 * (1 - u) * u * 170 + u * u * -40 + spread * 0.2;
    note(ctx, x, y, rnd() * 6 + t * (0.6 + rnd()), Math.cos(t * (2 + rnd() * 3) + i), i % 4 === 0);
  }
  // A few still clearing the bag, nearer and larger.
  for (const [x, y, r] of [[770, 360, -0.6], [820, 320, 0.4], [736, 300, -0.2]]) note(ctx, x, y - Math.sin(t * 2 + x) * 6, r + Math.sin(t + x) * 0.2, 1, false);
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
  word('LAST', 40, 104, 78, '#fff3d0');
  word('QUARTER', 40, 230, 126, cut);
  // The quarter moon in the Q's bowl: the plate's own black and white halves.
  ctx.font = `900 126px ${FONT}`;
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
  drawGuard(ctx, t);
  drawRobber(ctx, t);
  drawNotes(ctx, t);
  drawGrab(ctx, t);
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
