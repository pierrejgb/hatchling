// The owl: where it is and what it is doing.

import { vec } from '../helpers.js';
import { root } from '../scene.js';
import { beak } from './model.js';

// face, look: a place its body or its head turns to, bow: how far it leans forward, tilt: of its head, doze: eyes closed,
// fluff: its feathers, wiggle: how much it shuffles, turn, nod: where its head goes instead of looking at something, wings:
// how far both are lifted, wing: the side of the one that is spread (1 its left, -1 its right), spread: how far, mouth:
// how far it is open, roll: how far it leans to the side, step: how far it steps back (meters), rest: it breathes slowly
export const NO_CUE = {
  face: null,
  look: null,
  bow: 0,
  tilt: 0,
  doze: false,
  fluff: 0,
  wiggle: 0,
  turn: null,
  nod: null,
  wings: 0,
  wing: 0,
  spread: 0,
  mouth: 0,
  roll: 0,
  step: 0,
  rest: false,
};

// The owl: where it is, where it wants to go, and what it is doing. Values that end in To are what the one before is on
// its way to.
export const owl = {
  pos: vec(),
  vel: vec(),
  target: vec(),
  look: vec(0, 0.2, 1),
  deep: 0, // how far the bottom of the nest is below pos, see sitDown
  down: 0, // 1 when it sits in its nest, 0 when it stands
  size: 0,
  sizeTo: 0,
  grow: 0, // 0 a chick, 1 grown: its wings, tail and ear tufts
  growTo: 0,
  yaw: 0, // which way its body is turned
  flap: 0,
  blink: 2, // seconds until it blinks
  hop: 0, // how excited it is, from 1 down to 0
  dance: 0, // seconds of twirling left
  chew: 0, // seconds of chewing left
  flying: false,
  pet: 0, // how much it enjoys being stroked
  petTo: 0,
  lean: 1, // which way it tips its head toward the hand
  fan: 0, // how far its wings are fanned out
  face: 0, // which way its body wants to turn
  turn: 0, // how fast it is turning
  watch: vec(0, 0.3, 0.65), // the player's head, smoothed
  watching: true, // the player is where it can look without turning its body
  noticed: false,
  // What it acts out in Copycat
  mime: {
    on: false,
    tilt: 0, // 1 toward the player's left, -1 right
    up: 0,
    wing: 0, // which one is up
    spin: 0, // how far the head is turned around
  },
  // What a game or a visitor wants it to do in this frame. It has to be said again in every frame, so a pose is never
  // left over
  cue: { ...NO_CUE },
  // The same, on its way there, so that nothing jumps when a pose is cut short
  pose: { fluff: 0, wiggle: 0, wings: 0, mouth: 0, roll: 0, step: 0 },
};

export const SIT = 0.009; // how far its body goes down then, for an owl of size 1

export const headAt = () => owl.pos.clone().add(vec(0, (0.115 - SIT * owl.down) * owl.size - owl.deep, 0));

export const mouthAt = (part = beak) =>
  part
    .getWorldPosition(vec())
    .sub(root.position)
    .applyAxisAngle(vec(0, 1, 0), -root.rotation.y);

// a point on the owl, in game space
export const owlPoint = (parent, p) => root.worldToLocal(parent.localToWorld(p.clone()));
