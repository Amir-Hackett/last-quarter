// Torch and camera cones: one geometry for drawing (conePolygon) and catching (coneSees).

export const CONE = { range: 170, torchRange: 210, cameraRange: 210, halfAngle: 0.42, torchReach: 46 };

/** Where every cone starts: the torch held `torchReach` out along the look, or the camera lens. */
export function torchOf(guard) {
  const reach = guard.kind === 'camera' ? 0 : CONE.torchReach;
  return { x: guard.x + Math.cos(guard.look) * reach, y: guard.y + Math.sin(guard.look) * reach, look: guard.look };
}

/** The cone's length: cameras see far; guards' torches come on at SUSPICIOUS (patrol x1.25). */
export function coneRange(patrol, kind = 'patrol') {
  if (kind === 'camera') return CONE.cameraRange;
  return patrol >= 1.25 ? CONE.torchRange : CONE.range;
}

/** Ray distance into an axis-aligned rectangle (slab method), or Infinity. */
function rayToRect(ox, oy, dx, dy, r) {
  if (ox > r.x && ox < r.x + r.w && oy > r.y && oy < r.y + r.h) return 0;
  let tmin = -Infinity;
  let tmax = Infinity;
  for (const [o, d, lo, hi] of [[ox, dx, r.x, r.x + r.w], [oy, dy, r.y, r.y + r.h]]) {
    if (Math.abs(d) < 1e-9) {
      if (o < lo || o > hi) return Infinity;
    } else {
      let t1 = (lo - o) / d;
      let t2 = (hi - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
    }
  }
  if (tmax < Math.max(0, tmin)) return Infinity;
  return Math.max(0, tmin);
}

function wrapAngle(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

/** Distance along the ray (ox,oy)+t(dx,dy) to the first wall it enters, or Infinity. (dx,dy) is a unit vector. */
export function rayToWall(ox, oy, dx, dy, walls) {
  let best = Infinity;
  for (const w of walls) {
    if (w.w !== undefined) {
      const t = rayToRect(ox, oy, dx, dy, w);
      if (t < best) best = t;
      continue;
    }
    const fx = ox - w.x;
    const fy = oy - w.y;
    const b = fx * dx + fy * dy;
    const c = fx * fx + fy * fy - w.r * w.r;
    if (c < 0) return 0;
    const disc = b * b - c;
    if (disc < 0) continue;
    const t = -b - Math.sqrt(disc);
    if (t >= 0 && t < best) best = t;
  }
  return best;
}

/** True when a wall stands between (ax,ay) and (bx,by). */
export function wallBlocks(ax, ay, bx, by, walls) {
  const dx = bx - ax;
  const dy = by - ay;
  const d = Math.hypot(dx, dy);
  if (d === 0) return false;
  return rayToWall(ax, ay, dx / d, dy / d, walls) < d;
}

/** Does this cone catch a body of radius `pr` at (px,py), no wall hiding its centre? */
export function coneSees(guard, range, px, py, pr, walls) {
  const dx = px - guard.x;
  const dy = py - guard.y;
  const d = Math.hypot(dx, dy);
  if (d > range + pr) return false;
  if (d <= pr) return true;
  const off = Math.abs(wrapAngle(Math.atan2(dy, dx) - guard.look));
  const slack = Math.asin(Math.min(1, pr / d));
  if (off > CONE.halfAngle + slack) return false;
  if (d > range && off > CONE.halfAngle) return false;
  return !wallBlocks(guard.x, guard.y, px, py, walls);
}

/** The cone as the polygon the renderer fills: the torch, then `rays` + 1 points along its far edge. */
export function conePolygon(guard, range, walls, rays = 36) {
  const points = [guard.x, guard.y];
  for (let i = 0; i <= rays; i += 1) {
    const a = guard.look - CONE.halfAngle + (2 * CONE.halfAngle * i) / rays;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const t = Math.min(range, rayToWall(guard.x, guard.y, dx, dy, walls));
    points.push(guard.x + dx * t, guard.y + dy * t);
  }
  return points;
}
