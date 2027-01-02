// With ?height in the page's address, a thumbstick moves the owl on the hand: up and down, and toward the player and back. The
// display in front of the nest says how far, so that the numbers in settings.js can be set to what looks right.

export const tried = { up: 0, out: 0 }; // meters

const TRYING = /[?&]height\b/.test(location.search);
const SPEED = 0.012; // meters a second

export function tryHeight(gamepad, dt) {
  if (!TRYING) return;
  const [across = 0, down = 0] = gamepad?.axes.slice(2) ?? [];

  // one way at a time, and not by just touching it
  if (Math.max(Math.abs(across), Math.abs(down)) < 0.4) return;
  if (Math.abs(down) > Math.abs(across)) tried.up -= Math.sign(down) * SPEED * dt;
  else tried.out += Math.sign(across) * SPEED * dt;
}

const inMillimeters = m => `${Math.abs(m * 1000).toFixed(0)} mm`;

export function heightInWords() {
  if (!TRYING) return null;
  const { up, out } = tried;
  return `Owl on the hand: ${inMillimeters(up)} ${up < 0 ? 'lower' : 'higher'}, ${inMillimeters(out)} ${out < 0 ? 'away from you' : 'toward you'}`;
}
