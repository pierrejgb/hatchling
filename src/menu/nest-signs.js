// The signs of Cozy Nest: what to change, Back and leaving something out on a branch on each side of the nest. Two take
// turns where the bell hangs in between games: the one that empties the nest, and the one that lets the owl do the
// placing. Done is the same sign as in Dress up and Fetch, see done-sign.js.

import * as THREE from 'three';
import { clamp, vec } from '../helpers.js';
import { root } from '../scene.js';
import { fuse } from '../shapes.js';
import { addLeaves, buildTwig, growBranch } from '../world/branches.js';
import { layerOf, nest, NEST_LAYERS, nestIsPlain, nowIn } from '../world/nest-catalog.js';
import { makeHangingSign, makeSign, placeOnBranch, SIGN_SIZE } from './sign-tree.js';
import { drawSign } from './draw.js';
import { doneButton } from './done-sign.js';

const board = new THREE.Group();
root.add(board);

const nestSign = (side, row, color, title) =>
  makeSign(board, ...placeOnBranch(side, row), SIGN_SIZE, null, color, title);
const [rimSign, beddingSign, trimSign] = [
  [-1, 0, 0xe3cba4],
  [-1, 1, 0xcfe0a6],
  [1, 0, 0xf7c9d4],
].map(([side, row, color], i) => nestSign(side, row, color, NEST_LAYERS[i].change));
export const changeSigns = { rim: rimSign, bedding: beddingSign, trim: trimSign };
export const backSign = nestSign(-1, 0, 0xf1e2d0, 'Back');
export const helpSign = makeHangingSign(0, null, 0xf6dd9a, 'Let the owl help');
// this layer stays empty, and so does the whole nest
export const noneSign = nestSign(-1, 1, 0xf1e2d0, 'No rim');
export const plainSign = makeHangingSign(0, null, 0xf1e2d0, 'Plain nest');
export const HANGING = [helpSign, plainSign];
export const nestSigns = [rimSign, beddingSign, trimSign, backSign, noneSign, helpSign, plainSign];
nestSigns.forEach(b => {
  b.rivals = nestSigns;
});

const sideBranches = [-1, 1].map(s => {
  const g = new THREE.Group();
  board.add(g);
  const at = [
    [0.12, -0.12, 0.05],
    [0.17, -0.05, 0.04],
    [0.21, 0.04, 0.005],
    [0.215, 0.13, -0.012],
    [0.235, 0.225, -0.02],
  ].map(([x, y, z]) => [s * x, y, z]);
  buildTwig(g, at, 0.0115);
  addLeaves(g, [
    [s * 0.245, 0.23, -0.014, s * 0.5],
    [s * 0.132, 0.16, -0.008, s * 0.5],
    [s * 0.2, 0.0, 0.028, -s * 0.5],
  ]);
  fuse(g);
  return { g, base: vec(...at[0]), u: 0, s };
});

// what is in the nest now stands under the name of each layer. layer: the one that is being chosen
export function nameNestSigns(layer) {
  for (const id in changeSigns) changeSigns[id].sub = nowIn(id).title;
  if (layer) noneSign.title = 'No ' + layerOf(layer).word;
  plainSign.title = nestIsPlain() ? 'Put it back' : 'Plain nest';
  const help = nest.assisted ? 'Place by hand' : 'Let the owl help';
  helpSign.title = help;
  nestSigns.forEach(drawSign);
}

// out: the signs that should be there
export function animateNestSigns(out, dt) {
  sideBranches.forEach(b => {
    const on = out.some(x => !HANGING.includes(x) && Math.sign(x.g.position.x) === b.s);
    b.u += ((on ? 1 : 0) - b.u) * (1 - Math.exp(-7 * dt));
    growBranch(b, b.u);
  });
  nestSigns.forEach(b => {
    b.out = clamp(b.out + (out.includes(b) ? 5 : -8) * dt, 0, 1);
    b.g.visible = b.out > 0.02;
    b.g.scale.setScalar(Math.max(0.001, b.out * (1 + 0.12 * Math.sin(Math.PI * b.out)) * (1 + b.lit * 0.08)));
  });
}

// a press that isn't over yet comes to nothing
export function forgetNestPress(wait = 0) {
  [...nestSigns, doneButton].forEach(b => {
    b.going = 0;
    b.wait = Math.max(b.wait, wait);
    b.ahead.clear();
  });
}
