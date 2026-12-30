// Warden beams: one geometry for drawing and for catching. A beam is a wedge from the warden's
// eyes, `range` long and 2 x `halfAngle` wide, cut short by any wax pillar in the way. The renderer
// fills exactly conePolygon(); the run asks coneSees(), which uses the same range, angle and walls.

export const CONE = { range: 236, halfAngle: 0.43, stirRange: 1.18 };

/** The beam's length for this warden at this patrol speed (it lengthens from STIR on). */
export function coneRange(patrol) {
  return patrol >= 1.55 ? CONE.range * CONE.stirRange : CONE.range;
}

function wrapAngle(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

/** Distance along the ray (ox,oy)+t(dx,dy) to the first pillar it enters, or Infinity. (dx,dy) is a unit vector. */
export function rayToWall(ox, oy, dx, dy, walls) {
  let best = Infinity;
  for (const w of walls) {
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

/** True when a pillar stands between (ax,ay) and (bx,by). */
export function wallBlocks(ax, ay, bx, by, walls) {
  const dx = bx - ax;
  const dy = by - ay;
  const d = Math.hypot(dx, dy);
  if (d === 0) return false;
  return rayToWall(ax, ay, dx / d, dy / d, walls) < d;
}

/**
 * Does this warden's beam catch a body of radius `pr` at (px,py)? True when the circle reaches into
 * the wedge (within range, within the angle) and no pillar hides its centre from the warden's eyes.
 */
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

/** The beam as the polygon the renderer fills: the warden's eyes, then `rays` + 1 points along its far edge. */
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
