// The job site: the night floor of the Harrow Street Depository, seen from above, one screen.
// Left: the loading bay with the crew's van (the only place the haul counts). Middle: the
// banking hall, its teller counter and columns. Right: the vault door with the crew's drill on it.
// Walls are rectangles {x, y, w, h} or circles {x, y, r}: they stop people and they stop beams.

export const VIEW = { width: 1280, height: 720 };
export const FIELD = { left: 0, top: 104, right: 1280, bottom: 720 };
/**
 * The camera: the whole floor, standing still, all minute. The floor (1280 x 616) was laid out
 * for one screen, so at zoom 1 every guard, beam, bag and the van are always in view and nothing
 * off the screen can catch HALF. getawayZoom equals zoom: no pull in the last quarter to throw
 * off the player's aim. (The follow-and-pull machinery stays for any zoom above 1.)
 */
export const CAMERA = { zoom: 1, getawayZoom: 1, pullFrom: 16, pullSeconds: 2, leanX: 430, lean: 0.65 };

/** Where the camera looks and how close, for a run at its current moment (shared by the renderer and the screenshot picker). */
export function cameraFor(player, left) {
  const pull = Math.min(1, Math.max(0, (CAMERA.pullFrom - left) / CAMERA.pullSeconds));
  const zoom = CAMERA.zoom - (CAMERA.zoom - CAMERA.getawayZoom) * pull;
  const fh = VIEW.height - FIELD.top;
  const vw = VIEW.width / zoom;
  const vh = fh / zoom;
  const aimX = player.x * (1 - CAMERA.lean * pull) + CAMERA.leanX * CAMERA.lean * pull;
  // The view stays on the floor: no band of ink past the building at any zoom.
  const clamp = (v, lo, hi) => (lo >= hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
  const cx = clamp(aimX, vw / 2, VIEW.width - vw / 2);
  const cy = clamp(player.y, FIELD.top + vh / 2, VIEW.height - vh / 2);
  return { pull, zoom, cx, cy, vw, vh, fh };
}

/** The van's open back doors: carry bags in here and they are banked. */
export const VAN = { x: 236, y: 412, r: 78 };

/** The loading-bay shutter: open across this gap until the last ten seconds, then it closes. */
export const SHUTTER = { x: 292, w: 26, top: 300, bottom: 524, closeFrom: 50, closedAt: 60 };

/** The vault door the drill is on, and where the drill sits (stand here to kick it when it jams). */
export const VAULT_DOOR = { x: 1090, y: 412, r: 74 };
export const DRILL = { x: 1006, y: 412, kickRadius: 64, kickSeconds: 0.7, runSeconds: 19 };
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
    // The response sergeant holds the vault room: up and down behind the vault wall, so a late
    // grab from the vault is the riskiest thing on the floor.
    route: [{ x: 1206, y: 170 }, { x: 1206, y: 660 }],
  },
];
