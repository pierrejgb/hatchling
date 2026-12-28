// The bell that calls the owl.

import * as THREE from 'three';
import { fuse, limb, mat, mesh, smallBall } from '../shapes.js';
import { makeButton } from '../world/buttons.js';
import { coral } from '../world/hats.js';
import { BELL_AT } from './state.js';
import { sfx } from '../sound.js';
import { twigs } from './sign-tree.js';

export const bell = (() => {
  const g = new THREE.Group();
  const cap = new THREE.Group();
  const swing = new THREE.Group();
  const clapper = new THREE.Group();
  const brass = mat(0xffc23d, { roughness: 0.3, emissive: 0x8a5200, emissiveIntensity: 0.35 });
  const hook = twigs[0].hook;
  const top = -0.034;
  hook.add(g);
  g.position.copy(BELL_AT).sub(hook.position);
  g.add(cap);
  cap.add(swing);
  swing.position.copy(g.position).negate();
  g.visible = false;
  const wall = [
    [0.004, -0.008],
    [0.016, -0.02],
    [0.02, -0.038],
    [0.027, -0.051],
    [0.031, -0.054],
    [0.0345, -0.052],
    [0.0335, -0.049],
    [0.0255, -0.039],
    [0.022, -0.025],
    [0.019, -0.011],
    [0.0125, -0.0025],
    [0.0001, 0],
  ].map(([x, y]) => new THREE.Vector2(x, y + top));
  mesh(new THREE.LatheGeometry(wall, 32), brass, swing);
  mesh(new THREE.TorusGeometry(0.0065, 0.0019, 8, 20), brass, swing, [0, top + 0.005, 0]);
  limb(swing, [0, 0, 0], [0, top + 0.01, 0], 0.0016, 0.0016, coral);
  fuse(swing);
  swing.add(clapper);
  clapper.position.set(0, top - 0.008, 0);
  mesh(smallBall, mat(0xb87c1c), clapper, [0, -0.048, 0], [0.0085, 0.0085, 0.0085]);

  // sway: seconds since it was rung
  return Object.assign(
    makeButton(g, cap, 0.062, 0.064, 0.03, {
      slop: 0.014,
      dip: 0.003,
      deep: 0.07,
      glow: k => {
        brass.emissiveIntensity = 0.35 + k;
      },
    }),
    { swing, clapper, sway: 9, quiet: true },
  );
})();

export function chimeBell() {
  bell.sway = 0;
  bell.wait = 0.6;
  sfx.bell();
}

export function animateBell(dt) {
  bell.sway += dt;
  const k = Math.exp(-1.6 * bell.sway);
  bell.swing.rotation.z = 0.5 * k * Math.sin(12 * bell.sway);
  bell.clapper.rotation.z = -0.55 * k * Math.sin(12 * bell.sway - 0.7);
}
