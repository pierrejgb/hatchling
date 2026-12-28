// The egg: a shell in two halves, its spots, and the cracks.

import * as THREE from 'three';
import { clamp, vec } from '../helpers.js';
import { root } from '../scene.js';
import { mat, recolored } from '../shapes.js';

export const egg = new THREE.Group();
root.add(egg);
export const shellMat = mat(0xf6ead2, {
  emissive: 0xff9a3d,
  emissiveIntensity: 0,
  roughness: 0.5,
  side: THREE.DoubleSide,
});
const EGG_RADIUS = 0.062;

// th from top
const eggPoint = (th, ph, k = 1) => {
  const r = EGG_RADIUS * Math.sin(th) * (1 - 0.13 * Math.cos(th)) * k;
  return vec(r * Math.cos(ph), EGG_RADIUS * 1.3 * Math.cos(th) * k, r * Math.sin(ph));
};

// which way the shell faces there
const eggOut = (th, ph) => {
  const e = eggPoint(th, ph);
  return eggPoint(th + 0.01, ph)
    .sub(e)
    .cross(eggPoint(th, ph + 0.01).sub(e))
    .normalize()
    .negate();
};

const crackEdge = ph => 1.35 + (0.13 * Math.asin(Math.sin(ph * 9))) / 1.57;

function makeShell(top) {
  const g = new THREE.BufferGeometry();
  const p = [];
  const n = [];
  const ix = [];
  const W = 72;
  const H = 18;
  for (let j = 0; j <= H; j++) {
    for (let i = 0; i <= W; i++) {
      const ph = (i / W) * Math.PI * 2;
      const z = crackEdge(ph);
      const th = top ? (z * j) / H : z + ((Math.PI - z) * j) / H;
      p.push(...eggPoint(th, ph));
      n.push(...(th < 0.02 ? [0, 1, 0] : th > 3.12 ? [0, -1, 0] : eggOut(th, ph)));
      if (i < W && j < H) {
        const a = j * (W + 1) + i;
        const b = a + W + 1;
        ix.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setIndex(ix);
  return new THREE.Mesh(g, shellMat);
}

export const eggTop = makeShell(true);
export const eggBottom = makeShell(false);
egg.add(eggTop, eggBottom);
export const spotMat = recolored(0x8fa7c9);

{
  // The spots are cut from the shell's own curve, a hair above it, so they look painted on
  const p = [];
  const n = [];
  const ix = [];
  const RINGS = 5;
  const AROUND = 28;
  [
    [0.55, 1.2, 8],
    [0.9, 2.2, 7.4],
    [0.8, 0.3, 8.4],
    [1.05, 1.5, 7],
    [0.7, 3.6, 8],
    [1, 4.8, 8.6],
    [0.6, 5.5, 7.2],
  ].forEach(([th, ph, mm], k) => {
    const q = eggPoint(th, ph);
    const out = eggOut(th, ph);
    const a = vec(0, 1, 0).cross(out).normalize();
    const b = out.clone().cross(a);
    const first = p.length / 3;
    for (let j = 0; j <= RINGS; j++) {
      for (let i = 0; i < AROUND; i++) {
        const t = (i / AROUND) * Math.PI * 2;

        // not quite round, like a real egg's
        const r = (((mm / 1000) * j) / RINGS) * (1 + 0.05 * Math.sin(2 * t + k * 2) + 0.018 * Math.sin(3 * t + k));
        const c = q
          .clone()
          .addScaledVector(a, Math.cos(t) * r)
          .addScaledVector(b, Math.sin(t) * r);
        const T = Math.acos(clamp(c.y / (EGG_RADIUS * 1.3), -1, 1));
        const P = Math.atan2(c.z, c.x);
        const up = eggOut(T, P);
        p.push(...eggPoint(T, P).addScaledVector(up, 0.00016));
        n.push(...up);
        if (j) {
          const w = first + (j - 1) * AROUND;
          const v = first + j * AROUND;
          const i2 = (i + 1) % AROUND;
          ix.push(w + i, v + i, v + i2, w + i, v + i2, w + i2);
        }
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setIndex(ix);
  eggTop.add(new THREE.Mesh(g, spotMat));
}

export const crackPts = [];

for (let i = 0; i <= 144; i++) {
  const ph = Math.PI / 2 + (((i % 2 ? 1 : -1) * Math.ceil(i / 2)) / 72) * Math.PI;
  crackPts.push({ ph, p: eggPoint(crackEdge(ph), ph, 1.012) });
}

export const crackDots = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.0022, 6, 5),
  new THREE.MeshBasicMaterial({ color: 0x5b3a22 }),
  crackPts.length,
);

crackPts.forEach((c, i) => crackDots.setMatrixAt(i, new THREE.Matrix4().setPosition(c.p)));
crackDots.frustumCulled = false;
crackDots.count = 0;
egg.add(crackDots);
