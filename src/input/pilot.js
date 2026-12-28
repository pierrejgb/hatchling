// Buttons under the picture play the game through the mouse.

import { hands, headPos, MOUSE } from './hands.js';

// The buttons under the picture play the game through the mouse: a job moves it to a place, holds it down and lets go.
// So the rules are the same for everyone.
export const pilot = {
  // The job that has the mouse: { at: () => where, hold: seconds or () => done?, aim: seconds before pressing, ready:
  // () => may it start?, begin: called when it presses, most: seconds at the most }
  now: null,
  queue: [], // jobs that are waiting
  t: 0, // seconds this job has taken
};

export function pilotOff() {
  if (pilot.now) {
    hands[MOUSE].pinch = hands[MOUSE].active = false;
  }
  pilot.now = null;
  pilot.queue.length = 0;
}

// returns true while a job has the mouse
export function flyPilot(M, dt) {
  if (!pilot.now) {
    const j = pilot.queue[0];
    if (!j) return false;
    if (j.ready && !j.ready()) {
      j.waited = (j.waited ?? 0) + dt;

      // too late for this one
      if (j.waited > 4) pilot.queue.shift();
      return false;
    }
    pilot.now = pilot.queue.shift();
    pilot.t = 0;
    M.pinch = false;
    M.active = true;
  }
  const j = pilot.now;
  const aim = j.aim ?? 0.1;
  const held = pilot.t - aim;
  pilot.t += dt;
  M.origin.copy(headPos);
  M.dir
    .copy(j.at(Math.max(0, held)))
    .sub(headPos)
    .normalize();
  M.active = true;
  if (held >= 0 && !j.pressed) {
    j.pressed = true;
    M.pinch = M.down = true;
    j.begin?.(M);
  } else if (
    j.pressed &&
    M.pinch &&
    (typeof j.hold === 'function' ? j.hold(held) || held > (j.most ?? Infinity) : held > (j.hold ?? 0.12))
  ) {
    M.pinch = false;
    j.let = pilot.t;
  } else if (j.let && pilot.t > j.let + 0.1) {
    M.active = false;
    pilot.now = null;
    return false;
  }
  return true;
}
