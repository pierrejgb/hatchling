// How the owl moves.

import * as THREE from 'three';
import { FACE_FLYING, FACE_SITTING } from '../settings.js';
import { game } from '../state.js';
import { clamp, rand, smooth, vec, wrapAngle } from '../helpers.js';
import { renderer } from '../scene.js';
import { beak, body, feet, head, jaw, lids, owlModel, smiles, tail, throat, tufts, wings } from './model.js';
import { headAt, NO_CUE, owl } from './state.js';
import { hoppers } from '../world/grasshoppers.js';
import { hats } from '../world/hats.js';
import { toy } from '../world/toy-mouse.js';
import { offers } from '../world/nest-offers.js';
import { menu } from '../menu/state.js';
import { headPos } from '../input/hands.js';
import { inNest, wayToPlayer } from './attention.js';
import { aboard, balance, rideAlong } from './on-hand.js';
import { sitDown } from './sitting.js';
import { hunt } from '../games/night-hunt.js';

export const DANCE_SECONDS = 2.4; // seconds the owl twirls when it gets its favorite hat

export function animateOwl(dt) {
  owlModel.visible = owl.size > 0.02;
  const k = 1 - Math.exp(-4 * dt);
  owl.size += (owl.sizeTo - owl.size) * k;
  owl.grow += (owl.growTo - owl.grow) * k;
  if (hunt.ride) aboard.next = null; // that path comes first
  if (!rideAlong(dt)) flyOwl(dt);
  keepClear(dt);
  owl.cue.wings = Math.max(owl.cue.wings, 0.5 * balance());
  sitDown(dt);
  for (const id in owl.pose) owl.pose[id] += (owl.cue[id] - owl.pose[id]) * (1 - Math.exp(-14 * dt));
  const speed = owl.vel.length();
  owl.flying = owl.flying ? speed > 0.06 : speed > 0.16;
  owlModel.position.copy(owl.pos);
  owlModel.position.y -= owl.deep;
  owlModel.position.x -= Math.sin(owl.yaw) * owl.pose.step;
  owlModel.position.z -= Math.cos(owl.yaw) * owl.pose.step;
  owlModel.scale.setScalar(Math.max(0.001, owl.size));
  owl.dance = Math.max(0, owl.dance - dt);
  if (owl.dance > 0.5) owl.hop = Math.max(owl.hop, 0.9);
  owl.hop = Math.max(0, owl.hop - dt * 0.9);
  if (!owl.flying) owlModel.position.y += Math.abs(Math.sin(game.clock * 9)) * 0.02 * owl.hop;
  turnBody(speed, k, dt);
  moveWings(dt);
  tufts.forEach(t => t.scale.setScalar(0.45 + owl.grow * 0.55));
  tail.scale.setScalar(0.7 + owl.grow * 0.3);
  feet.forEach(f => {
    f.rotation.x = owl.flying ? 0.9 : 0.6 * aboard.grip;
  });
  moveHead(dt);
  moveFace(dt);
  Object.assign(owl.cue, NO_CUE);
}

// Smooth flight: speed capped, slows near the target
function flyOwl(dt) {
  const to = owl.target.clone().sub(owl.pos);
  const dist = to.length();
  const want = to.multiplyScalar(
    dist > 1e-4 ? Math.min(dist * 3.5, toy.mode === 'down' || toy.mode === 'beak' ? 1.3 : 0.95) / dist : 0,
  );

  // on its way through the window it follows a planned path
  if (hunt.ride) {
    const r = hunt.ride;
    const was = owl.pos.clone();
    r.t += dt;
    r.c.getPointAt(smooth(Math.min(1, r.t / r.time), 0, 1), owl.pos);
    if (dt > 0) owl.vel.copy(owl.pos).sub(was).divideScalar(dt);
    if (r.t >= r.time) hunt.ride = null;
  } else {
    owl.vel.lerp(want, 1 - Math.exp(-7 * dt));
    owl.pos.addScaledVector(owl.vel, dt);
  }
}

// around the stump, and away from the player's face
function keepClear(dt) {
  const out = Math.hypot(owl.pos.x, owl.pos.z);

  // fly around the stump, not through it
  if (owl.pos.y < -0.06 && out < 0.23 && out > 0.001) {
    owl.pos.x *= 0.23 / out;
    owl.pos.z *= 0.23 / out;
  }

  // Comfort: never fly into the player's face. In the nest it stays put, so players can lean in for a closer look.
  const away = headAt().sub(headPos);
  const d = away.length();
  if (!renderer.xr.isPresenting || inNest() || d < 0.001) return;

  // On a hand the player decides how close it comes, so there it may come closer
  if (aboard.on) {
    if (d < FACE_SITTING) owl.pos.addScaledVector(away, FACE_SITTING / d - 1);
  } else if (d < FACE_FLYING + 0.02) {
    away.divideScalar(d);
    if (d < FACE_FLYING) owl.pos.addScaledVector(away, (FACE_FLYING - d) * Math.min(1, dt * 10));

    // stop pressing closer, so it settles on a hand held near the face
    owl.vel.addScaledVector(away, Math.max(0, -owl.vel.dot(away)));
  }
}

// In the nest the body keeps facing the same way, so players can walk around it; see notice(). On a hand or in a tree
// it turns only when it is well off.
function turnBody(speed, k, dt) {
  if (owl.flying) {
    owl.face = speed > 0.2 ? Math.atan2(owl.vel.x, owl.vel.z) : wayToPlayer();
  } else if (hunt.eye) {
    owl.face = Math.atan2(hunt.eye.x - owl.pos.x, hunt.eye.z - owl.pos.z);
  } else if (toy.mode === 'down' && !inNest()) {
    owl.face = Math.atan2(toy.to.x - owl.pos.x, toy.to.z - owl.pos.z);
  } else if (owl.cue.face) {
    owl.face = Math.atan2(owl.cue.face.x - owl.pos.x, owl.cue.face.z - owl.pos.z);
  } else if (
    owl.noticed ||
    owl.mime.on ||
    (!inNest() && Math.abs(wrapAngle(wayToPlayer() - owl.face)) > (game.stage === 'hide' ? 0.15 : 0.6))
  ) {
    owl.face = wayToPlayer();
  }
  owl.noticed = false;
  const off = wrapAngle(owl.face - owl.yaw);
  owl.turn += ((owl.flying ? off * 6 : clamp(off * 5, -3.5, 3.5)) - owl.turn) * (1 - Math.exp(-14 * dt));
  owl.yaw += owl.turn * dt;

  // two happy turns
  const spun = 1 - owl.dance / DANCE_SECONDS;
  owlModel.rotation.y =
    owl.yaw +
    (owl.dance ? spun * spun * (3 - 2 * spun) * Math.PI * 4 : 0) +
    owl.pose.wiggle * 0.16 * Math.sin(game.clock * 17);
  body.rotation.x += ((owl.flying ? 0.5 : owl.cue.bow) - body.rotation.x) * k * (owl.cue.bow ? 2.5 : 1.5);
  body.rotation.z = owl.pose.roll;
  const breathe = 1 + (owl.cue.rest ? Math.sin(game.clock * 1.5) * 0.022 : Math.sin(game.clock * 2.4) * 0.015);
  const full = breathe + 0.07 * owl.pose.fluff;
  body.scale.set(full, 2 - breathe, full);
}

function moveWings(dt) {
  owl.fan += ((owl.flying ? 1 : Math.max(owl.hop, balance()) * 0.7) - owl.fan) * (1 - Math.exp(-9 * dt));
  wings.forEach((w, i) => {
    const s = i ? 1 : -1;
    const a = owl.flying
      ? 1.45 + Math.sin(game.clock * 21) * (hunt.ride ? 0.22 : 0.8)
      : 0.1 + owl.pose.wings + owl.hop * (0.7 + Math.sin(game.clock * 24) * 0.5);
    w.spread =
      (w.spread ?? 0) + ((owl.cue.wing === s ? owl.cue.spread : 0) - (w.spread ?? 0)) * (1 - Math.exp(-14 * dt));
    const up = owl.mime.wing === s;
    w.lift = (w.lift ?? 0) + ((up ? 1 : 0) - (w.lift ?? 0)) * (1 - Math.exp(-12 * dt));
    w.rotation.z +=
      (s * (up ? 2.25 + Math.sin(game.clock * 10) * 0.16 : a + 1.6 * w.spread) - w.rotation.z) *
      (1 - Math.exp((up ? -14 : -22) * dt));
    w.scale.set(1, 0.7 + owl.grow * 0.3, 0.75 + owl.grow * 0.25);
    w.morphTargetInfluences[0] = Math.max(owl.fan, w.lift, w.spread);
  });
}

// Head follows a held grasshopper, hat or bundle, otherwise the player, as far as it can comfortably turn. Beyond that it
// looks ahead.
function moveHead(dt) {
  owl.watch.lerp(headPos, 1 - Math.exp(-5 * dt)); // smoothed, so it doesn't nod along with every step
  const held =
    hoppers.find(b => b.by) ??
    hats.find(x => x.by) ??
    offers.find(x => x.by) ??
    (['held', 'air', 'down'].includes(toy.mode) ? toy : menu.open && menu.over ? { g: { position: menu.look } } : null);
  const aim = (hunt.eye ?? owl.cue.look ?? (held ? held.g.position : owl.watch))
    .clone()
    .sub(headAt())
    .applyAxisAngle(vec(0, 1, 0), -owl.yaw);
  const side = Math.atan2(aim.x, aim.z);
  owl.watching = Math.abs(side) < (owl.watching ? 1.35 : 1.05);
  const lowest = Math.min(0.4, ...hats.filter(x => x.worn).map(x => x.nod)); // so the beak stays out of a bow tie
  const hy = owl.cue.turn ?? (owl.watching ? clamp(side, -1.05, 1.05) : 0);
  const hp = owl.mime.up
    ? -1.05
    : owl.cue.nod !== null
      ? Math.min(owl.cue.nod, lowest)
      : owl.watching
        ? clamp(-Math.atan2(aim.y, Math.hypot(aim.x, aim.z)), owl.mime.on ? -0.22 : -0.5, lowest)
        : 0;
  const hk = 1 - Math.exp((owl.mime.on ? -11 : -6) * dt);
  if (owl.mime.spin) {
    head.rotation.y = owl.mime.spin;
  } else {
    // slowly when it follows something, faster to its wing and back
    const most = (owl.cue.turn === null && Math.abs(head.rotation.y) < 1.1 ? 1.8 : 4.5) * dt;
    head.rotation.y += clamp((hy - head.rotation.y) * hk, -most, most);
  }

  // when it bows, the beak goes where the body leans
  head.rotation.x += ((owl.cue.bow > 0.05 ? 0 : hp - body.rotation.x * 0.7) - head.rotation.x) * hk;
  head.rotation.z +=
    ((owl.mime.on
      ? owl.mime.tilt * 0.62
      : owl.cue.tilt || (Math.sin(game.clock * 0.8) > 0.75 && !held && !owl.still && !owl.cue.look ? 0.35 : 0)) -
      head.rotation.z) *
    hk;
  owl.pet += (owl.petTo - owl.pet) * hk;
  head.rotation.z = THREE.MathUtils.lerp(head.rotation.z, owl.lean * 0.32, owl.pet * 0.5);
  body.scale.y *= 1 - 0.04 * owl.pet;
}

// the beak while it eats, blinking, and eyes that are closed with joy
function moveFace(dt) {
  owl.chew = Math.max(0, owl.chew - dt);
  beak.scale.y = 1 + (owl.chew ? Math.sin(game.clock * 30) * 0.3 : 0);
  const { mouth } = owl.pose;
  throat.visible = mouth > 0.05;
  jaw.position.y = 0.0012 - 0.0095 * mouth;
  jaw.scale.y = 0.0062 - 0.0015 * mouth;
  owl.blink -= dt;
  if (owl.blink < -0.13) owl.blink = rand(1.8, 4.5);
  lids.forEach(l => {
    l.visible = owl.blink < 0 || owl.pet > 0.5 || owl.dance > 0 || owl.cue.doze;
  });
  smiles.forEach(l => {
    l.visible = owl.pet > 0.5 || owl.dance > 0;
  });
}
