// Stars, sparks and the ring that shows where to reach.

import * as THREE from 'three';
import { game } from '../state.js';
import { pick, rand, vec } from '../helpers.js';
import { gentle, root } from '../scene.js';
import { mat, mesh } from '../shapes.js';

const starShape = new THREE.Shape();

for (let i = 0; i < 10; i++) {
  const a = (i * Math.PI) / 5 + Math.PI / 2;
  const r = i % 2 ? 0.017 : 0.038;
  starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
}

export const starGeo = new THREE.ExtrudeGeometry(starShape, {
  depth: 0.008,
  bevelEnabled: true,
  bevelSize: 0.004,
  bevelThickness: 0.004,
  bevelSegments: 2,
});

starGeo.center();
export const starMat = mat(0xffd95a, { emissive: 0xffb000, emissiveIntensity: 0.7, roughness: 0.3 });

const SPARKS = 160;

export const sparks = new THREE.InstancedMesh(
  new THREE.OctahedronGeometry(0.005),
  new THREE.MeshBasicMaterial({ color: 0xffffff }),
  SPARKS,
);

sparks.frustumCulled = false;
root.add(sparks);
const sparkList = Array.from({ length: SPARKS }, () => ({ p: vec(), v: vec(), life: 0 }));
let nextSpark = 0;
export const scratch = new THREE.Object3D();
const scratchColor = new THREE.Color();
for (let i = 0; i < SPARKS; i++) sparks.setColorAt(i, scratchColor.set(0xffffff));

export function burst(p, n, colors, speed = 0.35) {
  if (gentle()) {
    n = Math.ceil(n / 5);
    speed *= 0.5;
  }
  for (let i = 0; i < n; i++) {
    const s = sparkList[nextSpark];
    s.p.copy(p);
    s.v
      .set(rand(-1, 1), rand(-0.3, 1.3), rand(-1, 1))
      .normalize()
      .multiplyScalar(rand(0.3, 1) * speed);
    s.life = rand(0.6, 1.2);
    sparks.setColorAt(nextSpark, scratchColor.set(pick(colors)));
    nextSpark = (nextSpark + 1) % SPARKS;
  }
  sparks.instanceColor.needsUpdate = true;
}

export const GOLD = [0xffd95a, 0xfff2b8, 0xf2a65a];
export const GREEN = [0xa9cf3f, 0xdff08a];
export const PINK = [0xff9db5, 0xffd0dc];

export const ring = mesh(
  new THREE.TorusGeometry(0.05, 0.003, 8, 40),
  new THREE.MeshBasicMaterial({ color: 0xffd95a, transparent: true, opacity: 0.8 }),
  root,
);

export function animateSparks(dt) {
  sparks.visible = sparkList.some(s => s.life > 0);
  if (!sparks.visible) return;
  sparkList.forEach((s, i) => {
    s.life -= dt;
    s.v.y -= 0.35 * dt;
    s.p.addScaledVector(s.v, dt);
    scratch.position.copy(s.p);
    scratch.rotation.set(game.clock * 3 + i, game.clock * 2, 0);
    scratch.scale.setScalar(Math.max(0, Math.min(1, s.life * 2)));
    scratch.updateMatrix();
    sparks.setMatrixAt(i, scratch.matrix);
  });
  sparks.instanceMatrix.needsUpdate = true;
}
