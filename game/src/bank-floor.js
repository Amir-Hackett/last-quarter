// The job site: the night floor of the Harrow Street Depository, seen from above, one screen.
// Left: the loading bay with the crew's van (the only place the haul counts). Middle: the
// banking hall, its teller counter and columns. Right: the vault door with the crew's drill on it.
// Walls are rectangles {x, y, w, h} or circles {x, y, r}: they stop people and they stop beams.

export const VIEW = { width: 1280, height: 720 };
export const FIELD = { left: 0, top: 104, right: 1280, bottom: 720 };
/** The HUD panel across the top of the screen. Nothing of the floor is ever drawn under it. */
export const PANEL = { height: 84 };
/**
 * The whole floor, standing still, all minute: the plan (1280 x 616 from FIELD.top) drawn at 0.95
 * from (x, y) on the screen. Above it, below the panel, the back wall leaves room for the
 * standing figures' heads and HALF's pile, so no person, beam or loot ever goes under the panel.
 */
export const FLOOR_VIEW = { scale: 0.95, x: 32, y: 136 };
/** A floor-plan point on the screen. */
export function toScreen(x, y) {
  return [FLOOR_VIEW.x + x * FLOOR_VIEW.scale, FLOOR_VIEW.y + (y - FIELD.top) * FLOOR_VIEW.scale];
}
/** Where HALF's body may stand: low enough that the tallest pile clears the panel, high enough that the feet stay on the screen. */
export const WALKABLE = { top: 175, bottom: 666 };

/** The van's open back doors: carry bags in here and they are banked. */
export const VAN = { x: 236, y: 412, r: 78 };

/** The loading-bay shutter: open across this gap until the last ten seconds, then it closes. */
export const SHUTTER = { x: 292, w: 26, top: 300, bottom: 524, closeFrom: 50, closedAt: 60 };

/** The vault door the drill is on, and where the drill sits (stand here to kick it when it jams). */
export const VAULT_DOOR = { x: 1090, y: 412, r: 74 };
/**
 * The drill bores for `runSeconds` of running time. It jams once about halfway (and late again
 * in `secondJamChance` of runs); touching it for `kickSeconds` restarts it, and left alone FULL
 * restarts it after `selfRestart` seconds.
 */
export const DRILL = { x: 1006, y: 412, kickRadius: 64, kickSeconds: 0.5, runSeconds: 25, selfRestart: 8, lateRestart: 4, secondJamChance: 0.3 };
export const VAULT_SPOTS = [{ x: 1200, y: 250 }, { x: 1214, y: 412 }, { x: 1200, y: 580 }];

export const PLAYER_START = { x: 380, y: 412 };

/** Fixed walls. The vault door is a wall too until the drill opens it (the run adds it). */
export const WALLS = [
  { x: 292, y: 104, w: 26, h: 196 },
  { x: 292, y: 524, w: 26, h: 196 },
  { x: 430, y: 214, w: 380, h: 40 },
  { x: 560, y: 470, w: 60, h: 60 },
  { x: 820, y: 470, w: 60, h: 60 },
  { x: 1080, y: 104, w: 30, h: 236 },
  { x: 1080, y: 484, w: 30, h: 236 },
];

/** Where cash bundles and duffels can turn up (the seeded run picks among them). */
export const LOOT_SPOTS = [
  { x: 470, y: 160 }, { x: 620, y: 160 }, { x: 770, y: 160 }, { x: 930, y: 170 },
  { x: 470, y: 330 }, { x: 700, y: 330 }, { x: 930, y: 320 },
  { x: 440, y: 600 }, { x: 700, y: 640 }, { x: 960, y: 620 }, { x: 700, y: 500 },
  { x: 380, y: 200 }, { x: 380, y: 640 },
];

/**
 * The guards and the camera. A guard walks a loop and swings a torch around their heading; the
 * camera stays on its bracket and pans. `joins` is the patrol speed at which they show up.
 */
export const GUARDS = [
  {
    name: 'WARD', kind: 'patrol', speed: 66, amp: 0.7, rate: 1.0, joins: 0,
    route: [{ x: 360, y: 160 }, { x: 1000, y: 160 }, { x: 1000, y: 300 }, { x: 860, y: 300 }, { x: 360, y: 300 }],
  },
  {
    name: 'VOSS', kind: 'patrol', speed: 70, amp: 0.45, rate: 1.7, joins: 0,
    // The upper line clears the columns by the larger drawn body (y 574, was 560).
    route: [{ x: 990, y: 650 }, { x: 380, y: 650 }, { x: 380, y: 574 }, { x: 990, y: 574 }],
  },
  {
    name: 'CAM 2', kind: 'camera', speed: 0, amp: 0.85, rate: 0.8, joins: 0, base: 0.55,
    route: [{ x: 336, y: 122 }],
  },
  {
    name: 'PIKE', kind: 'patrol', speed: 80, amp: 0.55, rate: 1.4, joins: 1.25,
    // Clear of the columns' tops by the larger drawn body (y 400/426, was 412/440).
    route: [{ x: 960, y: 400 }, { x: 420, y: 400 }, { x: 420, y: 426 }, { x: 960, y: 426 }],
  },
  {
    name: 'SGT. RAINES', kind: 'patrol', speed: 96, amp: 0.4, rate: 2.2, joins: 1.85,
    // The response sergeant comes in through the loading bay and walks past the van's doors:
    // from FULL RESPONSE on, hanging about by the van is no longer safe.
    route: [{ x: 160, y: 190 }, { x: 160, y: 200 }, { x: 246, y: 300 }, { x: 246, y: 530 }, { x: 160, y: 630 }],
  },
];
