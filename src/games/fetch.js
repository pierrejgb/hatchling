// Fetch.

import * as THREE from 'three';
import { FETCHES, TOSS_FAR, TOSS_NEAR } from '../settings.js';
import { game } from '../state.js';
import { clamp, vec } from '../helpers.js';
import { renderer, root } from '../scene.js';
import { beakGrip, head, owlModel } from '../owl/model.js';
import { mouthAt, owl } from '../owl/state.js';
import { burst, GOLD } from '../world/sparks.js';
import { earnHat, hats } from '../world/hats.js';
import { branchSizes } from '../world/branches.js';
import { setToyMode, TAIL, toy, TOY_SCALE, toyShade } from '../world/toy-mouse.js';
import { gapTo, gaze, grabGap, headPos } from '../input/hands.js';
import { sfx } from '../sound.js';
import { holdingSpot, isCarrying, wornReach } from '../input/reach.js';
import { inNest, noticePlayer } from '../owl/attention.js';
import { addStamp } from '../menu/menu.js';

export function takeToy(h) {
  setToyMode('held');
  toy.by = h;
  toy.aimed = h.flat;
  h.speeds.length = 0;
  toy.due = false;
  toy.start.copy(toy.g.position);
  h.petting = false;
  if (h === game.buddy) game.buddy = null;
  sfx.squeak(toy.g.position);
  noticePlayer();
}

// Where a toss lands. Players choose the direction and roughly how far; the game keeps it off the stump, off the
// player's feet and out of the space behind them.
export function landingSpot(h) {
  if (!renderer.xr.isPresenting) {
    const p = h.origin.clone().addScaledVector(h.dir, (-0.45 - h.origin.z) / h.dir.z);
    return p.set(clamp(p.x, -0.42, 0.42), clamp(p.y, 0, 0.3), p.z);
  }
  const floor = 0.017 - root.position.y;
  const ahead = gaze.clone().setY(0).normalize();
  const dir = vec();
  let far = 1.7;

  // the spot on the floor that is pointed at
  if (toy.aimed) {
    dir.copy(h.dir).setY(0);
    const k = (floor - h.origin.y) / h.dir.y;
    if (k > 0) far = clamp(k * dir.length(), TOSS_NEAR, TOSS_FAR);
  } else {
    const v = h.fling;
    far = clamp(TOSS_NEAR + (v.length() - 0.4) * 0.5, TOSS_NEAR, TOSS_FAR);
    dir.copy(v).setY(0);
    if (dir.length() < 0.7) dir.copy(h.pos).sub(headPos).setY(0);
  }

  // let go while still winding up: it goes forward anyway
  if (dir.lengthSq() < 1e-4 || dir.normalize().dot(ahead) < -0.1) dir.copy(ahead);
  const p = vec();
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  do {
    p.copy(headPos).addScaledVector(dir, far).setY(floor);
    far += 0.1;
  } while (far < 4 && (flat(p, vec()) < 0.65 || flat(p, headPos) < 0.75));
  return p;
}

function tossToy(h) {
  setToyMode('air');
  toy.from.copy(toy.g.position);
  toy.to.copy(landingSpot(h));
  toy.fetched++;
  toy.rise = toy.aimed ? 1.2 : clamp(h.fling.y, 0.5, 2.2);

  // gentle gravity, easy to follow
  toy.time = Math.max(0.35, (toy.rise + Math.sqrt(toy.rise ** 2 + 10 * Math.max(0, toy.from.y - toy.to.y))) / 5);
  toy.rise = (toy.to.y - toy.from.y) / toy.time + 2.5 * toy.time;
  owl.hop = 0.8;
  sfx.whoosh(toy.from);
}

// Picking it up, tossing it, and the owl's trip. Returns true while the owl is busy fetching.
export function playFetch(dt, hs) {
  toy.t += dt;
  if (toy.mode === 'beak' || (toy.mode === 'home' && branchSizes.fetch > 0.5)) {
    reachForToy(hs);
  }
  if (toy.mode === 'held' && carryToy(dt)) return false;
  if (toy.mode === 'air') flyToy();
  else if (toy.mode === 'down') fetchToy(dt);
  else if (toy.mode === 'beak') bringToy(dt);
  return toy.mode === 'air' || toy.mode === 'down';
}

function reachForToy(hs) {
  const at = toy.g.position;
  const middle = owl.pos.clone().add(vec(0, 0.09 * owl.size, 0));
  for (const h of hs) {
    if (!h.pinch || h.done || isCarrying(h) || (h === game.buddy && game.sat)) continue;
    const near =
      grabGap(h, at) <
      (h.flat ? (h.down ? 0.045 : 0) : h.down ? (toy.mode === 'beak' ? 0.11 : 0.1) : toy.mode === 'beak' ? 0 : 0.055);

    // squeezing anywhere on the owl takes it, except on something it wears
    const handed =
      toy.mode === 'beak' &&
      h.down &&
      !h.flat &&
      gapTo(h, middle) < 0.2 &&
      !hats.some(x => x.worn && grabGap(h, holdingSpot(x)) < wornReach(x));
    if (
      near ||
      handed ||
      (h.down && !h.flat && gapTo(h, middle) > 0.22 && new THREE.Ray(h.origin, h.dir).distanceToPoint(at) < 0.045)
    ) {
      takeToy(h);
      break;
    }
  }
}

// Returns true while the player still holds it.
function carryToy(dt) {
  const at = toy.g.position;
  const h = toy.by;
  if (h.active && h.pinch) {
    at.lerp(h.pos, 1 - Math.exp(-25 * dt));
    return true;
  }
  toy.by = null;
  h.wait = 3;

  // a quick tap only squeaks
  const kept = toy.aimed
    ? at.distanceTo(toy.start) < 0.08
    : toy.t < 0.35
      ? at.distanceTo(toy.start) < 0.1
      : h.fling.length() < 0.5 && at.distanceTo(toy.home) < 0.12;
  if (kept) {
    setToyMode('home');
  } else {
    tossToy(h);
  }
  return false;
}

function flyToy() {
  const at = toy.g.position;
  const t = Math.min(toy.t, toy.time);
  at.lerpVectors(toy.from, toy.to, t / toy.time);
  at.y = toy.from.y + toy.rise * t - 2.5 * t * t;
  if (inNest()) owl.face = Math.atan2(at.x, at.z);
  if (toy.t >= toy.time) {
    setToyMode('down');
    const d = toy.to.clone().sub(owl.pos).setY(0);
    if (d.lengthSq() < 1e-4) d.set(0, 0, -1);
    toy.stand.copy(toy.to).addScaledVector(d.normalize(), -0.085).y -= renderer.xr.isPresenting ? 0.017 : 0.02;
    sfx.squeak(at);
    burst(at, 8, GOLD, 0.15);
  }
}

// it lies on the floor until the owl gets there
function fetchToy(dt) {
  const at = toy.g.position;
  at.copy(toy.to);
  at.y += Math.abs(Math.sin(toy.t * 9)) * 0.06 * Math.max(0, 1 - toy.t / 0.7);
  if (owl.pos.distanceTo(toy.stand) < 0.05) {
    toy.rest += dt;
  } else {
    toy.rest = 0;
  }

  // 12 s: never stuck
  if (toy.rest > 0.45 || toy.t > 12) {
    setToyMode('beak');
    toy.due = toy.coming = true;
    toy.rest = 0;
    owl.hop = 0.6;
    sfx.squeak(at);
  }
}

function bringToy(dt) {
  if (toy.coming && ((game.buddy && game.sat) || inNest())) {
    toy.coming = false;
    if (++toy.brought >= FETCHES) {
      earnHat('graduation cap');
      addStamp('fetch');
    }
  }
  if (game.buddy && game.sat) toy.due = false;
  toy.rest = inNest() ? toy.rest + dt : 0;

  // nobody wants it: the owl puts it back
  if (toy.rest > 10) {
    setToyMode('home');
    toy.due = false;
  }
}

// Bends the owl's way: over the stump, down to the floor in a glide, and around the player instead of past their face.
export function bendRoute() {
  const to = owl.target;
  const way = to.clone().sub(owl.pos).setY(0);
  const far = way.length();
  if (far < 0.12 || !renderer.xr.isPresenting) return;
  const side = headPos.clone().sub(owl.pos).setY(0);
  const u = side.dot(way) / far ** 2;
  const off = way.clone().multiplyScalar(u).sub(side);
  if (u > 0 && u < 0.85 && off.length() < 0.5) {
    if (off.length() < 0.01) off.set(-way.z, 0, way.x);
    const y = to.y;
    to.copy(headPos)
      .add(off.setLength(0.75))
      .setY(Math.max(y, headPos.y - 0.6));
  }

  // clear the nest before gliding down
  if (toy.mode === 'down') {
    to.y += Math.min(far * 1.3, root.position.y + 0.12);
    if (Math.hypot(owl.pos.x, owl.pos.z) < 0.3) to.y = Math.max(to.y, 0.1);
  } else if (owl.pos.y < to.y - 0.1) {
    const k = clamp(1 - (to.y + 0.12 - owl.pos.y) / (far < 0.9 ? 0.35 : 0.7), far < 0.9 ? 0.08 : 0.3, 1);
    to.x = owl.pos.x + (to.x - owl.pos.x) * k;
    to.z = owl.pos.z + (to.z - owl.pos.z) * k;
    to.y += 0.12;
  }
}

const toyTurn = new THREE.Quaternion();
const toyEuler = new THREE.Euler(0, 0, 0, 'YXZ');

export function animateToy(dt) {
  const g = toy.g;
  const k = 1 - Math.exp(-6 * dt);
  const big = TOY_SCALE * Math.max(0.001, branchSizes.fetch);
  g.visible = branchSizes.fetch > 0.02;
  g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, big, k));
  toyShade.visible = g.visible && (toy.mode === 'air' || toy.mode === 'down');
  if (toyShade.visible) {
    toyShade.position.copy(toy.to);
    toyShade.position.y -= 0.0155;
    toyShade.scale.setScalar(toy.mode === 'air' ? 0.3 + 0.7 * Math.min(1, toy.t / toy.time) : 1);
  }
  if (toy.mode === 'beak') {
    dangleToy(dt);
    return;
  }
  if (toy.mode === 'home') {
    g.position.lerp(toy.home, k);
    toyEuler.set(0, -0.75, 0);
  } else if (toy.mode === 'held') {
    toyEuler.set(0.15, Math.PI + 0.5 + Math.sin(game.clock * 9) * 0.12, 0);
  } else if (toy.mode === 'air') {
    toyEuler.set(toy.t * 9, Math.atan2(toy.to.x - toy.from.x, toy.to.z - toy.from.z), 0);
  } else {
    toyEuler.set(0, 0.6, 0);
  }
  toyTurn.setFromEuler(toyEuler);
  if (toy.mode === 'air') {
    g.quaternion.copy(toyTurn);
  } else {
    g.quaternion.slerp(toyTurn, 1 - Math.exp(-10 * dt));
  }
}

// it dangles from the beak by its tail
function dangleToy(dt) {
  const g = toy.g;
  toyEuler.set(
    Math.PI / 2 + Math.sin(game.clock * 5) * 0.05 + (owl.flying ? 0.1 : -0.2),
    owlModel.rotation.y + head.rotation.y * 0.6,
    0,
  );
  toyTurn.setFromEuler(toyEuler);
  g.quaternion.slerp(toyTurn, 1 - Math.exp(-16 * dt));
  const hang = mouthAt(beakGrip).add(vec(0, 0, TAIL * g.scale.x).applyQuaternion(g.quaternion));
  g.position.lerp(hang, toy.t < 0.3 ? 1 - Math.exp(-20 * dt) : 1);
}
