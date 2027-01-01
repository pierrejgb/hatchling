// The hands of the player, whatever they are: bare hands, controllers, a mouse or a finger.

import * as THREE from 'three';
import { game } from '../state.js';
import { vec, wrapAngle } from '../helpers.js';

export const yawOf = d => Math.atan2(d.x, -d.z);

// how far the player has turned away from a place
export const turnedFrom = p => Math.abs(wrapAngle(yawOf(p.clone().sub(headPos)) - yawOf(gaze)));

// Four slots for the headset's or phone's inputs (some headsets report extra ones for a pinch), then one for the mouse.
export const MOUSE = 4;

export const hands = [0, 1, 2, 3, 4].map(i => ({
  i,
  active: false, // it is there, and can be used
  pinch: false, // a button or a pinch is held
  down: false, // true only in the frame in which that started
  pos: vec(), // where it holds things
  dir: vec(0, 0, -1), // where it points, from origin
  origin: vec(),
  flat: i === MOUSE, // a mouse or a finger on a phone screen: it aims a ray instead of reaching into the room
  src: null, // what the browser says about it
  held: new Set(), // the buttons that are held
  last: vec(), // pos in the frame before
  fling: vec(), // the fastest movement of the last moment, for tossing things
  speeds: [], // the last moment: [when, how fast, where]
  tip: vec(), // what the player would poke with
  hot: false, // it points at a button or touches one
  target: null, // what its next squeeze takes, see games/picking-up.js
  aims: 0, // seconds it has been doing that
  still: 0, // seconds held (nearly) still
  petting: false,
  done: false, // this press has been used, so it does nothing else until it is let go
  hold: 0, // seconds a button or pinch has been held
  wait: 0, // seconds until the owl may come to it again
  atBell: false,
  park: 0, // seconds without any hand tremor: a controller lying on a table
  anchor: vec(), // where it was when that began
  atToy: 0, // seconds near the toy in the owl's beak
  atOwl: 0, // seconds near the owl
  raw: vec(), // the last reading in room space, believable or not
  seen: -9, // when that was
  good: -9, // when the last believable one was
  calm: 9, // seconds since it last jumped
  odd: false, // the last reading was not believable
  aimed: -9, // when the browser last said where it points
  points: false, // it is known where it points
  palmed: false, // all of the palm can be seen
  open: 0, // seconds held open with the palm up
  turned: 0, // seconds turned over
  cup: false, // held out for the owl: open, with the palm up
  lax: false, // held out in another way, which counts after some waiting
  seat: vec(), // where it is held out to the owl: the palm, or what it holds
  top: vec(), // where the owl's feet go, see footing.js
  rise: vec(), // how far that is from pos
  rough: vec(), // the same, with the tremble of the reading
  rush: 0, // how fast that moves
  reseen: false, // true only in the frame in which it comes back from somewhere out of sight
  wrist: vec(),
  sure: 0, // seconds of believable readings in a row
  same: 0, // seconds without any movement at all
  unseen: 0, // seconds that a part of a bare hand has been missing
  astray: 0, // seconds outside the player's view
  hosted: -9, // when the owl was last on it or on its way to it
  perch: false, // the owl sits on it, or did and hasn't left yet: it is close, but doesn't pet
}));

export const pressButton = (H, b) => {
  if (!H.held.has(b)) {
    H.held.add(b);
    H.down = true;
  }
  H.pinch = true;
};

export const releaseButton = (H, b) => {
  H.held.delete(b);
  H.pinch = H.held.size > 0;
};

export const releaseAllButtons = H => {
  H.held.clear();
  H.pinch = false;
};

export const palmUp = h => h.cup && !h.turned; // held out for the owl, so not pointing at anything
export const isController = h => h.src && !h.src.hand && !h.flat;

export const hasTrackedHands = () => hands.some(h => h.src && !h.flat);

// bare: playing without controllers
export const hasBareHands = () => hands.some(h => h.src?.hand);

export const headPos = vec(0, 0.3, 0.65);
export const headWorld = vec();
export const headDir = vec();

// gaze = where the player looks, in game space
export const gaze = vec(0, 0, -1);

export const gapTo = (h, p) => (h.flat ? new THREE.Ray(h.origin, h.dir).distanceToPoint(p) : h.pos.distanceTo(p));

// a fresh pinch also counts from where the hand was just before it closed
export const grabGap = (h, p) =>
  Math.min(
    gapTo(h, p),
    ...(h.down && !h.flat ? h.speeds.filter(s => game.clock - s[0] < 0.06).map(s => s[2].distanceTo(p)) : []),
  );

export const activeHands = () => hands.filter(h => h.active);
