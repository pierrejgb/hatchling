// An open palm is what calls the owl.

import { game } from '../state.js';
import { smooth, vec, wrapAngle } from '../helpers.js';
import { root } from '../scene.js';
import { owl } from '../owl/state.js';
import { gaze, headPos, yawOf } from './hands.js';
import { jointSeen } from './believable.js';
import { findPalmTop, keepPalmTop } from './footing.js';

const PALM_JOINTS = [
  'wrist',
  'index-finger-phalanx-proximal',
  'pinky-finger-phalanx-proximal',
  'middle-finger-phalanx-proximal',
  'middle-finger-tip',
  'ring-finger-tip',
];

// An open hand with the palm up is what calls the owl, so a bare hand that reaches, points or pinches never does. cup:
// true while the hand is held out like that.
export function readPalm(H, joints, apart, dt) {
  const at = PALM_JOINTS.map(n => (H.src.hand && jointSeen(joints[n]) ? joints[n].getWorldPosition(vec()) : null));
  H.seat.copy(H.pos);
  const was = H.palmed;
  H.palmed = at.every(Boolean);
  if (H.palmed && !was) H.reseen = true;
  H.unseen = H.palmed || !H.src.hand ? 0 : H.unseen + dt;
  if (!H.palmed) {
    if (H.unseen > 0.5) H.cup = H.lax = false;
    H.open = 0;
    if (H.src.hand) keepPalmTop(H);
    return;
  }
  const [wrist, index, pinky, middle, tip, ring] = at;
  const out = index.clone().sub(wrist).cross(pinky.clone().sub(wrist)).normalize();

  // up: 1 with the palm up, -1 with it down
  const skin = H.src.handedness === 'left' ? out.clone().negate() : out;
  const up = skin.y;
  const long = wrist.distanceTo(middle);
  const open = Math.min(wrist.distanceTo(tip), wrist.distanceTo(ring)) > 1.45 * long && apart > 0.025;
  H.open = up > 0.5 && (open || H.cup) ? H.open + dt : 0;
  H.turned = up < 0.1 ? H.turned + dt : 0;
  if (H.open > 0.25 && !H.cup) {
    H.cup = true;
    H.lax = false;
  }
  if (H.turned > 0.3) H.cup = false;
  const along = middle.clone().sub(wrist).projectOnPlane(skin).normalize();
  const center = wrist.add(index).add(pinky).add(middle).divideScalar(4);
  findPalmTop(H, { middle: center, skin, along, joints: PALM_JOINTS.slice(0, 4).map(n => joints[n]) }, dt);
  const palm = root.worldToLocal(center);

  // the owl sits in the palm
  H.seat.lerp(palm, smooth(up, 0.2, 0.6));
}

// A game is over, and the owl stays on the hand that it landed on
export function stayOn(h) {
  game.buddy = h;
  game.sat = 1;
  game.satHeight = h.pos.y;
  game.armed = false;
}

// The hand under the owl is as close to it as one that pets it, also right after it stopped being held out. So it can't
// pet the owl before the two have been apart. gap: how far it is from the middle of the owl.
export function holdsOwl(h, gap, host = game.buddy) {
  if (h === host || game.clock - h.hosted < 0.3) h.perch = true;
  else if (gap > 0.21) h.perch = false;
  return h.perch;
}

// still held out for the owl. Headsets lose sight of a finger now and then, so that is fine for a moment
export const stillOffered = h => h.flat || (h.astray < 0.7 && (h.palmed ? h.cup || h.lax : h.unseen < 0.5));
// Headsets can report a hand where there is none, most often while the real one hangs down out of sight. So the owl
// only goes to a hand that has been there for a moment, in view and not above the player's head, and to a bare hand
// only if all of it can be seen.

// how far it is from where the player looks, from the middle of the head, or a hand held close would seem to be far to
// the side. Low hands count as in view, or players would have to look down
export const angleOffView = h => {
  const back = gaze.clone().setY(0).normalize().multiplyScalar(-0.12);
  const to = h.seat.clone().sub(headPos).sub(back);
  return Math.hypot(to.x, to.z) < 0.1 ? 0 : Math.min(gaze.angleTo(to), Math.abs(wrapAngle(yawOf(to) - yawOf(gaze))));
};

export const mayCallOwl = h =>
  h.flat || (h.sure > 0.6 && angleOffView(h) < 0.96 && h.seat.y < headPos.y + 0.15 && (!h.src?.hand || h.palmed));

export const lastCall = { text: '' }; // what the owl went to, for ?fps

export function noteCall(h) {
  if (h.flat) return;
  const what = h.src?.hand ? 'hand, ' + (h.cup ? 'palm up' : 'after waiting') : 'controller';
  lastCall.text = [
    `${h.src?.handedness ?? 'unknown'} ${what}`,
    `${h.seat.distanceTo(headPos).toFixed(2)} m away`,
    `${Math.round((angleOffView(h) * 180) / Math.PI)}° off`,
    `seen for ${h.sure.toFixed(1)} s`,
  ].join(', ');
}

// The free hand closest to the owl. raised = ignore hands resting in a lap or at someone's side.
// Bare hands have to be open with the palm up. After `patience` seconds without one, any hand that is held up will do,
// so nobody gets stuck. On a screen it is a press that is held, but not one that has already done something, such as
// ringing the bell.
export const PATIENCE = 8;

export function nearestHand(hs, raised = false, patience = PATIENCE, waited = 0) {
  const has = h => game.clock - h.hosted < 0.3;
  const near = hs
    .filter(
      h =>
        (has(h) ? stillOffered(h) : mayCallOwl(h)) &&
        h.pos.distanceTo(headPos) > 0.22 &&
        (!h.flat || (h.pinch && !h.done)) &&
        (!raised || h.flat || h.seat.y > headPos.y - (h.cup ? 0.62 : 0.58)),
    )
    .sort((a, b) => a.pos.distanceTo(owl.pos) - b.pos.distanceTo(owl.pos));
  const best =
    near.find(stillOffered) ?? (waited > patience ? near.find(h => h.still > 0.3 && h.pos.y > headPos.y - 0.58) : null);
  if (!best) return null;
  if (best.palmed && !best.cup) best.lax = true;
  if (!has(best)) noteCall(best);
  best.hosted = game.clock;
  return best;
}
