// The tree with signs that grows beside the owl.

import * as THREE from 'three';
import { vec } from '../helpers.js';
import { root } from '../scene.js';
import { fuse, limb, mat, mesh, sheet, slab } from '../shapes.js';
import { makeButton } from '../world/buttons.js';
import { cloth } from '../world/hats.js';
import { addLeaves, buildTwig, wood } from '../world/branches.js';
import { gameOf, GAMES } from './games.js';

// turns, so that it also grows toward a player who stands behind the nest
export const menuTree = new THREE.Group();
root.add(menuTree);
menuTree.visible = false;
export const SIGN_SIZE = [0.168, 0.062];
const HANGING_SIZE = [0.116, 0.046]; // signs on the branches, and the two that hang from twigs

const edgeMat = mat(0xfff0cf);

// a painted board that can be pressed. shine, bright: how it lights up when it is pointed at
export function makeSign(parent, p, turn, [w, h], game, color, title = game.title, [shine, bright] = [0xffa63d, 1]) {
  const g = new THREE.Group();
  const cap = new THREE.Group();
  const face = mat(color, { roughness: 0.55, emissive: shine, emissiveIntensity: 0 });
  g.position.set(...p);
  g.rotation.set(...turn, 'YXZ');
  parent.add(g);
  g.add(cap);
  g.visible = false;
  mesh(slab(w + 0.006, h + 0.006, 0.006, 0.013, 0.0015), wood, g, [0, 0, -0.006]);
  mesh(slab(w, h, 0.008, 0.01, 0.0015), face, cap);
  return Object.assign(
    makeButton(g, cap, w, h, 0.008, {
      slop: 0.005,
      dip: 0.005,
      deep: 0.05,
      glow: k => {
        face.emissiveIntensity = k * bright;
      },
    }),
    { game, title, label: sheet(w, h, cap, [0, 0, 0.0084], 640) },
  );
}

// A light edge that comes out from behind a sign. The Menu sign has it while the menu is open, and the sign of a game while
// that is being played. The dark rim around it keeps it clear in front of something light.
function lightEdge(sign, [w, h]) {
  const edge = new THREE.Group();
  mesh(slab(w + 0.013, h + 0.013, 0.0066, 0.0165, 0.0015), wood, edge, [0, 0, -0.0056]);
  mesh(slab(w + 0.0085, h + 0.0085, 0.0072, 0.0145, 0.0015), edgeMat, edge, [0, 0, -0.0052]);
  edge.visible = false;
  sign.g.add(edge);
  sign.edge = edge;
}

// where a sign goes, and how it is turned. Three rows from the top down, and a fourth one above them
const ROWS = [
  { down: 0, tilt: 0.03 },
  { down: 1, tilt: -0.025 },
  { down: 2, tilt: 0.02 },
  { down: -1, tilt: -0.02 },
];
export const placeOnBranch = (s, i) => {
  const { down, tilt } = ROWS[i];
  return [
    [s * 0.232, 0.195 - down * 0.076, 0.028 + down * 0.014],
    [-0.22 - down * 0.07, -s * 0.3, s * tilt],
  ];
};

export const [branches, twigs] = [
  [
    [0.12, -0.12, 0.05],
    [0.17, -0.07, 0.06],
    [0.2, -0.02, 0.03],
    [0.225, 0.06, 0.005],
    [0.215, 0.15, -0.01],
    [0.235, 0.235, -0.02],
  ],
  [
    [0.12, -0.12, 0.05],
    [0.155, -0.072, 0.065],
    [0.195, -0.047, 0.076],
    [0.246, -0.038, 0.076],
  ],
].map((path, k) =>
  [-1, 1].map(s => {
    const g = new THREE.Group();
    const at = path.map(([x, y, z]) => [s * x, y, z]);
    menuTree.add(g);
    buildTwig(g, at, k ? 0.0092 : 0.0125);
    addLeaves(
      g,
      (k
        ? [
            [0.255, -0.032, 0.077, 0.6],
            [0.176, -0.049, 0.078, 0.6],
          ]
        : [
            [0.19, -0.03, 0.055, -0.6],
            [0.247, 0.236, -0.016, 0.5],
            [0.222, 0.247, -0.018, -0.7],
            [0.137, 0.15, 0.004, 0.4],
            [0.33, 0.112, 0.02, -0.4],
            [0.142, 0.03, 0.03, 0.5],
          ]
      ).map(([x, y, z, r]) => [s * x, y, z, s * r]),
    );
    if (!k && s < 0) {
      // the left one goes on to the fourth sign
      limb(g, at[5], [-0.262, 0.316, -0.032], 0.0045, 0.003, wood);
      addLeaves(g, [
        [-0.272, 0.32, -0.03, -0.5],
        [-0.252, 0.314, -0.026, 0.7],
      ]);
    }
    if (!k) {
      [
        [at[4], [0.142, 0.144, 0.002]],
        [at[3], [0.324, 0.106, 0.016]],
        [at[2], [0.146, 0.024, 0.028]],
      ].forEach(([from, [x, y, z]]) => limb(g, from, [s * x, y, z], 0.0045, 0.0025, wood));
    }
    fuse(g);
    const hook = new THREE.Group();
    const strings = new THREE.Group();

    // two strings, and room for a sign that sways a little
    if (k) {
      g.add(hook);
      hook.add(strings);
      hook.position.set(s * 0.206, -0.045, 0.078);

      // the middle of the twig at this x, seen from the hook: the twig slopes, so each string starts at its own height
      const inTwig = x => {
        const i = Math.abs(x) < Math.abs(at[2][0]) ? 1 : 2;
        const u = (x - at[i][0]) / (at[i + 1][0] - at[i][0]);
        return at[i].map((v, j) => v + (at[i + 1][j] - v) * u - hook.position.getComponent(j));
      };
      [-1, 1].forEach(e =>
        limb(
          strings,
          inTwig(hook.position.x + e * 0.032),
          [e * 0.031, -0.049, 0.008 + e * s * 0.0077],
          0.0011,
          0.0011,
          cloth,
        ),
      );
    }
    return { g, hook, strings, base: vec(...at[0]) };
  }),
);

export const makeHangingSign = (k, ...a) =>
  makeSign(twigs[k].hook, [0, -0.069, 0.018], [-0.45, k ? -0.25 : 0.25, 0], HANGING_SIZE, ...a);
export const signs = GAMES.map(x =>
  x.at ? makeSign(menuTree, ...placeOnBranch(...x.at), SIGN_SIZE, x, x.color) : makeHangingSign(0, x, x.color),
);
// The question about a new egg. "Keep Biscuit" hangs where "New egg" was, so pressing twice by accident never says
// goodbye to an owl.
export const sureSign = makeSign(menuTree, ...placeOnBranch(-1, 2), SIGN_SIZE, gameOf('egg'), 0xf2a18c);
export const keepSign = makeHangingSign(0, null, 0xa5dfbf, 'Keep');
// It always says Menu, and has a light edge while the menu is open. It stays dark enough for its white letters, also when
// it lights up.
export const menuSign = makeHangingSign(1, null, 0x1c5f5a, 'Menu', [0x4fd0b0, 0.2]);
lightEdge(menuSign, HANGING_SIZE);
signs.filter(b => b.game.at).forEach(b => lightEdge(b, SIGN_SIZE));

// This one hangs in its place while the egg is waiting.
export const skipSign = makeHangingSign(1, null, 0xa5dfbf, 'Played before?');
menuSign.slop = 0.014;
menuSign.deep = 0.07;
// a beam that only sweeps over these doesn't count, so nobody skips the beginning or loses an owl by accident
skipSign.steady = sureSign.steady = 0.4;
// and a finger that is there already has to come again
sureSign.fresh = keepSign.fresh = true;

signs.forEach(b => {
  b.rivals = signs;
});

sureSign.rivals = keepSign.rivals = [sureSign, keepSign];
