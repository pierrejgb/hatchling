// The owl and the player: noticing, resting in the nest, being stroked.

import { vec, wrapAngle } from '../helpers.js';
import { headAt, owl } from './state.js';
import { burst, PINK } from '../world/sparks.js';
import { headPos } from '../input/hands.js';
import { sfx } from '../sound.js';

let cooed = 0;

// the owl likes being stroked
export function enjoyPetting(petter, middle, dt) {
  if (!petter) {
    cooed = Math.min(cooed, 0.15);
    return;
  }
  const to = petter.flat
    ? petter.origin.clone().addScaledVector(petter.dir, middle.clone().sub(petter.origin).dot(petter.dir))
    : petter.pos;

  // tip the head toward the hand
  owl.lean =
    to
      .clone()
      .sub(middle)
      .applyAxisAngle(vec(0, 1, 0), -owl.yaw).x >= 0
      ? -1
      : 1;
  cooed -= dt;
  if (cooed <= 0) {
    cooed = 1.7;
    sfx.coo();
    burst(headAt().add(vec(0, 0.07 * owl.size, 0)), 5, PINK, 0.14);
  }
}

// The way to the player, and how far the owl is turned away from that (in radians)
export const wayToPlayer = () => Math.atan2(headPos.x - owl.pos.x, headPos.z - owl.pos.z);

// sitting in the nest and staying there
export const inNest = () => owl.target.lengthSq() < 1e-6 && owl.pos.length() < 0.06;

// something got the owl's attention: it turns to the player once, then holds still again
export function noticePlayer() {
  if (!inNest() || Math.abs(wrapAngle(wayToPlayer() - owl.face)) < 0.3) return;
  owl.noticed = true;
  if (Math.abs(wrapAngle(wayToPlayer() - owl.face)) > 0.8) sfx.hoot(0.5);
}
