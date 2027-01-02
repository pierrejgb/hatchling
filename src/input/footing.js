// Where the owl's feet go on a hand: on the skin of an open palm, on top of a fist around a controller, and on the
// upper edge of a hand that is held in another way.

import * as THREE from 'three';
import { FIST, ON_FIST, PALM } from '../settings.js';
import { clamp, smooth, vec } from '../helpers.js';
import { root } from '../scene.js';
import { owl } from '../owl/state.js';
import { tried } from '../headset/try-height.js';

// The highest point of something with three sizes, seen from its middle. ways: its three axes, halves: how far it
// reaches along each. When it is tilted this point moves along smoothly, it never jumps from one end to the other.
function highest(ways, halves) {
  const p = vec();
  ways.forEach((way, i) => p.addScaledVector(way, halves[i] ** 2 * way.y));
  return p.divideScalar(Math.sqrt(Math.max(1e-8, p.y)));
}

const inRoot = way => way.applyAxisAngle(vec(0, 1, 0), -root.rotation.y);

// The browser says where the middle of the fist is, and which way a stick in it would point
const turn = new THREE.Quaternion();
export function findFistTop(H, grip) {
  grip.getWorldQuaternion(turn);
  const ways = [vec(1, 0, 0), vec(0, 1, 0), vec(0, 0, 1)].map(way => inRoot(way.applyQuaternion(turn)));
  H.top
    .copy(H.pos)
    .add(highest(ways, [FIST.side, FIST.front, FIST.long]))
    .addScaledVector(ways[2], -FIST.thumb);
}

// middle: of the palm, skin: which way the palm faces, along: from the wrist to the fingers, all in the room.
// joints: the ones around the palm. Headsets say how thick the hand is there
export function findPalmTop(H, { middle, skin, along, joints }, dt) {
  const sizes = joints.map(j => j.jointRadius).filter(r => r > 0);
  const thick = clamp(sizes.length ? sizes.reduce((a, b) => a + b) / sizes.length : 0.013, 0.008, 0.022);
  const at = root.worldToLocal(middle.clone());
  const out = inRoot(skin.clone());
  const long = inRoot(along.clone());
  const edge = highest([out, long, out.clone().cross(long)], [thick, 0.045, 0.038]).add(at);
  const top = at.addScaledVector(out, thick + PALM).lerp(edge, 1 - smooth(out.y, 0.2, 0.6));
  steady(H, top, dt);
  H.rise.copy(H.top).sub(H.pos);
}

// Bare hands are seen with a slight tremble. That is taken out while the hand is held still. In a hand that moves the
// owl must not lag behind, so there it isn't.
function steady(H, top, dt) {
  const speed = dt > 0 ? top.distanceTo(H.rough) / dt : 0;
  H.rough.copy(top);
  H.rush += (Math.min(speed, 2) - H.rush) * (1 - Math.exp(-8 * dt));
  const lag = H.reseen ? 0 : 0.05 * (1 - smooth(H.rush, 0.04, 0.2));
  H.top.lerp(top, lag > 0.002 ? 1 - Math.exp(-dt / lag) : 1);
}

// A part of the palm can't be seen for a moment: it is still where it was, next to the fingertips
export const keepPalmTop = H => {
  H.top.copy(H.pos).add(H.rise);
};

// The owl's feet are in front of its middle. So it stands a little back from there: its feet are in the hollow of a palm,
// and on a fist its weight is above the hand, with its toes over the edge
export function perchOn(h) {
  if (h.flat) return h.pos.clone().add(vec(0, 0.022, 0));
  const back = 0.0125 * owl.size - tried.out;
  const up = tried.up + (h.src?.hand ? 0.001 : ON_FIST);
  return h.top.clone().add(vec(-Math.sin(owl.yaw) * back, up, -Math.cos(owl.yaw) * back));
}
