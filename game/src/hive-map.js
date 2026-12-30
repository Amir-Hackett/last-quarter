// The job site: the queen's honey cellar, one screen of wax comb seen from above. The canvas is
// 1280 x 720; the HUD band holds the top 96 px and the comb is everything under it. Wax pillars
// (capped brood cells) are circles: they block movement and they block a warden's sight.

export const VIEW = { width: 1280, height: 720 };
export const FIELD = { left: 0, top: 96, right: 1280, bottom: 720 };

/** The crack in the hive wall where the crew waits: carry the haul in here and it is banked. */
export const EXIT = { x: 58, y: 408, r: 74 };

/** The Royal Jelly cell: chew through its wax cap (seconds on the spot) for the big score. */
export const JELLY_CELL = { x: 1128, y: 412, r: 40, chewSeconds: 3.2, refillSeconds: 14 };

/** Pip starts just inside the crack. */
export const PLAYER_START = { x: 150, y: 408 };

/** Capped wax cells: solid, and opaque to a warden's beam. */
export const WAX_PILLARS = [
  { x: 330, y: 236, r: 60 },
  { x: 330, y: 590, r: 60 },
  { x: 560, y: 410, r: 66 },
  { x: 800, y: 228, r: 56 },
  { x: 800, y: 600, r: 56 },
  { x: 1000, y: 300, r: 44 },
  { x: 1000, y: 528, r: 44 },
  { x: 1215, y: 200, r: 52 },
  { x: 1215, y: 624, r: 52 },
];

/** Where honey drops and comb chunks can appear (the seeded run picks among them). */
export const LOOT_SPOTS = [
  { x: 230, y: 160 }, { x: 460, y: 160 }, { x: 650, y: 150 }, { x: 930, y: 150 }, { x: 1100, y: 170 },
  { x: 450, y: 300 }, { x: 690, y: 320 }, { x: 900, y: 400 }, { x: 440, y: 510 }, { x: 690, y: 500 },
  { x: 230, y: 660 }, { x: 470, y: 670 }, { x: 650, y: 680 }, { x: 930, y: 680 }, { x: 1110, y: 660 },
  { x: 215, y: 300 }, { x: 215, y: 520 }, { x: 1080, y: 410 }, { x: 900, y: 290 }, { x: 900, y: 520 },
];

/**
 * The wardens. A patrol flies its loop of waypoints and sweeps its beam side to side around its
 * heading; a sentry hovers and turns its beam all the way round. `amp` is the sweep half-width
 * (radians), `rate` the sweep speed, `joins` the patrol speed at which it arrives (BUZZ).
 */
export const WARDENS = [
  {
    name: 'BIG BOMBUS', kind: 'patrol', speed: 62, amp: 0.75, rate: 1.0, joins: 0,
    route: [{ x: 170, y: 150 }, { x: 680, y: 150 }, { x: 680, y: 330 }, { x: 450, y: 330 }, { x: 170, y: 330 }],
  },
  {
    name: 'SGT. FUZZ', kind: 'patrol', speed: 70, amp: 0.32, rate: 2.6, joins: 0,
    route: [{ x: 1128, y: 262 }, { x: 1250, y: 412 }, { x: 1128, y: 562 }, { x: 990, y: 412 }],
  },
  {
    name: 'OLD HUM', kind: 'sentry', speed: 0, amp: 0, rate: 0.62, joins: 0,
    route: [{ x: 700, y: 412 }],
  },
  {
    name: 'NELL', kind: 'patrol', speed: 74, amp: 0.55, rate: 1.5, joins: 1.25,
    route: [{ x: 160, y: 668 }, { x: 960, y: 668 }, { x: 960, y: 640 }, { x: 160, y: 640 }],
  },
];
