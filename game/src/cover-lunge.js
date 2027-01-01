// The title screen, one moment: HALF lunges toward us and the exit, bent under a tower of strapped,
// bulging canvas bags, head turned back, eyes wide and darting at the light, sweat flying, cash
// tearing loose. The guard's torch lands on HALF with a hard edge between lit and unlit; right
// behind, large and fully lit, the guard's furious face, one hand reaching for HALF's collar, half a
// second before it closes. The title, one button, the hook and the 60-second line keep to a clean
// left column.
import { dots, flare, inked, letters, caption, note, poly, rim, smooth } from './cover-face.js';

const INK = '#0a0705';
const JACKET = '#1a1411';
const AMBER = '#ffb52e';
const HOT = '#fff2cc';
const CANVAS = '#c8ad72';
const CANVAS_DARK = '#8c7442';
const STRAP = '#3f2a1a';
const SKIN = '#f0b486';
const SKIN_SHADE = '#c67d56';
const COAT = '#3e5a94';

/** The three compositions tried; the cover uses `COMPS.B`. Positions are for a 1280x720 frame. */
// Each: HALF's head and size, the bag tower (in HALF's units: x, y, rx, ry, turn, notes tearing
// out), the guard's face and size, the torch, the reaching arm (shoulder, elbow, hand, direction).
const TOWER_RIGHT = [[190, 200, 140, 86, 0.3], [250, 80, 130, 80, -0.14], [320, -40, 116, 72, 0.22, 5]];
const TOWER_UP = [[160, 190, 136, 84, 0.3], [205, 70, 128, 80, -0.16], [170, -50, 118, 74, 0.2], [225, -160, 106, 66, -0.1, 5]];
export const COMPS = {
  // The guard's face above and behind HALF, hand coming down on the hood; tower to the right.
  A: { half: { x: 770, y: 455, s: 0.9 }, bags: TOWER_RIGHT, guard: { x: 1040, y: 175, s: 0.92 }, torch: { x: 1215, y: 400 }, arm: { sh: [900, 330], el: [840, 300], reach: { x: 850, y: 372 }, a: 1.9 } },
  // The guard big at the right edge, lower, the torch in HALF's face from the side; tall tower.
  B: { half: { x: 735, y: 470, s: 0.85 }, bags: TOWER_UP, guard: { x: 1160, y: 300, s: 1.2 }, torch: { x: 1090, y: 560 }, arm: { sh: [975, 470], el: [925, 390], reach: { x: 850, y: 410 }, a: 2.6 } },
  // HALF close up and huge, the guard smaller behind over the tower, lamp-lit from above.
  C: { half: { x: 800, y: 470, s: 1.05 }, bags: TOWER_RIGHT, guard: { x: 1130, y: 150, s: 0.72 }, torch: { x: 1235, y: 330 }, arm: { sh: [1010, 280], el: [930, 250], reach: { x: 885, y: 330 }, a: 2.2 } },
};

/** A tapered limb from a to b through the bend c, w1 wide at a and w2 at b. */
function limb(ctx, a, c, b, w1, w2, fill, light) {
  const n = (p, q) => { const dx = q[0] - p[0]; const dy = q[1] - p[1]; const d = Math.hypot(dx, dy) || 1; return [-dy / d, dx / d]; };
  const na = n(a, c);
  const nb = n(c, b);
  const nc = [(na[0] + nb[0]) / 2, (na[1] + nb[1]) / 2];
  const wc = (w1 + w2) / 2;
  const shape = () => smooth(ctx, [
    [a[0] + na[0] * w1, a[1] + na[1] * w1], [c[0] + nc[0] * wc, c[1] + nc[1] * wc], [b[0] + nb[0] * w2, b[1] + nb[1] * w2],
    [b[0] + (b[0] - c[0]) * 0.08, b[1] + (b[1] - c[1]) * 0.08],
    [b[0] - nb[0] * w2, b[1] - nb[1] * w2], [c[0] - nc[0] * wc, c[1] - nc[1] * wc], [a[0] - na[0] * w1, a[1] - na[1] * w1],
  ]);
  inked(ctx, shape, fill, 6);
  if (light) rim(ctx, shape, light[0], light[1], 8);
}

/**
 * A bulging canvas sack on its side: fat, pale khaki so it stands off the black hood, two dark
 * straps round it with buckles, a seam, and (when `open`) a split zip with notes tearing out.
 */
function canvasBag(ctx, x, y, rx, ry, rot, light, open = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const body = () => smooth(ctx, [[-rx, -ry * 0.1], [-rx * 0.85, -ry * 0.85], [-rx * 0.3, -ry * 1.02], [rx * 0.35, -ry * 0.98], [rx * 0.9, -ry * 0.75], [rx * 1.02, 0], [rx * 0.88, ry * 0.78], [rx * 0.3, ry], [-rx * 0.4, ry * 0.98], [-rx * 0.92, ry * 0.7]]);
  inked(ctx, body, CANVAS, 6);
  ctx.save();
  body();
  ctx.clip();
  // Shade under the bulge, and canvas weave in halftone.
  const g = ctx.createLinearGradient(0, -ry, 0, ry);
  g.addColorStop(0, 'rgba(255,240,200,0.35)');
  g.addColorStop(0.5, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(60,40,10,0.45)');
  ctx.fillStyle = g;
  ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
  dots(ctx, -rx, -ry, rx, ry, 8, (px, py) => Math.max(0, (py / ry) * 2), 'rgba(80,55,20,0.45)');
  // Creases pulled by the straps.
  ctx.strokeStyle = CANVAS_DARK;
  ctx.lineWidth = 3;
  for (const k of [-0.7, 0.05, 0.75]) {
    ctx.beginPath();
    ctx.moveTo(rx * k, -ry * 0.9);
    ctx.quadraticCurveTo(rx * (k + 0.1), 0, rx * (k - 0.05), ry * 0.9);
    ctx.stroke();
  }
  ctx.restore();
  rim(ctx, body, light[0], light[1], Math.max(6, ry * 0.12), HOT);
  // Two straps round the bag, each with a buckle.
  for (const k of [-0.45, 0.4]) {
    const strap = () => poly(ctx, [[rx * k - 10, -ry * 1.04], [rx * k + 12, -ry * 1.04], [rx * k + 16, ry * 1.0], [rx * k - 6, ry * 1.0]]);
    inked(ctx, strap, STRAP, 4);
    inked(ctx, () => { ctx.beginPath(); ctx.roundRect(rx * k - 12, -ry * 0.18, 28, 24, 4); }, '#e0c27a', 4);
    inked(ctx, () => { ctx.beginPath(); ctx.rect(rx * k - 4, -ry * 0.18 + 6, 12, 12); }, STRAP, 2);
  }
  // End cap stitching.
  ctx.strokeStyle = CANVAS_DARK;
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(rx * 0.82, 0, rx * 0.12, ry * 0.7, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (open) {
    // The zip split along the top, notes bursting out of it.
    ctx.fillStyle = '#231a10';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.1, -ry * 0.92, rx * 0.5, ry * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < open; i += 1) {
      const t = (i + 0.5) / open;
      note(ctx, -rx * 0.55 + rx * 0.9 * t, -ry * 0.95 - Math.sin(t * Math.PI) * ry * 0.25, ry * 0.7, (t - 0.5) * 1.4);
    }
  }
  ctx.restore();
}

/**
 * HALF's plate, turned three-quarters: black on our left, bone white on our right (the side
 * turned to the light), a hard amber rim on the black half, eye holes wide open with small pupils
 * jammed into the corners looking `look` (+1 to our right). `crack` splits it; `slip` tilts it askew.
 */
export function fearMask(ctx, cx, cy, rx, ry, look, crack = 0, slip = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(slip);
  const plate = () => {
    ctx.beginPath();
    ctx.moveTo(0, -ry);
    ctx.bezierCurveTo(rx * 0.95, -ry, rx * 1.05, ry * 0.35, rx * 0.34, ry * 0.92);
    ctx.quadraticCurveTo(0, ry * 1.06, -rx * 0.3, ry * 0.9);
    ctx.bezierCurveTo(-rx * 0.9, ry * 0.4, -rx * 0.9, -ry, 0, -ry);
    ctx.closePath();
  };
  plate();
  const g = ctx.createLinearGradient(-rx, 0, rx, 0);
  g.addColorStop(0, '#e9dfcc');
  g.addColorStop(0.6, '#ffffff');
  g.addColorStop(1, '#fffaf0');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  plate();
  ctx.clip();
  ctx.fillStyle = '#060404';
  ctx.fillRect(-rx * 1.2, -ry * 1.2, rx * 1.12, ry * 2.4);
  // The cheekbone's plane on the white half.
  ctx.fillStyle = 'rgba(150,120,90,0.25)';
  poly(ctx, [[rx * 0.05, ry * 0.05], [rx * 0.6, ry * 0.2], [rx * 0.2, ry * 0.6]]);
  ctx.fill();
  ctx.restore();
  plate();
  ctx.lineWidth = rx * 0.07;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // Amber rim along the black half, so it reads against the hood.
  ctx.save();
  ctx.beginPath();
  ctx.rect(-rx * 1.3, -ry * 1.3, rx * 1.22, ry * 2.6);
  ctx.clip();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = rx * 0.06;
  ctx.beginPath();
  ctx.ellipse(-rx * 0.02, 0, rx * 0.8, ry * 0.93, 0, Math.PI * 0.55, Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();
  // Wide eye holes, the far one foreshortened; small pupils jammed toward the light.
  for (const [ex, w] of [[-rx * 0.38, rx * 0.36], [rx * 0.46, rx * 0.3]]) {
    const ey = -ry * 0.12;
    const hole = () => { ctx.beginPath(); ctx.ellipse(ex, ey, w, ry * 0.2, 0, 0, Math.PI * 2); };
    hole();
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.save();
    hole();
    ctx.clip();
    ctx.fillStyle = '#fffdf6';
    ctx.beginPath();
    ctx.ellipse(ex, ey, w * 0.86, ry * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    const px = ex + look * w * 0.55;
    const py = ey - ry * 0.02;
    ctx.fillStyle = '#5a2e0c';
    ctx.beginPath();
    ctx.arc(px, py, rx * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(px, py, rx * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(px + rx * 0.03, py - rx * 0.035, rx * 0.025, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    hole();
    ctx.lineWidth = rx * 0.045;
    ctx.strokeStyle = ex < 0 ? AMBER : INK;
    ctx.stroke();
  }
  if (crack) {
    ctx.strokeStyle = ctx.fillStyle = INK;
    ctx.lineWidth = rx * 0.045;
    ctx.beginPath();
    ctx.moveTo(rx * 0.2, -ry);
    ctx.lineTo(rx * 0.1, -ry * 0.55);
    ctx.lineTo(rx * 0.3, -ry * 0.35);
    ctx.lineTo(rx * 0.12, ry * 0.05);
    ctx.lineTo(rx * 0.35, ry * 0.4);
    ctx.moveTo(rx * 0.3, -ry * 0.35);
    ctx.lineTo(rx * 0.62, -ry * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

/** Drops of sweat flying off, pale blue with an ink edge. */
function sweat(ctx, drops) {
  for (const [x, y, r, a] of drops) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    inked(ctx, () => { ctx.beginPath(); ctx.moveTo(0, -r * 2.2); ctx.quadraticCurveTo(r * 1.1, -r * 0.2, 0, r); ctx.quadraticCurveTo(-r * 1.1, -r * 0.2, 0, -r * 2.2); }, '#dff4ff', 3);
    ctx.restore();
  }
}

/** An open glove, fingers splayed, pointing along angle `a`. */
function openGlove(ctx, x, y, s, a, light) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(s, s);
  const palm = () => smooth(ctx, [[-30, -26], [20, -30], [40, -10], [38, 20], [10, 32], [-30, 24]]);
  [[-14, 58, -0.22], [0, 66, -0.05], [14, 62, 0.1], [26, 50, 0.28]].forEach(([oy, len, ang]) => {
    ctx.save();
    ctx.translate(30, oy * 1.2 - 4);
    ctx.rotate(ang);
    inked(ctx, () => { ctx.beginPath(); ctx.roundRect(0, -9, len, 18, 9); }, '#1c1512', 5);
    ctx.restore();
  });
  ctx.save();
  ctx.translate(-4, -26);
  ctx.rotate(-1.0);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(0, -9, 44, 18, 9); }, '#1c1512', 5);
  ctx.restore();
  inked(ctx, palm, '#1c1512', 6);
  if (light) rim(ctx, palm, light[0], light[1], 6);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-56, -26, 30, 52, 8); }, '#2e241c', 5);
  ctx.restore();
}

/**
 * HALF lunging toward us, the body leaning down to our left, the bag tower rising off the back to
 * our right, the head turned back over the shoulder at the light. (x, y) is the centre of the head.
 */
function halfLunge(ctx, x, y, s, light, bags) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // The tower of bags, strapped to the back.
  for (const [bx, by, rx, ry, rot, open] of bags) canvasBag(ctx, bx, by, rx, ry, rot, light, open);
  // The back arm, hooked through a strap behind.
  limb(ctx, [120, 150], [210, 235], [150, 300], 34, 24, JACKET, light);
  // Torso, leaning toward us and to our left.
  const torso = () => smooth(ctx, [[-10, 100], [-130, 140], [-210, 240], [-230, 340], [40, 360], [150, 300], [160, 180], [110, 110]]);
  inked(ctx, torso, JACKET, 7);
  ctx.save();
  torso();
  ctx.clip();
  dots(ctx, -240, 90, 170, 370, 11, (px, py) => Math.max(0, 2.2 - Math.abs(py - 190) / 60), 'rgba(255,181,46,0.18)');
  ctx.strokeStyle = '#3a2e26';
  ctx.lineWidth = 4;
  for (const [a, b, c] of [[[-150, 180], [-120, 260], [-160, 340]], [[60, 160], [40, 260], [70, 350]]]) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.quadraticCurveTo(b[0], b[1], c[0], c[1]);
    ctx.stroke();
  }
  ctx.restore();
  rim(ctx, torso, light[0], light[1], 10);
  // The bag harness: a wide strap over the shoulder and across the chest to the hip.
  const harness = () => poly(ctx, [[90, 110], [135, 125], [-110, 350], [-160, 330]]);
  inked(ctx, harness, STRAP, 5);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-40, 208, 44, 36, 5); }, '#e0c27a', 4);
  // The front arm flung out toward the exit, glove open.
  limb(ctx, [-120, 160], [-215, 225], [-280, 175], 36, 26, JACKET, light);
  openGlove(ctx, -292, 168, 1.05, Math.PI + 0.55, light);
  // The hood: peaked at the back, pulled forward over the brow, draping into the shoulders.
  const hood = () => smooth(ctx, [[10, -150], [95, -120], [132, -40], [126, 40], [112, 120], [40, 135], [-60, 124], [-112, 60], [-116, -30], [-80, -108]]);
  inked(ctx, hood, JACKET, 8);
  ctx.save();
  hood();
  ctx.clip();
  ctx.strokeStyle = '#3a2e26';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(10, -150);
  ctx.quadraticCurveTo(110, -60, 100, 120);
  ctx.stroke();
  ctx.restore();
  rim(ctx, hood, light[0], light[1], 12);
  rim(ctx, hood, light[0], light[1], 4, HOT);
  ctx.restore();
}

/** HALF's face in the hood's opening: the plate, and sweat flying off (drawn over the beam's tint). */
function halfFace(ctx, x, y, s, look, crack = 0, slip = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#060404';
  smooth(ctx, [[0, -104], [62, -92], [92, -40], [90, 30], [64, 92], [10, 110], [-48, 92], [-84, 40], [-88, -30], [-60, -86]]);
  ctx.fill();
  if (slip) {
    // The plate knocked askew: a strip of the face behind shows at the edge, one wide eye in it.
    inked(ctx, () => smooth(ctx, [[30, -60], [86, -40], [88, 30], [60, 80], [40, 20]]), SKIN_SHADE, 4);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(68, -8, 13, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c0e06';
    ctx.beginPath();
    ctx.arc(66, -8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  fearMask(ctx, 8 - slip * 60, 6 + slip * 20, 70, 92, look, crack, slip);
  sweat(ctx, [[-118, -70, 11, -0.9], [-150, -20, 8, -1.2], [-100, -128, 9, -0.5], [-165, -95, 7, -1.0], [138, -105, 8, 0.7]]);
  ctx.restore();
}

/**
 * The guard, large and fully lit, facing to our left: cap pulled down, brows crushed together,
 * mouth open in a shout, the near hand reaching for HALF's collar. (x, y) is the centre of the face.
 */
function guardFurious(ctx, x, y, s, reach, torch) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Shoulders and coat, cropped by the frame.
  const coat = () => smooth(ctx, [[-60, 95], [-230, 150], [-330, 300], [-360, 600], [380, 600], [360, 260], [240, 130], [60, 100]]);
  inked(ctx, coat, COAT, 7);
  ctx.save();
  coat();
  ctx.clip();
  ctx.fillStyle = 'rgba(10,20,50,0.35)';
  poly(ctx, [[60, 100], [380, 200], [380, 600], [120, 600]]);
  ctx.fill();
  ctx.fillStyle = AMBER;
  for (const by of [230, 320, 410]) {
    ctx.beginPath();
    ctx.arc(-40, by, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  rim(ctx, coat, -1, -0.4, 10);
  // Collar.
  inked(ctx, () => poly(ctx, [[-70, 90], [-20, 150], [30, 100], [90, 150], [80, 88], [-60, 82]]), '#2c4270', 5);
  // Neck and head.
  inked(ctx, () => poly(ctx, [[-40, 60], [50, 60], [55, 110], [-45, 110]]), SKIN_SHADE, 5);
  const head = () => smooth(ctx, [[-60, -95], [40, -100], [88, -55], [92, 20], [70, 80], [20, 112], [-40, 108], [-78, 78], [-96, 30], [-92, -40]]);
  inked(ctx, head, SKIN, 7);
  ctx.save();
  head();
  ctx.clip();
  ctx.fillStyle = SKIN_SHADE;
  smooth(ctx, [[30, -100], [100, -60], [100, 80], [40, 115], [52, 40], [60, -30]]);
  ctx.fill();
  ctx.restore();
  // Ear.
  inked(ctx, () => { ctx.beginPath(); ctx.ellipse(70, 5, 16, 26, 0.2, 0, Math.PI * 2); }, SKIN_SHADE, 5);
  // Nose, jutting to our left.
  inked(ctx, () => poly(ctx, [[-70, -20], [-118, 38], [-100, 50], [-70, 44]]), SKIN, 5);
  // Brows crushed down toward the nose; eyes narrowed on HALF.
  for (const [pts, ex] of [[[[-100, -45], [-42, -18], [-46, -4], [-104, -30]], -68], [[[-16, -16], [42, -44], [46, -30], [-12, -2]], 12]]) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(ex, 0, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c0e06';
    ctx.beginPath();
    ctx.arc(ex - 8, 2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.ellipse(ex, 0, 18, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    inked(ctx, () => poly(ctx, pts), '#2a1608', 3);
  }
  // Furrows.
  ctx.strokeStyle = SKIN_SHADE;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-40, -40);
  ctx.lineTo(-30, -60);
  ctx.moveTo(-26, -36);
  ctx.lineTo(-14, -58);
  ctx.moveTo(-62, 52);
  ctx.quadraticCurveTo(-88, 60, -84, 86);
  ctx.stroke();
  // The shout: mouth open, upper teeth, tongue.
  const mouth = () => smooth(ctx, [[-78, 58], [-30, 52], [-6, 66], [-18, 96], [-52, 102], [-80, 84]]);
  inked(ctx, mouth, '#4a0c0c', 5);
  ctx.save();
  mouth();
  ctx.clip();
  ctx.fillStyle = '#fff8ee';
  ctx.fillRect(-90, 50, 90, 14);
  ctx.fillStyle = '#c04848';
  ctx.beginPath();
  ctx.ellipse(-42, 102, 26, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // The cap: crown, band, badge, the peak pulled low over the brows.
  inked(ctx, () => poly(ctx, [[-96, -70], [-92, -140], [-20, -168], [80, -150], [98, -70]]), '#24365e', 7);
  inked(ctx, () => poly(ctx, [[-98, -84], [98, -84], [98, -64], [-98, -64]]), '#0f1628', 5);
  inked(ctx, () => poly(ctx, [[-96, -70], [-176, -52], [-168, -36], [-60, -48]]), '#0b0f1c', 6);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  poly(ctx, [[-150, -50], [-100, -60], [-96, -56], [-146, -46]]);
  ctx.fill();
  inked(ctx, () => poly(ctx, [[-22, -132], [8, -132], [12, -100], [-5, -90], [-24, -100]]), AMBER, 4);
  ctx.restore();
  // The torch, low in the far hand, pointing at HALF.
  ctx.save();
  ctx.translate(torch.x, torch.y);
  ctx.rotate(Math.atan2(reach.y + 30 - torch.y, reach.x - 110 - torch.x));
  ctx.scale(s, s);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(0, -14, 90, 28, 8); }, '#2a2a30', 5);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-10, -20, 22, 40, 6); }, '#4a4a52', 5);
  inked(ctx, () => { ctx.beginPath(); ctx.ellipse(40, 16, 30, 20, 0, 0, Math.PI * 2); }, SKIN, 5);
  ctx.restore();
}

/**
 * The guard's near arm, reaching from the shoulder `sh` for HALF's collar, the hand open at
 * `reach` (pointing along `a`), fingers hooked, half a second before it closes.
 */
function reachingArm(ctx, sh, el, reach, a, s) {
  const wrist = [reach.x + Math.cos(a + Math.PI) * 44 * s, reach.y + Math.sin(a + Math.PI) * 44 * s];
  limb(ctx, sh, el, wrist, 46 * s, 32 * s, COAT, [-0.8, -0.6]);
  ctx.save();
  ctx.translate(reach.x, reach.y);
  ctx.rotate(a + Math.PI);
  ctx.scale(s, s);
  inked(ctx, () => smooth(ctx, [[10, -30], [52, -26], [58, 20], [20, 36], [-6, 14]]), SKIN, 5);
  [[-24, -0.25], [-8, -0.05], [8, 0.12], [22, 0.3]].forEach(([oy, a]) => {
    ctx.save();
    ctx.translate(8, oy);
    ctx.rotate(Math.PI + a);
    inked(ctx, () => { ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(34, -7); ctx.quadraticCurveTo(50, -2, 44, 12); ctx.lineTo(0, 8); ctx.closePath(); }, SKIN, 4);
    ctx.restore();
  });
  inked(ctx, () => smooth(ctx, [[14, -34], [-10, -52], [-22, -46], [2, -22]]), SKIN, 4);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(48, -30, 30, 62, 8); }, '#2c4270', 5);
  ctx.restore();
}

/** The torch beam landing on HALF: a hot wedge from the torch through HALF's head. */
function beamPath(ctx, torch, target, half, len) {
  const a = Math.atan2(target.y - torch.y, target.x - torch.x);
  ctx.beginPath();
  ctx.moveTo(torch.x, torch.y);
  ctx.lineTo(torch.x + Math.cos(a - half) * len, torch.y + Math.sin(a - half) * len);
  ctx.arc(torch.x, torch.y, len, a - half, a + half);
  ctx.closePath();
}

let halfLayer = null;

/** The whole cover picture (no lettering) for a composition. */
export function paintScene(ctx, w, h, comp) {
  // The night inside the bank: deep blue, a lamp's amber glow behind the guard, halftone.
  ctx.fillStyle = '#121a2e';
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(comp.guard.x, comp.guard.y, 20, comp.guard.x, comp.guard.y, 560);
  glow.addColorStop(0, '#ffcf6a');
  glow.addColorStop(0.35, '#f39a22');
  glow.addColorStop(1, 'rgba(18,26,46,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  dots(ctx, 0, 0, w, h, 14, (x, y) => { const k = Math.hypot(x - comp.guard.x, y - comp.guard.y) / 560; return k < 0.3 ? 0 : Math.min(2.6, (k - 0.3) * 4); }, 'rgba(8,10,22,0.35)');
  const target = { x: comp.half.x + 20, y: comp.half.y };
  // The beam ends just past HALF, so nothing is lit behind the lettering.
  const len = Math.hypot(target.x - comp.torch.x, target.y - comp.torch.y) + 150 * comp.half.s;
  ctx.save();
  beamPath(ctx, comp.torch, target, 0.17, len);
  const bg = ctx.createRadialGradient(comp.torch.x, comp.torch.y, 10, comp.torch.x, comp.torch.y, len);
  bg.addColorStop(0, 'rgba(255,255,245,0.95)');
  bg.addColorStop(0.5, 'rgba(255,236,180,0.6)');
  bg.addColorStop(1, 'rgba(255,200,110,0.05)');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.restore();
  // The guard right behind.
  guardFurious(ctx, comp.guard.x, comp.guard.y, comp.guard.s, comp.arm.reach, comp.torch);
  // HALF on a layer of its own, then the beam laid over it with a hard edge between lit and unlit.
  if (!halfLayer) halfLayer = document.createElement('canvas');
  halfLayer.width = w;
  halfLayer.height = h;
  const hc = halfLayer.getContext('2d');
  halfLunge(hc, comp.half.x, comp.half.y, comp.half.s, [1, -0.15], comp.bags);
  hc.globalCompositeOperation = 'source-atop';
  beamPath(hc, comp.torch, target, 0.17, len);
  hc.fillStyle = 'rgba(255,200,96,0.4)';
  hc.fill();
  hc.strokeStyle = 'rgba(255,246,214,0.95)';
  hc.lineWidth = 4;
  hc.stroke();
  hc.globalCompositeOperation = 'source-over';
  ctx.drawImage(halfLayer, 0, 0);
  // The face over the tint, so the black half stays black and the white half blazes.
  halfFace(ctx, comp.half.x, comp.half.y, comp.half.s, 1);
  // The guard's hand in front of everything, at the collar.
  reachingArm(ctx, comp.arm.sh, comp.arm.el, comp.arm.reach, comp.arm.a, comp.guard.s);
  flare(ctx, comp.torch.x, comp.torch.y, 40);
  // Cash tearing loose off the top bag, trailing behind the lunge.
  const tb = comp.bags[comp.bags.length - 1];
  const top = { x: comp.half.x + tb[0] * comp.half.s, y: comp.half.y + (tb[1] - tb[3]) * comp.half.s };
  for (const [dx, dy, size, rot] of [[-10, -30, 46, 0.5], [60, -110, 40, -0.6], [130, -40, 44, 1.1], [-60, -150, 36, -1.2], [20, -220, 34, 0.3], [150, -170, 38, -0.9], [-110, -70, 40, 0.9]]) note(ctx, top.x + dx, top.y + dy, size, rot);
}

const stills = new Map();

/** The title screen: the scene (cached), the lettering, and a flickering torch. */
export function drawLungeTitle(ctx, w, h, t, comp = COMPS.B) {
  const key = JSON.stringify(comp);
  if (!stills.has(key)) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const cc = c.getContext('2d');
    paintScene(cc, w, h, comp);
    letters(cc, 'LAST', 40, 160, 150, '#fff3dc');
    letters(cc, 'QUARTER', 40, 292, 126, AMBER);
    caption(cc, 'EVERY BAG PAYS MORE', 40, 612, 26);
    caption(cc, 'AND SLOWS YOU DOWN.', 40, 648, 26);
    caption(cc, 'A 60-SECOND HEIST', 40, 694, 26, AMBER);
    stills.set(key, c);
  }
  ctx.drawImage(stills.get(key), 0, 0);
  flare(ctx, comp.torch.x, comp.torch.y, 26 + Math.sin(t * 17) * 4 + Math.sin(t * 5.3) * 3);
}

/** A fist closed on cloth: knuckles, a thumb over them, the cuff behind. Pointing along `a`. */
function fist(ctx, x, y, s, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(s, s);
  inked(ctx, () => { ctx.beginPath(); ctx.roundRect(-70, -26, 34, 52, 8); }, '#2c4270', 5);
  inked(ctx, () => smooth(ctx, [[-40, -30], [10, -36], [34, -18], [36, 18], [10, 34], [-40, 28]]), SKIN, 5);
  ctx.strokeStyle = SKIN_SHADE;
  ctx.lineWidth = 3;
  for (const k of [-16, 0, 16]) {
    ctx.beginPath();
    ctx.moveTo(12, k - 6);
    ctx.quadraticCurveTo(30, k, 12, k + 6);
    ctx.stroke();
  }
  inked(ctx, () => smooth(ctx, [[-20, 8], [16, 14], [22, 26], [-14, 28]]), SKIN, 4);
  ctx.restore();
}

/**
 * The game-over photo, inside the box `p`. Caught: HALF seized by the collar mid-lunge, the plate
 * knocked askew and cracked, shocked eyes behind it; the guard's whole face right behind, shouting,
 * the torch full on both of them; a bag burst open in front, notes flying. Time up: HALF alone in
 * the empty bay, mask on, eyes wide and cut hard left at where the van was, red tail-light glow
 * fading, the bags dumped. `pop` (0-1) brightens the light when the camera flash fires.
 */
export function drawCaughtPanel(ctx, p, caught, pop) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(p.x, p.y, p.w, p.h);
  ctx.clip();
  ctx.fillStyle = caught ? '#121a2e' : '#0f1424';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  const half = { x: p.x + 230, y: p.y + 330, s: 0.82 };
  if (caught) {
    const torch = { x: p.x + p.w - 30, y: p.y + 470 };
    const guard = { x: p.x + 430, y: p.y + 190, s: 0.72 };
    const glow = ctx.createRadialGradient(guard.x, guard.y, 20, guard.x, guard.y, 460 + 60 * pop);
    glow.addColorStop(0, '#ffd27a');
    glow.addColorStop(0.4, '#f39a22');
    glow.addColorStop(1, 'rgba(18,26,46,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    guardFurious(ctx, guard.x, guard.y, guard.s, { x: half.x + 90, y: half.y + 60 }, torch);
    if (!halfLayer) halfLayer = document.createElement('canvas');
    halfLayer.width = ctx.canvas.width;
    halfLayer.height = ctx.canvas.height;
    const hc = halfLayer.getContext('2d');
    halfLunge(hc, half.x, half.y, half.s, [1, -0.2], []);
    // The torch full on HALF: a hard-edged wash over the near side.
    hc.globalCompositeOperation = 'source-atop';
    beamPath(hc, torch, half, 0.3, 700);
    hc.fillStyle = `rgba(255,206,110,${0.38 + 0.15 * pop})`;
    hc.fill();
    hc.globalCompositeOperation = 'source-over';
    ctx.drawImage(halfLayer, 0, 0);
    halfFace(ctx, half.x, half.y, half.s, 0.15, 1, 0.3);
    // The guard's hand closed on the back of the hood.
    limb(ctx, [guard.x - 20, guard.y + 260], [guard.x - 40, guard.y + 190], [half.x + 136, half.y + 20], 30, 24, COAT, [-0.8, -0.6]);
    fist(ctx, half.x + 104, half.y + 14, 0.8, Math.PI + 0.2);
    flare(ctx, torch.x, torch.y, 30 + 16 * pop);
    // One bag burst in front, the notes flying out of it.
    canvasBag(ctx, p.x + 150, p.y + 560, 120, 70, -0.12, [0.6, -0.8], 7);
    for (const [dx, dy, size, rot] of [[60, 470, 40, 0.6], [250, 500, 36, -0.8], [20, 400, 34, 1.2], [300, 430, 38, 0.2], [180, 420, 32, -1.3]]) note(ctx, p.x + dx, p.y + dy, size, rot);
  } else {
    // The bay, empty: the van's tail-lights going away at the left edge.
    for (const ty of [300, 360]) {
      const tl = ctx.createRadialGradient(p.x, p.y + ty, 4, p.x, p.y + ty, 240);
      tl.addColorStop(0, 'rgba(255,70,40,0.9)');
      tl.addColorStop(0.3, 'rgba(200,30,20,0.35)');
      tl.addColorStop(1, 'rgba(60,10,10,0)');
      ctx.fillStyle = tl;
      ctx.fillRect(p.x, p.y, p.w, p.h);
    }
    const lamp = ctx.createRadialGradient(half.x + 80, p.y, 20, half.x + 80, p.y + 200, 520 + 60 * pop);
    lamp.addColorStop(0, 'rgba(255,226,150,0.85)');
    lamp.addColorStop(0.5, 'rgba(243,154,34,0.35)');
    lamp.addColorStop(1, 'rgba(15,20,36,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    halfLunge(ctx, half.x + 40, half.y, half.s, [0, -1], []);
    halfFace(ctx, half.x + 40, half.y, half.s, -1);
    canvasBag(ctx, p.x + 420, p.y + 560, 120, 72, 0.1, [0, -1]);
    canvasBag(ctx, p.x + 170, p.y + 590, 110, 66, -0.2, [0, -1], 3);
  }
  ctx.restore();
}
