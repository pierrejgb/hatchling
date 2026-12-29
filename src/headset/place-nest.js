// Putting the nest within easy reach of the player.

import * as THREE from 'three';
import { REACH_FAR, REACH_NEAR } from '../settings.js';
import { game } from '../state.js';
import { clamp, vec, wrapAngle } from '../helpers.js';
import { renderer, root } from '../scene.js';
import { setStumpHeight } from '../world/nest.js';
import { headDir, headPos, headWorld } from '../input/hands.js';

// put the nest within easy reach of this player, sitting or standing. Returns how far off it was.
export function placeNest(ease = 1, yaw = null) {
  if (!renderer.xr.isPresenting) {
    root.position.set(0, 1, 0);
    root.rotation.y = 0;
    setStumpHeight(1);
    return 0;
  }
  const d = yaw === null ? headDir.clone().setY(0) : vec(-Math.sin(yaw), 0, -Math.cos(yaw));
  if (d.lengthSq() < 0.05) return 0;
  d.normalize();

  // Phones see a narrow view, so the nest sits farther away and higher there. Otherwise shorter players get it closer.
  const y = clamp(headWorld.y - (game.handheld ? 0.22 : 0.42), 0.45, 1.25);
  const reach = game.handheld
    ? 0.8
    : THREE.MathUtils.mapLinear(clamp(headWorld.y, 1.2, 1.55), 1.2, 1.55, REACH_NEAR, REACH_FAR);
  const goal = headWorld.clone().addScaledVector(d, reach).setY(y);
  const off = goal.distanceTo(root.position);
  if (!ease) return off;
  root.position.lerp(goal, ease);
  root.rotation.y += wrapAngle(Math.atan2(-d.x, -d.z) - root.rotation.y) * ease;
  setStumpHeight(root.position.y);
  return off;
}

// Where the player stood when a game was built around them, as seen from the nest, and which way was straight ahead
const stand = { at: vec(), way: 0 };

export function markStand(way = 0) {
  stand.at.copy(headPos);
  stand.way = way;
}

// puts everything back around the player in the same way. yaw: where they face now
export function placeStand(yaw) {
  root.rotation.y = wrapAngle(stand.way - yaw);
  const off = stand.at.clone().applyAxisAngle(vec(0, 1, 0), root.rotation.y);
  root.position.set(headWorld.x - off.x, root.position.y, headWorld.z - off.z);
}

// On the start screen the nest stays put while the player looks around. It moves only when they have really moved or
// turned away from it.
let adrift = 0;
export let moving = false;

export function settleNest(dt) {
  if (game.stageTime < 0.6) {
    placeNest(game.stageTime < 0.1 ? 1 : 1 - Math.exp(-6 * dt));
    adrift = 0;
    moving = false;
    return;
  }
  const turned = Math.abs(wrapAngle(Math.atan2(-headDir.x, -headDir.z) - root.rotation.y)) > 0.75;
  const off = placeNest(0, root.rotation.y);
  adrift = turned || off > 0.13 ? adrift + dt : 0;
  if (adrift > 0.7) moving = true;
  if (moving && placeNest(1 - Math.exp(-4 * dt)) < 0.015) moving = false;
}
