// Moving the game along when the player resets the view, by holding the Meta button of a Quest or in another way.

import * as THREE from 'three';
import { game } from '../state.js';
import { vec, wrapAngle } from '../helpers.js';
import { camera, renderer, root } from '../scene.js';
import { owl } from '../owl/state.js';
import { menu } from '../menu/state.js';
import { hands, headWorld, yawOf } from '../input/hands.js';
import { panel, panelAt, panelHome } from '../panel.js';
import { jointSeen } from '../input/believable.js';
import { controllers } from '../input/controllers.js';
import { aboard } from '../owl/on-hand.js';
import { placeNest, placeStand } from './place-nest.js';

// A reset gives the room a new middle and a new "straight ahead". The nest keeps its place in the old room, which can
// be anywhere in the new one, also right behind the player. The browser should say so, but not every browser does.
// So this also looks for a jump: the head is suddenly somewhere else, and the hands came along without moving at all
// as seen from the head. People can't do that.
const before = { when: -1, yaw: 0, at: vec(), hands: [] };
let told = false;

export function watchForReset() {
  before.when = -1;
  told = false;
  renderer.xr.getReferenceSpace()?.addEventListener('reset', () => {
    told = true;
  });
}

// where the player faces, also while they look down at their hands
const facing = () => {
  const right = vec(1, 0, 0).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()));
  return yawOf(vec(0, 1, 0).cross(right));
};

const aroundUp = (v, angle) => v.applyAxisAngle(vec(0, 1, 0), angle);

// where the hands are, as seen from the head
function handsFromHead(yaw) {
  return controllers.map(({ g, h }, i) => {
    const o = !hands[i].src || hands[i].flat ? null : hands[i].src.hand ? h.joints?.wrist : g;
    const there = o && (o === g ? g.visible : h.visible && jointSeen(o));
    return there ? aroundUp(o.getWorldPosition(vec()).sub(headWorld), yaw) : null;
  });
}

function roomJumped(now, seconds) {
  const turned = Math.abs(wrapAngle(now.yaw - before.yaw));
  const went = Math.hypot(now.at.x - before.at.x, now.at.z - before.at.z);
  const both = now.hands.map((p, i) => p && before.hands[i] && p.distanceTo(before.hands[i])).filter(d => d !== null);

  // without hands to compare with, only a jump that no head could make
  return both.length
    ? Math.max(...both) < 0.03 && (turned > 0.06 + 6 * seconds || went > 0.04 + 3 * seconds)
    : !game.handheld && (turned > 0.35 + 12 * seconds || went > 0.25 + 4 * seconds);
}

// Every frame, before the hands are read. Returns true when the nest has moved.
export function followReset() {
  const yaw = facing();
  const now = { when: performance.now(), yaw, at: headWorld.clone(), hands: handsFromHead(yaw) };
  const seconds = Math.max(1 / 60, (now.when - before.when) / 1000);
  const moved = before.when >= 0 && (told || roomJumped(now, seconds));
  if (moved) bringNest(now);
  told = false;
  Object.assign(before, now);
  return moved;
}

// The nest comes to the player. What the player holds, and the owl on their hand, stay with them.
function bringNest(now) {
  const turn = before.yaw - now.yaw;
  const inNewRoom = p => aroundUp(p.sub(before.at), turn).add(now.at);
  const old = root.matrixWorld.clone();
  const height = root.position.y;
  const way = root.rotation.y;
  const perch = game.buddy ?? hands.find(h => h.src && owl.pos.distanceTo(h.seat) < 0.3);
  if (game.activity === 'hunt' || game.stage === 'hide') {
    placeStand(now.yaw);
  } else {
    placeNest(1, -now.yaw);
  }
  root.updateMatrixWorld();
  const along = p => root.worldToLocal(inNewRoom(p.applyMatrix4(old)));
  if (perch) {
    along(owl.pos);
    along(aboard.at);
    aroundUp(owl.vel, way + turn - root.rotation.y);
  }
  hands.forEach(h => {
    inNewRoom(h.raw);
    along(h.last);
    along(h.anchor);
    along(h.top);
    along(h.rough);
    aroundUp(h.rise, way + turn - root.rotation.y);
    h.speeds.length = 0;
  });
  game.satHeight += height - root.position.y;
  panel.position.copy(panelHome);
  panelAt.copy(panelHome);
  menu.side = 0;
  menu.trail = null;
}
