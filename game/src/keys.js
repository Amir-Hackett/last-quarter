// Arrow keys and WASD to sneak, Space or Shift to dash, Space or Enter to start and restart, M to mute.
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const START = new Set(['Space', 'Enter', 'KeyR']);
const DASH = new Set(['Space', 'ShiftLeft', 'ShiftRight']);

export function createKeys(target = window) {
  const held = new Set();
  const pressed = [];
  target.addEventListener('keydown', (e) => {
    if (LEFT.has(e.code) || RIGHT.has(e.code) || UP.has(e.code) || DOWN.has(e.code) || START.has(e.code)) e.preventDefault();
    if (!e.repeat) pressed.push(e.code);
    held.add(e.code);
  });
  target.addEventListener('keyup', (e) => held.delete(e.code));
  target.addEventListener('blur', () => held.clear());
  const any = (set) => [...set].some((c) => held.has(c));
  return {
    /** The push this frame as (dx, dy), each -1, 0 or 1. */
    direction() {
      return [(any(RIGHT) ? 1 : 0) - (any(LEFT) ? 1 : 0), (any(DOWN) ? 1 : 0) - (any(UP) ? 1 : 0)];
    },
    /** The keys pressed since the last call: start/restart and mute. */
    take() {
      const codes = pressed.splice(0);
      return { start: codes.some((c) => START.has(c)), dash: codes.some((c) => DASH.has(c)), mute: codes.includes('KeyM'), any: codes.length > 0 };
    },
  };
}
