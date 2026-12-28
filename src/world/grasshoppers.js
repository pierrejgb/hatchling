// Grasshoppers.

import * as THREE from 'three';
import { HOPPERS } from '../settings.js';
import { game } from '../state.js';
import { vec } from '../helpers.js';
import { root } from '../scene.js';
import { ball, fuse, limb, mat, mesh } from '../shapes.js';
import { black } from '../owl/paint.js';

export const hoppers = [];
const hopGreen = mat(0xa9cf3f, { roughness: 0.5 });
const hopDark = mat(0x6d9427, { roughness: 0.5 });
const hopTan = mat(0xd3bf6a);

const hopperHome = [vec(-0.15, 0.03, 0.15), vec(0.15, 0.03, 0.15), vec(-0.15, 0.13, 0.12), vec(0.15, 0.13, 0.12)];

for (let i = 0; i < HOPPERS; i++) {
  const g = new THREE.Group();
  root.add(g);
  const leaf = mesh(ball, mat(0x6fae5c), g, [0, -0.013, 0], [0.046, 0.002, 0.021]);
  const bug = new THREE.Group();
  g.add(bug);

  // +x is the front; it faces the owl and a little toward the player
  bug.rotation.y = i % 2 ? Math.PI + 0.4 : -0.4;
  mesh(ball, hopGreen, bug, [-0.008, 0, 0], [0.027, 0.0068, 0.0065], [0, 0, -0.1]);
  mesh(ball, hopDark, bug, [-0.012, 0.0045, 0], [0.027, 0.0042, 0.0058], [0, 0, -0.08]);
  mesh(ball, hopGreen, bug, [0.015, 0.001, 0], [0.0085, 0.0085, 0.0075]);
  mesh(ball, hopGreen, bug, [0.0245, 0.0005, 0], [0.0062, 0.0088, 0.0062], [0, 0, 0.2]);
  const feelers = [];
  const legs = [];
  [-1, 1].forEach(z => {
    mesh(ball, black, bug, [0.0262, 0.0045, z * 0.0048], [0.0022, 0.003, 0.0017]);
    const f = new THREE.Group();
    f.position.set(0.027, 0.008, z * 0.002);
    bug.add(f);
    feelers.push(f);
    limb(f, [0, 0, 0], [0.017, 0.013, z * 0.007], 0.0007, 0.0004, hopTan);
    const l = new THREE.Group();
    l.position.set(0.002, -0.001, z * 0.007);
    bug.add(l);

    // big jumping leg, hinged at the hip
    legs.push(l);
    limb(l, [0, 0, 0], [-0.021, 0.018, z * 0.0055], 0.0036, 0.0016, hopGreen);
    limb(l, [-0.021, 0.018, z * 0.0055], [-0.027, -0.011, z * 0.0075], 0.0013, 0.0009, hopDark);
    limb(l, [-0.027, -0.011, z * 0.0075], [-0.019, -0.0115, z * 0.0085], 0.0009, 0.0007, hopDark);
    [
      [0.012, 0.018],
      [0.005, 0.001],
    ].forEach(([x, foot]) => {
      limb(bug, [x, -0.003, z * 0.005], [foot + 0.002, 0.001, z * 0.0125], 0.0011, 0.0009, hopDark);
      limb(bug, [foot + 0.002, 0.001, z * 0.0125], [foot + 0.004, -0.0125, z * 0.015], 0.0009, 0.0006, hopDark);
    });
  });
  [bug, ...legs].forEach(fuse);
  hoppers.push({ g, leaf, bug, feelers, legs, home: hopperHome[i % 4], eaten: false, by: null });
}

// twitches and does a little hop now and then; kicks gently once picked up
export function fidget(b, i) {
  const t = game.clock + i * 1.3;
  const up = Math.max(0, Math.sin(((t % 3.2) / 0.35) * Math.PI)) * (t % 3.2 < 0.35 ? 1 : 0);
  b.leaf.visible = !b.by;
  b.bug.position.y = b.by ? 0 : up * 0.014;
  b.feelers.forEach((f, k) => {
    f.rotation.z = Math.sin(t * 5 + k * 1.7) * 0.18;
    f.rotation.y = Math.sin(t * 3.1 + k * 2.4) * 0.15;
  });
  b.legs.forEach((l, k) => {
    l.rotation.z = b.by ? 0.2 + Math.sin(game.clock * 11 + k * Math.PI) * 0.22 : up * 0.35;
  });
}
