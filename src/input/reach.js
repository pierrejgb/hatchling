// What a hand holds, or is about to take.

import * as THREE from 'three';
import { owlPoint } from '../owl/state.js';
import { hoppers } from '../world/grasshoppers.js';
import { hats, wearer } from '../world/hats.js';
import { branchSizes } from '../world/branches.js';
import { toy } from '../world/toy-mouse.js';

export const hatIsOut = x => x.worn || (x.got && branchSizes.dress > 0.5 && x.g.scale.x > 0.5); // can be picked up

// While the owl has the toy, a hand near its beak wants the toy. Petting still works on its head and back, or after a
// while.
export const nearToy = h => toy.mode === 'beak' && !h.flat && h.pos.distanceTo(toy.g.position) < 0.13;

// Picking up a hat and putting it on the owl. It goes on by itself when it gets close; letting go anywhere else sends
// it back to the branch.
export const isCarrying = h => toy.by === h || hats.some(x => x.by === h) || hoppers.some(b => b.by === h);

// probably reaching for a hat or the toy
export const nearThing = h =>
  hats.some(x => !x.worn && hatIsOut(x) && h.pos.distanceTo(x.g.position) < 0.13) ||
  (toy.mode === 'home' && branchSizes.fetch > 0.5 && h.pos.distanceTo(toy.g.position) < 0.13);

export const aimsAtThing = h => {
  const r = new THREE.Ray(h.origin, h.dir);
  return (
    hats.some(x => !x.worn && hatIsOut(x) && r.distanceToPoint(holdingSpot(x)) < 0.05) ||
    (toy.mode === 'home' && branchSizes.fetch > 0.5 && r.distanceToPoint(toy.g.position) < 0.05)
  );
};

export const wearingSpot = x => owlPoint(wearer(x), x.spot);
// where to take hold
export const holdingSpot = x =>
  x.worn ? owlPoint(wearer(x), x.spot.clone().add(x.hold)) : x.g.position.clone().add(x.grip);
