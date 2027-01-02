// The stump and the nest.

import * as THREE from 'three';
import { pick, rand } from '../helpers.js';
import { root } from '../scene.js';
import { fuse, mat, mesh } from '../shapes.js';
import { grain, ridged, roll, tile } from './textures.js';
import { softShade } from './shades.js';

export const NEST_BOTTOM = -0.0125; // how high it is, compared with the place where the owl stops
export const stump = new THREE.Group();
root.add(stump);

// the roots end just inside the circle that the owl flies around, see animateOwl
const trunk = mesh(
  ridged(0.15, 0.188, 17, 0.0125, 14, 0.035, [0x46302a, 0x6d4c3d, 0x8a644e]),
  mat(0xffffff, { vertexColors: true, map: grain(90, 2, 1.7) }),
  stump,
);

const stumpTop = new THREE.Group();
stump.add(stumpTop);
mesh(new THREE.CylinderGeometry(0.147, 0.147, 0.012, 48), mat(0xd6ad7b), stumpTop, [0, -0.052, 0]);

// growth rings, not quite round, and a few cracks
mesh(
  new THREE.CircleGeometry(0.1465, 48),
  mat(0xffffff, {
    map: tile(x => {
      x.fillStyle = '#d6ad7b';
      x.fillRect(0, 0, 512, 512);
      x.translate(256, 256);
      x.strokeStyle = '#b98a5b';
      for (let r = 250, k = 0; r > 12; r -= roll(9, 17), k++) {
        x.beginPath();
        for (let i = 0; i < 90; i++) {
          const a = (i / 45) * Math.PI;
          const q = r * (1 + 0.018 * Math.sin(a * 3 + k * 0.35) + 0.01 * Math.sin(a * 7 + k * 0.2));
          x.lineTo(Math.cos(a) * q, Math.sin(a) * q);
        }
        x.closePath();
        x.fillStyle = ['#e0ba8a', '#d3a873', '#dbb381'][k % 3];
        x.fill();
        x.lineWidth = roll(2, 4.5);
        x.stroke();
      }
      x.fillStyle = '#a87a4e';
      for (const a of [0.5, 1.9, 2.75, 4.1, 5.3]) {
        const end = 252 - roll(35, 90);
        x.beginPath();
        [
          [-0.018, 252],
          [0, end],
          [0.018, 252],
        ].forEach(([d, r]) => x.lineTo(Math.cos(a + d) * r, Math.sin(a + d) * r));
        x.fill();
      }
    }),
  }),
  stump,
  [0, -0.0455, 0],
  [1, 1, 1],
  [-Math.PI / 2, 0, 0],
);

{
  const n = 110;
  const twigs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0035, 0.0025, 0.1, 5), mat(0xffffff), n);
  const d = new THREE.Object3D();
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 * 5;
    const t = rand(0, 1);
    d.position.set(Math.cos(a) * (0.066 + t * 0.03), -0.035 + t * 0.045, Math.sin(a) * (0.066 + t * 0.03));
    d.rotation.set(Math.PI / 2 + rand(-0.3, 0.3), 0, a + rand(-0.35, 0.35), 'XYZ');
    d.updateMatrix();
    twigs.setMatrixAt(i, d.matrix);
    twigs.setColorAt(i, c.set(pick([0x8a6242, 0xa67c52, 0x73503a, 0xc29a68])));
  }
  stump.add(twigs);

  // the bottom, from the outside in, so that it faces up. It is flat where the owl stands, and ends between the twigs
  const edge = [
    [0.075, -0.036],
    [0.072, -0.022],
    [0.068, -0.015],
    [0.062, NEST_BOTTOM],
    [0, NEST_BOTTOM],
  ];
  const shape = edge.map(([r, y]) => new THREE.Vector2(r, y));
  mesh(new THREE.LatheGeometry(shape, 36), mat(0x73503a), stumpTop);
  fuse(stumpTop);
}

// on the floor of the room, around the roots
const ground = softShade(stump, 0.62);
ground.scale.set(0.4, 1, 0.4);

export function setStumpHeight(h) {
  ground.position.y = 0.003 - h;
  trunk.scale.y = Math.max(0.1, h - 0.058);
  trunk.position.y = -0.058 - trunk.scale.y / 2;
}
