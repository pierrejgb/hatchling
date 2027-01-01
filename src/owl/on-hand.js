// The owl on the player's hand. It flies there like it flies anywhere else, but once it has landed it doesn't follow the
// hand, it is carried by it.

import { smooth, vec } from '../helpers.js';
import { owl } from './state.js';
import { isController } from '../input/hands.js';
import { perchOn } from '../input/footing.js';

export const aboard = {
  next: null, // the hand that it should sit on: said again in every frame, see sitOn
  h: null, // the hand that it goes to or sits on
  on: false, // it has landed there
  t: 0, // seconds since it set out
  at: vec(), // where its feet go
  off: vec(), // how far it still is from there
  speed: 0, // how fast the hand moves
  grip: 0, // how tight its toes hold on: 1 around a fist
};

export function sitOn(h) {
  owl.target.copy(perchOn(h));
  aboard.next = h;
}

export const sitsOn = h => aboard.on && aboard.h === h;

const NEAR = 0.025; // from here on it has landed
const LOST = 0.25; // and from here on it has to fly again

// Called in every frame, before the owl moves. Returns true when the hand carries it.
export function rideAlong(dt) {
  const h = aboard.next;
  aboard.next = null;
  const fresh = h !== aboard.h;
  if (fresh) Object.assign(aboard, { h, on: false, t: 0, speed: 0 });
  aboard.grip += ((aboard.on && isController(h) ? 1 : 0) - aboard.grip) * (1 - Math.exp(-9 * dt));
  if (!h) return false;
  aboard.t += dt;
  const at = perchOn(h);
  const step = fresh ? vec() : at.clone().sub(aboard.at);
  aboard.at.copy(at);

  // a hand that was out of sight for a moment can come back somewhere else: the owl glides there, it doesn't jump
  const jumped = h.reseen || step.length() > 0.015 + 2.5 * dt;
  const speed = jumped || !dt ? 0 : step.length() / dt;
  aboard.speed += (speed - aboard.speed) * (1 - Math.exp(-10 * dt));
  if (!aboard.on && !land(at, jumped ? null : step)) return false;
  if (jumped && !fresh) aboard.off.sub(step);
  aboard.off.multiplyScalar(Math.exp(-6 * dt));
  if (aboard.off.length() > LOST) {
    aboard.on = false;
    return false;
  }
  owl.pos.copy(at).add(aboard.off);
  owl.vel.set(0, 0, 0);
  return true;
}

// On its way. The closer it gets, the more it moves along with the hand, or it would never reach one that isn't still
function land(at, step) {
  if (step) owl.pos.addScaledVector(step, 1 - smooth(owl.pos.distanceTo(at), 0.06, 0.2));
  const gap = owl.pos.distanceTo(at);

  // in front of the player's face it waits at some distance, until it sits
  const waits = aboard.t > 0.6 && !owl.flying && owl.vel.length() < 0.05 && gap < LOST;
  if (gap > NEAR && !waits) return false;
  aboard.on = true;
  aboard.off.copy(owl.pos).sub(at);
  return true;
}

// Its wings open a little when the hand moves fast
export const balance = () => (aboard.on ? smooth(aboard.speed, 0.35, 1.1) : 0);
