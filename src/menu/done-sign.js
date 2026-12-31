// The sign that ends Dress up, Fetch, Cozy Nest and the night hunt. It stands in front of the stump, between the bell and
// the Menu sign, so it is in the same place for all of them and out of the way of everything that hangs beside the nest.
// Only during the night hunt it hangs at the window, because nobody looks down at the stump then.

import * as THREE from 'three';
import { game } from '../state.js';
import { clamp, vec } from '../helpers.js';
import { onPage, root } from '../scene.js';
import { fuse, limb } from '../shapes.js';
import { firstName } from '../owl/links.js';
import { addLeaves, growBranch, wood } from '../world/branches.js';
import { gameOf } from './games.js';
import { makeSign } from './sign-tree.js';
import { drawSign } from './draw.js';
import { caption } from '../caption.js';

const DONE_AT = [0, -0.16, 0.186]; // low enough that nobody points through it at something on the other side
const DONE_TURN = [-0.5, 0, 0];
const DONE_SIZE = [0.104, 0.046];
const HIGHER = [0, 0.085, 0]; // on the page, where the picture ends just below the top of the stump
const AT_WINDOW = [-0.31, 0.315, 0.06];

const place = new THREE.Group();
root.add(place);

export const doneButton = makeSign(place, DONE_AT, DONE_TURN, DONE_SIZE, null, 0xa5dfbf, 'Done', [0x5fd08c, 0.7]);
// a beam that only sweeps over it doesn't count
doneButton.steady = 0.2;
drawSign(doneButton);

const twig = (() => {
  const g = new THREE.Group();
  const [x, y, z] = DONE_AT;
  const foot = [0.012, -0.2, 0.13];
  g.visible = false;
  place.add(g);
  limb(g, foot, [x + 0.004, y - 0.03, z - 0.012], 0.0085, 0.006, wood);
  limb(g, [x + 0.004, y - 0.03, z - 0.012], [x - 0.006, y + 0.034, z - 0.022], 0.006, 0.0035, wood);
  addLeaves(g, [
    [x - 0.014, y + 0.034, z - 0.02, 0.5],
    [x + 0.006, y + 0.037, z - 0.021, -0.6],
  ]);
  fuse(g);
  return { g, base: vec(...foot), u: 0 };
})();

let hangsAtWindow = false;

// on: there is something to end. atWindow: where it should be. It never moves while it can be seen
export function animateDoneSign(on, dt, atWindow) {
  const b = doneButton;
  if (atWindow !== hangsAtWindow && b.out > 0.02) on = false;
  else hangsAtWindow = atWindow;
  if (hangsAtWindow) {
    place.position.set(0, 0, 0);
    b.g.position.set(...AT_WINDOW);
    b.g.rotation.set(-0.2, 0.35, 0, 'YXZ');
  } else {
    place.position.set(...(onPage() ? HIGHER : [0, 0, 0]));
    b.g.position.set(...DONE_AT);
    b.g.rotation.set(...DONE_TURN, 'YXZ');
  }
  twig.u += ((on && !hangsAtWindow ? 1 : 0) - twig.u) * (1 - Math.exp(-7 * dt));
  growBranch(twig, twig.u);
  b.out = clamp(b.out + (on && (twig.u > 0.6 || hangsAtWindow) ? 5 : -8) * dt, 0, 1);
  b.g.visible = b.out > 0.02;
  b.g.scale.setScalar(Math.max(0.001, b.out * (1 + 0.12 * Math.sin(Math.PI * b.out)) * (1 + b.lit * 0.1)));
  if (on) return;

  // a press that isn't over yet comes to nothing
  b.going = 0;
  b.wait = 0.4;
  b.ahead.clear();
}

// what it does right now
export const doneText = () => gameOf(game.activity)?.done?.(firstName()) ?? '';

// The caption while somebody points at it. Returns false when nobody does. dots, of: see caption()
export function sayDone(dots = 5, of = 5) {
  if (!doneButton.hot || doneButton.out < 0.8) return false;
  caption('Done?', doneText(), dots, of);
  return true;
}
