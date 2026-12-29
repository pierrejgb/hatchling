// Branches that grow out of the stump for the activity that needs them.

import * as THREE from 'three';
import { vec } from '../helpers.js';
import { root } from '../scene.js';
import { ball, fuse, limb, mat, mesh, smallBall } from '../shapes.js';
import { hats, leafGreen } from './hats.js';

// Branches grow out of the stump for the activity that needs them, or for the menu, so only one thing is out at a time.
export const branchSizes = { dress: 0, fetch: 0 };
export const gameBranches = [];

const makeBranch = (id, ...base) => {
  const g = new THREE.Group();
  g.visible = false;
  root.add(g);
  gameBranches.push({ g, id, base: vec(...base) });
  return g;
};

// s: 0 not there, 1 grown
export const growBranch = ({ g, base }, s) => {
  g.visible = s > 0.02;
  g.scale.setScalar(Math.max(0.001, s));
  g.position.copy(base).multiplyScalar(1 - s);
};

export const wood = mat(0x7a553f);

export const buildTwig = (g, path, thick) =>
  path.slice(1).forEach((p, i) => {
    limb(g, path[i], p, thick - i * 0.002, thick - 0.002 - i * 0.002, wood);
    mesh(
      ball,
      wood,
      g,
      p,
      [1, 1, 1].map(() => thick - 0.002 - i * 0.002),
    );
  });

// from a branch to what hangs at its end
const bentTwig = (g, from, bend, to) => {
  limb(g, from, bend, 0.0055, 0.0045, wood);
  limb(g, bend, to, 0.0045, 0.0032, wood);
  mesh(ball, wood, g, bend, [0.0046, 0.0046, 0.0046]);
};

export const addLeaves = (g, list) =>
  list.forEach(([x, y, z, r]) => mesh(smallBall, leafGreen, g, [x, y, z], [0.013, 0.003, 0.007], [0.5, 0, r]));

{
  const left = [
    [-0.12, -0.12, 0.05],
    [-0.19, -0.055, 0.07],
    [-0.235, 0.04, 0.045],
    [-0.245, 0.13, 0.01],
    [-0.25, 0.212, -0.01],
  ];
  const right = [
    [0.12, -0.12, 0.05],
    [0.2, -0.055, 0.055],
    [0.24, 0.025, 0.035],
    [0.25, 0.11, 0.005],
    [0.25, 0.2, -0.015],
  ];
  const a = makeBranch('dress', ...left[0]);
  const b = makeBranch('dress', ...right[0]);
  const c = makeBranch('fetch', ...right[0]);
  buildTwig(a, left, 0.011);
  limb(a, left[1], [-0.185, 0.028, 0.13], 0.006, 0.0035, wood);
  limb(a, left[2], [-0.262, 0.064, 0.085], 0.005, 0.0035, wood);
  limb(a, left[2], [-0.215, 0.138, 0.03], 0.005, 0.003, wood);
  bentTwig(a, left[3], [-0.322, 0.155, -0.012], [-0.385, 0.189, 0.02]);
  bentTwig(a, left[4], [-0.282, 0.252, -0.04], [-0.33, 0.283, -0.013]);
  bentTwig(a, left[1], [-0.305, -0.048, 0.072], [-0.39, 0.003, 0.073]);
  addLeaves(a, [
    [-0.334, 0.166, -0.008, -0.5],
    [-0.294, 0.263, -0.034, 0.6],
    [-0.317, -0.041, 0.076, 0.5],
    [-0.2, -0.005, 0.055, 0.6],
    [-0.257, 0.11, 0.02, -0.8],
    [-0.234, 0.172, 0.005, 0.5],
  ]);
  buildTwig(b, right, 0.011);
  limb(b, right[2], [0.275, 0.052, 0.09], 0.005, 0.0035, wood);
  bentTwig(b, right[3], [0.312, 0.17, -0.02], [0.355, 0.216, -0.009]);
  bentTwig(b, right[3], [0.3, 0.215, -0.066], [0.32, 0.308, -0.013]);
  bentTwig(b, right[1], [0.305, -0.035, 0.055], [0.395, 0.023, 0.055]);
  addLeaves(b, [
    [0.324, 0.186, -0.014, 0.6],
    [0.306, 0.236, -0.056, -0.5],
    [0.317, -0.024, 0.06, -0.5],
    [0.212, -0.02, 0.055, -0.6],
    [0.262, 0.075, 0.018, 0.7],
    [0.238, 0.16, -0.002, -0.5],
  ]);

  // the toy mouse's shelf
  buildTwig(c, [right[0], [0.21, -0.03, 0.075], [0.238, 0.075, 0.015], [0.215, 0.166, -0.01]], 0.01);
  mesh(new THREE.CylinderGeometry(0.034, 0.031, 0.006, 24), wood, c, [0.215, 0.169, -0.01]);
  mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.001, 24), mat(0xd6ad7b), c, [0.215, 0.1724, -0.01]);
  addLeaves(c, [
    [0.236, 0.02, 0.05, -0.6],
    [0.244, 0.11, 0.004, 0.6],
  ]);
  [a, b, c].forEach(fuse);
  const twigs = {
    'graduation cap': [
      [0.249, 0.1, 0.009],
      [0.305, 0.112, 0.025],
    ],
    'detective hat': [
      [-0.226, 0.018, 0.05],
      [-0.302, 0.04, 0.062],
    ],
    crown: [
      [0.243, 0.05, 0.028],
      [0.212, 0.085, 0.052],
    ],
  };

  // a twig that grows once the hat is earned
  hats
    .filter(x => x.prize)
    .forEach(x => {
      const [from, bend] = twigs[x.title];
      const to = x.home
        .clone()
        .add(vec(0, 0.004, 0))
        .toArray();
      const at = p => p.map((v, i) => v - from[i]);
      x.twig = new THREE.Group();
      x.twig.visible = false;
      x.twig.position.set(...from);
      root.add(x.twig);
      limb(x.twig, at(from), at(bend), 0.0055, 0.0045, wood);
      limb(x.twig, at(bend), at(to), 0.0045, 0.0035, wood);
      mesh(ball, wood, x.twig, at(bend), [0.0046, 0.0046, 0.0046]);
      mesh(
        ball,
        leafGreen,
        x.twig,
        at([bend[0] + 0.01 * Math.sign(to[0]), bend[1] + 0.004, bend[2] + 0.004]),
        [0.012, 0.003, 0.0065],
        [0.4, 0, to[0] > 0 ? 0.5 : -0.4],
      );
      fuse(x.twig);
    });
}
