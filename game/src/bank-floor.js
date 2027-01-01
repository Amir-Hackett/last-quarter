// The bank floor from above, six rooms, each with two or more doors. Walls are rectangles
// {x, y, w, h} that stop people and beams.

export const VIEW = { width: 1280, height: 720 };
export const FIELD = { left: 0, top: 104, right: 1280, bottom: 720 };
/** The HUD panel across the top of the screen. Nothing of the floor is ever drawn under it. */
export const PANEL = { height: 84 };
/** The whole plan, still all minute, drawn at 0.95 from (x, y) on the screen. */
export const FLOOR_VIEW = { scale: 0.95, x: 32, y: 136 };
/** A floor-plan point on the screen. */
export function toScreen(x, y) {
  return [FLOOR_VIEW.x + x * FLOOR_VIEW.scale, FLOOR_VIEW.y + (y - FIELD.top) * FLOOR_VIEW.scale];
}
/** Where HALF's body may stand: low enough that the tallest pile clears the panel, high enough that the feet stay on the screen. */
export const WALKABLE = { top: 150, bottom: 684 };

/** The van's open back doors: carry bags in here and they are banked. */
export const VAN = { x: 236, y: 412, r: 70 };

/**
 * The rooms, edge to edge (split at the middle of each wall). `pays` is how far it is from the
 * van in doors, for the loot placed there.
 */
export const ROOMS = [
  { name: 'LOADING BAY', x: 0, y: 104, w: 311, h: 616 },
  { name: 'TELLERS', x: 311, y: 104, w: 380, h: 299 },
  { name: 'LOBBY', x: 311, y: 403, w: 380, h: 317 },
  { name: 'OFFICE', x: 691, y: 104, w: 320, h: 299 },
  { name: 'DEPOSIT BOXES', x: 691, y: 403, w: 320, h: 317 },
  { name: 'VAULT', x: 1011, y: 104, w: 269, h: 616 },
];
/**
 * The doors: the middle of each gap, the two rooms it joins (by index), which way it faces
 * ('x': the wall runs up and down), and `grille` for the two vault doors, shut until it opens.
 */
export const DOORS = [
  { x: 311, y: 230, a: 0, b: 1, axis: 'x' },
  { x: 311, y: 600, a: 0, b: 2, axis: 'x' },
  { x: 480, y: 403, a: 1, b: 2, axis: 'y' },
  { x: 691, y: 260, a: 1, b: 3, axis: 'x' },
  { x: 691, y: 580, a: 2, b: 4, axis: 'x' },
  { x: 860, y: 403, a: 3, b: 4, axis: 'y' },
  { x: 1011, y: 250, a: 3, b: 5, axis: 'x', grille: true },
  { x: 1011, y: 590, a: 4, b: 5, axis: 'x', grille: true },
];
export const DOOR_WIDTH = 120;
const T = 22;
/** The walls between the rooms, each with its doors left open. */
export const WALLS = [
  { x: 300, y: 104, w: T, h: 66 }, { x: 300, y: 290, w: T, h: 250 }, { x: 300, y: 660, w: T, h: 60 },
  { x: 322, y: 392, w: 98, h: T }, { x: 540, y: 392, w: 260, h: T }, { x: 920, y: 392, w: 80, h: T },
  { x: 680, y: 104, w: T, h: 96 }, { x: 680, y: 320, w: T, h: 72 },
  { x: 680, y: 414, w: T, h: 106 }, { x: 680, y: 640, w: T, h: 80 },
  { x: 1000, y: 104, w: T, h: 86 }, { x: 1000, y: 310, w: T, h: 220 }, { x: 1000, y: 650, w: T, h: 70 },
];
/** The vault's two grilles: walls until the drill breaks through. */
export const GRILLES = DOORS.filter((d) => d.grille).map((d) => ({ x: d.x - T / 2, y: d.y - DOOR_WIDTH / 2, w: T, h: DOOR_WIDTH, grille: true }));

/** The drill on the office's vault grille: bores `runSeconds`, jams, restarts at a touch. */
export const DRILL = { x: 972, y: 250, kickRadius: 50, kickSeconds: 0.4, runSeconds: 25, selfRestart: 8, lateRestart: 4, secondJamChance: 0.3 };
export const PLAYER_START = { x: 236, y: 560 };

/** The room a point is in (index into ROOMS). */
export function roomAt(x, y) {
  const i = ROOMS.findIndex((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  return i < 0 ? (x < 640 ? 0 : 5) : i;
}

/** The next point on the way to `goal` through the doors (each leg straight; `open`: grilles). */
export function nextWaypoint(p, goal, open) {
  const a = roomAt(p.x, p.y);
  const b = roomAt(goal.x, goal.y);
  if (a === b) return goal;
  const doors = DOORS.filter((d) => open || !d.grille);
  const from = new Map([[a, null]]);
  const queue = [a];
  while (queue.length && !from.has(b)) {
    const r = queue.shift();
    for (const d of doors) {
      const o = d.a === r ? d.b : d.b === r ? d.a : -1;
      if (o >= 0 && !from.has(o)) {
        from.set(o, { r, d });
        queue.push(o);
      }
    }
  }
  if (!from.has(b)) return goal;
  let step = from.get(b);
  let at = b;
  while (step.r !== a) {
    at = step.r;
    step = from.get(at);
  }
  const d = step.d;
  // The side of the door in room `r` is 22 px into it.
  const side = (r) => {
    const s = (d.axis === 'x' ? ROOMS[r].x + ROOMS[r].w / 2 > d.x : ROOMS[r].y + ROOMS[r].h / 2 > d.y) ? 1 : -1;
    return d.axis === 'x' ? { x: d.x + s * 24, y: d.y } : { x: d.x, y: d.y + s * 24 };
  };
  const near = side(a);
  // Past the near side and in the opening, keep on through (a fast step must not turn back).
  const k = d.axis === 'x' ? 'x' : 'y';
  const o = d.axis === 'x' ? 'y' : 'x';
  const through = (p[k] - near[k]) * (d[k] - near[k]) > 0 && Math.abs(p[o] - d[o]) < DOOR_WIDTH / 2 - 20;
  return through || Math.hypot(near.x - p.x, near.y - p.y) <= 6 ? side(at) : near;
}

/** The loot's places, room by room; the far rooms pay most. */
export const LOOT_SPOTS = [
  { x: 390, y: 170, kind: 'cash' }, { x: 560, y: 170, kind: 'cash' }, { x: 620, y: 330, kind: 'cash' },
  { x: 400, y: 660, kind: 'cash' }, { x: 610, y: 470, kind: 'cash' }, { x: 560, y: 668, kind: 'duffel' },
  { x: 760, y: 470, kind: 'jewels' }, { x: 950, y: 664, kind: 'jewels' },
  { x: 850, y: 160, kind: 'painting' }, { x: 760, y: 340, kind: 'duffel' },
  { x: 1120, y: 190, kind: 'gold' }, { x: 1200, y: 420, kind: 'gold' }, { x: 1110, y: 650, kind: 'gold' },
];

/** Guards walk loops swinging torches; the camera pans. `joins`: the patrol speed they arrive at. */
export const GUARDS = [
  { name: 'WARD', kind: 'patrol', speed: 62, amp: 0.7, rate: 1.0, joins: 0, route: [{ x: 370, y: 165 }, { x: 640, y: 165 }, { x: 640, y: 340 }, { x: 370, y: 340 }] },
  { name: 'VOSS', kind: 'patrol', speed: 66, amp: 0.5, rate: 1.6, joins: 0, route: [{ x: 460, y: 480 }, { x: 460, y: 555 }, { x: 950, y: 555 }, { x: 950, y: 680 }, { x: 950, y: 555 }] },
  { name: 'CAM 2', kind: 'camera', speed: 0, amp: 0.8, rate: 0.8, joins: 0, base: 0.75, route: [{ x: 336, y: 120 }] },
  { name: 'PIKE', kind: 'patrol', speed: 74, amp: 0.55, rate: 1.4, joins: 1.25, route: [{ x: 740, y: 170 }, { x: 950, y: 170 }, { x: 860, y: 330 }, { x: 860, y: 670 }, { x: 740, y: 670 }, { x: 740, y: 480 }, { x: 860, y: 480 }] },
  { name: 'KOHL', kind: 'patrol', speed: 80, amp: 0.5, rate: 1.8, joins: 1.55, route: [{ x: 480, y: 240 }, { x: 480, y: 660 }, { x: 630, y: 660 }, { x: 630, y: 480 }, { x: 480, y: 480 }] },
  // The response sergeant comes in through the loading bay and waits about the van.
  { name: 'SGT. RAINES', kind: 'patrol', speed: 90, amp: 0.4, rate: 2.2, joins: 1.85, route: [{ x: 150, y: 190 }, { x: 250, y: 300 }, { x: 250, y: 530 }, { x: 150, y: 640 }] },
];
