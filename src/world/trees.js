// The trees for hide and seek.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FIRST_TREES } from '../settings.js';
import { game } from '../state.js';
import { clamp, pick, vec } from '../helpers.js';
import { renderer, root } from '../scene.js';
import { mat, mesh, softBall } from '../shapes.js';
import { grain, ridged, roll, tile } from './textures.js';
import { headPos } from '../input/hands.js';
import { sfx } from '../sound.js';
import { markStand } from '../headset/place-nest.js';

// The owl sits behind the low front leaves: up = its face peeks out, ducked = hidden.
const crownShape = mergeGeometries(
  [
    [-0.17, 0.08, 0, 0.12],
    [0.17, 0.08, 0, 0.12],
    [0, 0.14, -0.16, 0.15],
    [-0.11, 0.25, -0.08, 0.11],
    [0.11, 0.25, -0.08, 0.11],
    [0, 0.32, -0.1, 0.11],
    [0, -0.08, -0.02, 0.15],
    [-0.09, -0.01, 0.13, 0.095],
    [0.09, -0.01, 0.13, 0.095],
    [0, -0.03, 0.15, 0.1],
    [-0.17, -0.05, 0.07, 0.09],
    [0.17, -0.05, 0.07, 0.09],
  ].map(([x, y, z, r], k) => {
    // the last five are the front, and lighter
    const g = softBall.clone();
    const p = g.attributes.position;
    const c = new THREE.Color(k > 6 ? 0x86c763 : 0x68ac57);
    const du = roll(0, 1);
    const dv = roll(0, 1);

    // the pattern is wrapped around from the front, where the player is, so it is only squeezed together at the back
    for (let i = 0; i < p.count; i++) {
      const [a, b, front] = [p.getX(i), p.getY(i), p.getZ(i)];
      const s = (Math.acos(clamp(front, -1, 1)) * r) / 0.34 / (Math.hypot(a, b) || 1);
      g.attributes.uv.setXY(i, du + a * s, dv + b * s);
    }
    g.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(Array.from({ length: p.count }, () => [c.r, c.g, c.b]).flat(), 3),
    );
    return g.scale(r, r, r).translate(x, y, z);
  }),
);

// rows of leaves that overlap, like the feathers on the owl's chest
const crownMat = mat(0xffffff, {
  vertexColors: true,
  map: tile((x, round) => {
    const all = [];
    for (let row = 11; row >= 0; row--) {
      for (let i = 0; i < 9; i++) {
        all.push([
          ((i + (row % 2) / 2 + roll(-0.16, 0.16)) * 512) / 9,
          ((row + roll(-0.15, 0.15)) * 512) / 12,
          roll(-0.28, 0.28),
          roll(35, 44),
          ['#e6eed8', '#f4f8e6', '#dbe6cd', '#ffffff'][Math.floor(roll(0, 4))],
        ]);
      }
    }
    x.fillStyle = '#c9d6bd';
    x.fillRect(0, 0, 512, 512);
    x.lineWidth = 3;
    x.strokeStyle = '#bccbad';
    for (const [a, b, turn, s, color] of all) {
      round(() => {
        x.translate(a, b);
        x.rotate(turn);
        x.beginPath();
        x.moveTo(0, -s);
        x.quadraticCurveTo(s * 0.95, 0, 0, s);
        x.quadraticCurveTo(-s * 0.95, 0, 0, -s);
        x.fillStyle = color;
        x.fill();
        x.stroke();
      });
    }
  }),
});

const stemShape = ridged(0.03, 0.045, 7, 0.006, 12, 0.012, [0x53382d, 0x7a553f, 0x97705a]);
const stemMat = mat(0xffffff, { vertexColors: true, map: grain(60, 1, 1.5) });

// three the first time, all five when it is played again
export const trees = [0, 1, 2, 3, 4].map(i => {
  const g = new THREE.Group();
  const crown = new THREE.Group();
  g.add(crown);
  g.visible = false;
  root.add(g);
  mesh(crownShape, crownMat, crown);

  // turned, so that no two show the same side
  const stem = mesh(stemShape, stemMat, g, [0, 0, 0], [1, 1, 1], [0, i * 1.3, 0]);
  return { g, crown, stem, at: vec(), dir: vec(), size: 0, sizeTo: 0, shake: 0 };
});

export function plantTrees() {
  const xr = renderer.xr.isPresenting;
  markStand();
  const side = pick([-1, 1]);
  const k = xr ? 1 : 0.6;

  // [angle from straight ahead, height from the eyes]: a short turn, a big turn the other way, then up. All reachable
  // from a chair.
  const spots = xr
    ? [
        [0.95 * side, -0.25],
        [-1.35 * side, -0.2],
        [0.3 * side, 0.38],
        [-0.62 * side, 0.12],
        [1.75 * side, 0.2],
      ]
    : [
        [-0.22, 0.1, -0.12],
        [0.22, 0.1, -0.12],
        [0, 0.13, -0.32],
        [-0.4, 0.27, -0.6],
        [0.4, 0.27, -0.6],
      ];
  trees.slice(0, game.grown ? trees.length : FIRST_TREES).forEach((t, i) => {
    const [a, y, z] = spots[i];
    if (xr) {
      t.dir.set(Math.sin(a), 0, -Math.cos(a));
      t.at.copy(headPos).addScaledVector(t.dir, 1.3);
      t.at.y = Math.min(headPos.y + y, 2.1 - root.position.y);
    } else {
      t.dir.set(0, 0, -1);
      t.at.set(a, y, z);
    }
    t.g.position.copy(t.at);
    t.g.rotation.y = xr ? Math.atan2(-t.dir.x, -t.dir.z) : 0;
    t.k = k;
    t.size = 0;
    t.sizeTo = 1;
    t.shake = 0;
    const tall = Math.max(0.05, (t.at.y + root.position.y) / k - 0.12);
    t.stem.scale.y = tall;
    t.stem.position.y = -0.12 - tall / 2;
  });
}

export function animateTrees(dt) {
  trees.forEach((t, i) => {
    t.size += (t.sizeTo - t.size) * (1 - Math.exp(-4 * dt));
    t.g.visible = t.size > 0.02;
    t.g.scale.setScalar(t.k * t.size || 0.001);
    t.shake = Math.max(0, t.shake - dt * 1.6);
    t.crown.rotation.z = Math.sin(game.clock * 1.1 + i * 2) * 0.012 + Math.sin(game.clock * 26) * 0.06 * t.shake;
  });
}

export const rustle = (t, much = 1) => {
  if (t.shake < 0.2) {
    t.shake = much;
    sfx.rustle(t.at);
  }
};
