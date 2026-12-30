// The ladybug that visits a finished nest now and then. It is only something to look at.

import * as THREE from 'three';
import { smooth, vec } from '../helpers.js';
import { root } from '../scene.js';
import { bead, fuse, limb, mat, mesh, tinyBead } from '../shapes.js';
import { stump } from './nest.js';
import { black } from '../owl/paint.js';
import { cloth } from './hats.js';
import { nest } from './nest-catalog.js';
import { onCircle } from './nest-shapes.js';
import { nestHeight } from './nest-layers.js';

const shell = mat(0xe02b20);
export const ladybug = new THREE.Group();
root.add(ladybug);
ladybug.visible = false;

// +z is its head, and 0 is between its feet
mesh(bead, shell, ladybug, [0, 0.0042, -0.001], [0.0072, 0.0062, 0.0085]);
mesh(tinyBead, black, ladybug, [0, 0.0036, 0.0074], [0.0046, 0.0038, 0.0036]);
mesh(bead, black, ladybug, [0, 0.0045, -0.0012], [0.0005, 0.0062, 0.0084]);
[-1, 1].forEach(s => {
  [
    [0.0036, 0.0092, 0.003],
    [0.0046, 0.0082, -0.0028],
    [0.0022, 0.009, -0.0058],
  ].forEach(([x, y, z]) => mesh(tinyBead, black, ladybug, [s * x, y, z], [0.0017, 0.0011, 0.0017], [0, 0, -s * 0.5]));
  mesh(tinyBead, cloth, ladybug, [s * 0.003, 0.0052, 0.0094], [0.0011, 0.0011, 0.0009]);
  limb(ladybug, [s * 0.001, 0.0055, 0.0095], [s * 0.004, 0.0085, 0.0135], 0.0005, 0.0004, black, 4);
  [-0.004, 0, 0.004].forEach(z =>
    limb(ladybug, [s * 0.004, 0.002, z], [s * 0.0092, 0, z * 1.4], 0.0007, 0.0005, black, 4),
  );
});
fuse(ladybug);

// It climbs up from outside, walks along the rim and goes in behind the bedding. Both sides are clear of the decorations
// in front: 1 on the right, -1 on the left
const STOPS = 13;
const WAYS = { 1: [1.2, 0.5], [-1]: [-1.75, -1.15] };
const plan = { key: '', spots: [], path: null };

const STEEP = 0.006; // the most it climbs or drops between two of them: it is longer than the gaps, so it walks across

// The way for this nest, or null while it isn't known yet. Looking up how high the rim is takes a moment, so every call
// does only one place
export function ladybugPath(side) {
  const key = [side, nest.rim, nest.bedding].join();
  if (plan.key !== key) Object.assign(plan, { key, spots: [], path: null });
  if (!plan.path) plan.spots.push(measureSpot(side, plan.spots.length / (STOPS - 1)));
  if (!plan.path && plan.spots.length === STOPS) plan.path = pathOver(plan.spots);
  return plan.path;
}

function measureSpot(side, u) {
  const [from, to] = WAYS[side];
  const a = from + (to - from) * u;
  const r = 0.104 + 0.018 * (1 - smooth(u, 0, 0.16)) - 0.036 * smooth(u, 0.84, 1);
  const [x, , z] = onCircle(a, r);

  // on the highest thing under its feet, so it can be seen and doesn't sink into a gap
  const twigs = stump.children.filter(o => o.isInstancedMesh);
  const y = Math.max(...[-0.009, -0.004, 0, 0.004, 0.009].map(d => nestHeight(x * (1 + d / r), z * (1 + d / r), twigs)));
  return { x, y, z, u };
}

function pathOver(spots) {
  const heights = spots.map((_, i) => Math.max(...spots.map((s, j) => s.y - STEEP * Math.abs(i - j))));
  const level = i => heights[Math.min(STOPS - 1, Math.max(0, i))];
  return new THREE.CatmullRomCurve3(
    spots.map(({ x, z, u }, i) => {
      const even = Math.max(level(i), (level(i - 1) + 2 * level(i) + level(i + 1)) / 4);
      return vec(x, even - 0.045 * (1 - smooth(u, 0, 0.13)) - 0.03 * smooth(u, 0.87, 1), z);
    }),
  );
}

const basis = new THREE.Matrix4();
export function placeLadybug(path, u, size = 1) {
  const at = path.getPoint(u);
  const ahead = path.getTangent(Math.min(1, u + 0.001));
  const out = vec(at.x, 0, at.z).normalize().multiplyScalar(0.35);
  const up = vec(0, 1, 0).add(out).addScaledVector(ahead, -ahead.y).normalize();
  const side = up.clone().cross(ahead).normalize();
  basis.makeBasis(side, ahead.clone().cross(side), ahead);
  ladybug.quaternion.setFromRotationMatrix(basis);
  ladybug.position.copy(at);
  ladybug.scale.setScalar(Math.max(0.001, size));
}
