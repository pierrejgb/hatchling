// Reads all the input, once per frame: where the head and the hands are, what they point at, and which buttons are
// held.

import * as THREE from 'three';
import { game } from '../state.js';
import { vec } from '../helpers.js';
import { camera, renderer, root } from '../scene.js';
import { menu } from '../menu/state.js';
import {
  gaze,
  hands,
  hasBareHands,
  hasTrackedHands,
  headDir,
  headPos,
  headWorld,
  MOUSE,
  pressButton,
  releaseButton,
} from './hands.js';
import { jointSeen, noteOddity, oddities, whyDoubt } from './believable.js';
import { handDots } from './pointers.js';
import { controllers } from './controllers.js';
import { flyPilot } from './pilot.js';
import { finger, mouseAt, raycaster } from './mouse.js';
import { angleOffView, readPalm } from './palm.js';
import { findFistTop } from './footing.js';
import { tryHeight } from '../headset/try-height.js';
import { followReset } from '../headset/recenter.js';

export function readInput(dt) {
  root.updateMatrixWorld();
  const xr = renderer.xr.isPresenting;
  readHead(xr);
  if (xr && followReset()) readHead(xr);
  controllers.forEach((slot, i) => {
    hands[i].active = false;
    if (xr && hands[i].src) readHand(hands[i], slot, dt);
  });
  if (hasTrackedHands()) game.barehanded = hasBareHands();
  watchForTwins();
  readMouse(xr, dt);
  hands.forEach(h => {
    if (!h.active) h.cup = h.lax = false;
    if (h.flat || !h.active) h.seat.copy(h.pos);
    if (h.flat) h.points = h.active;
    h.astray = h.active && !h.flat && angleOffView(h) > 1.4 ? h.astray + dt : 0;
  });
  hands.forEach(h => {
    measureFling(h, dt);
  });

  // seconds held (nearly) still
  hands.forEach(h => {
    h.still = h.active && h.pos.distanceTo(h.last) < 0.25 * dt ? h.still + dt : 0;
    h.last.copy(h.pos);
  });
  hands.forEach(h => {
    h.hold = h.pinch ? h.hold + dt : 0; // seconds a button or pinch has been held

    // seconds without any hand tremor: a controller lying on a table
    if (h.active && h.pos.distanceTo(h.anchor) < 0.002) {
      h.park += dt;
    } else {
      h.park = 0;
      h.anchor.copy(h.pos);
    }
  });
  hands.forEach((h, i) => {
    handDots[i].visible = h.active && !h.flat && h.sure > 0.3;
    handDots[i].position.copy(h.pos);
  });
}

function readHead(xr) {
  // three normally does this while drawing, which is too late: everything here would use the head position from the
  // picture before
  if (xr) renderer.xr.updateCamera(camera);
  camera.getWorldPosition(headWorld);
  camera.getWorldDirection(headDir);
  headPos.copy(headWorld);
  root.worldToLocal(headPos);
  gaze.copy(headDir).applyAxisAngle(vec(0, 1, 0), -root.rotation.y);
}

// H: one of the hands. c, g, h: what three.js offers for it: where it points, where it holds things, and its joints
function readHand(H, { c, g, h }, dt) {
  if (H.flat) {
    readRay(H, c);
    return;
  }
  if (!H.src.hand) readFaceButtons(H);
  const found = H.src.hand ? findBareHand(H, h, dt) : findController(H, g, dt);
  if (!found) return;
  const { at, tip, apart, why } = found;

  // for a moment the hand stays where it was, so it doesn't drop what it holds
  if (why) {
    if (!H.odd) noteOddity(why);
    H.odd = true;
    H.active = game.clock - H.good < 0.15;
    if (!H.active && H.src.hand && !game.pinchEvents) releaseButton(H, 'trigger');
    return;
  }
  H.reseen = H.odd || game.clock - H.good > 0.12;
  H.odd = false;
  H.good = game.clock;
  H.active = true;
  H.pos.copy(root.worldToLocal(at));
  if (H.src.hand && !game.pinchEvents) watchFingers(H, apart, dt);
  if (c.visible) {
    readAim(H, c);
    H.aimed = game.clock;
  }
  H.points = game.clock - H.aimed < 0.2;

  // not known where it points, as with a palm turned to the face: nowhere, then
  if (!H.points) {
    H.origin.copy(H.pos);
    H.dir.set(0, 1, 0);
  }

  // what the player would poke with
  if (H.src.hand) {
    H.tip.copy(root.worldToLocal(tip));
  } else {
    H.tip.copy(H.points ? H.origin : H.pos);
  }
  readPalm(H, h.joints, apart, dt);
  if (!H.src.hand) {
    findFistTop(H, g);
    tryHeight(H.src.gamepad, dt);
  }
}

// where it points, from where
function readAim(H, c) {
  c.getWorldPosition(H.origin);
  root.worldToLocal(H.origin);
  H.dir
    .set(0, 0, -1)
    .applyQuaternion(c.getWorldQuaternion(new THREE.Quaternion()))
    .applyAxisAngle(vec(0, 1, 0), -root.rotation.y);
}

// a finger on a phone screen, or an aimed pinch: use the point on its ray that passes closest to the nest
function readRay(H, c) {
  if (!c.visible || (!game.handheld && hasTrackedHands())) return;
  H.active = true;
  readAim(H, c);
  H.pos.copy(H.origin).addScaledVector(H.dir, Math.max(0.3, vec(0, 0.08, 0.08).sub(H.origin).dot(H.dir)));
}

// 4: A or X, 5: B or Y. B or Y opens the menu, but until there is a menu it squeezes like any other button
function readFaceButtons(H) {
  [4, 5].forEach(n => {
    const on = !!H.src.gamepad?.buttons[n]?.pressed;
    const key = n === 5 && game.grown;
    if (key && on && !H.key) menu.asked = true;
    if (n === 5) H.key = on;
    if (on && !key) {
      pressButton(H, n);
    } else {
      releaseButton(H, n);
    }
  });
}

// at: where it holds things, tip: the fingertip, apart: how far the thumb is from it, why: the reason not to believe it
function findBareHand(H, h, dt) {
  const a = h.joints?.['index-finger-tip'];
  const b = h.joints?.['thumb-tip'];
  const tip = vec();
  if (!h.visible || !jointSeen(a) || !jointSeen(b)) {
    if (!game.pinchEvents) releaseButton(H, 'trigger');
    return null;
  }
  const thumb = b.getWorldPosition(vec());
  const [wrist, knuckle] = ['wrist', 'middle-finger-phalanx-proximal'].map(n =>
    jointSeen(h.joints[n]) ? h.joints[n].getWorldPosition(vec()) : null,
  );
  const apart = a.getWorldPosition(tip).distanceTo(thumb);
  const at = tip.clone().lerp(thumb, 0.5);
  const why = whyDoubt(H, at, dt, tip, thumb, wrist, knuckle);
  H.wrist.copy(wrist ?? at);
  return { at, tip, apart, why };
}

function findController(H, g, dt) {
  if (!g.visible) return null;
  const at = g.getWorldPosition(vec());
  return { at, tip: vec(), apart: 1, why: whyDoubt(H, at, dt) };
}

// a pinch, for browsers that don't say so themselves
function watchFingers(H, apart, dt) {
  H.touching = apart < 0.017 ? (H.touching ?? 0) + dt : 0;
  if (H.touching > 0.12) {
    pressButton(H, 'trigger');
  } else if (apart > 0.03) {
    releaseButton(H, 'trigger');
  }
}

// both hands in one place: at least one of them isn't really there
function watchForTwins() {
  const [one, two] = hands.filter(h => h.active && h.src?.hand && !h.flat);
  const twins = !!two && one.wrist.distanceTo(two.wrist) < 0.03;
  if (twins) {
    one.sure = two.sure = 0;
    if (!oddities.twins) noteOddity('two hands in one place');
  }
  oddities.twins = twins;
}

function readMouse(xr, dt) {
  const M = hands[MOUSE];
  const { tap } = finger;
  if (xr) {
    M.active = false;
    finger.tap = null;
  } else if (flyPilot(M, dt)) {
    M.pos.copy(M.origin).addScaledVector(M.dir, (0.08 - M.origin.z) / M.dir.z);
  } else if (tap || M.active) {
    if (tap) M.active = M.pinch = M.down = true;
    raycaster.setFromCamera(tap ?? mouseAt, camera);
    M.origin.copy(raycaster.ray.origin);
    root.worldToLocal(M.origin);
    M.dir.copy(raycaster.ray.direction);
    M.pos.copy(M.origin).addScaledVector(M.dir, (0.08 - M.origin.z) / M.dir.z);
  }
}

// the fastest movement of the last moment, for tossing things. It outlives a short loss of tracking, which is common
// when bare hands throw.
function measureFling(h, dt) {
  if (h.active && !h.odd && dt > 0) {
    const v = h.pos.clone().sub(h.last).divideScalar(dt);
    if (v.length() < 9) h.speeds.push([game.clock, v, h.pos.clone()]);
  }
  while (h.speeds.length && game.clock - h.speeds[0][0] > 0.16) h.speeds.shift();
  h.fling.set(0, 0, 0);
  for (let i = 2; i < h.speeds.length; i++) {
    const v = h.speeds[i][1]
      .clone()
      .add(h.speeds[i - 1][1])
      .add(h.speeds[i - 2][1])
      .divideScalar(3);
    if (v.length() > h.fling.length()) h.fling.copy(v);
  }
}
