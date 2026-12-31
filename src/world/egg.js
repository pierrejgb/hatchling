// The egg: a shell in two halves, and its spots. Its cracks are in egg-cracks.js.

import * as THREE from 'three';
import { clamp, fixedDice, vec } from '../helpers.js';
import { root } from '../scene.js';
import { mat, recolored, shapeFrom } from '../shapes.js';

export const egg = new THREE.Group();
root.add(egg);
export const shellMat = mat(0xf6ead2, {
  emissive: 0xff9a3d,
  emissiveIntensity: 0,
  roughness: 0.5,
  side: THREE.DoubleSide,
});
const rimMat = mat(0xfffaf0, { side: THREE.DoubleSide });
const EGG_RADIUS = 0.062;

// th from top
export const eggPoint = (th, ph, k = 1) => {
  const r = EGG_RADIUS * Math.sin(th) * (1 - 0.13 * Math.cos(th)) * k;
  return vec(r * Math.cos(ph), EGG_RADIUS * 1.3 * Math.cos(th) * k, r * Math.sin(ph));
};

// which way the shell faces there
export const eggOut = (th, ph) => {
  const e = eggPoint(th, ph);
  return eggPoint(th + 0.01, ph)
    .sub(e)
    .cross(eggPoint(th, ph + 0.01).sub(e))
    .normalize()
    .negate();
};

// Where the shell comes apart: teeth of different sizes, as [around the egg, from the top]
export const FULL_TURN = Math.PI * 2;
export const TEETH = [];
{
  const dice = fixedDice(5);
  const many = 20;
  for (let i = 0; i < many; i++) {
    const ph = ((i + dice(-0.27, 0.27)) / many) * FULL_TURN;
    TEETH.push([ph, 1.35 + (i % 2 ? 1 : -1) * dice(0.05, 0.155)]);
  }
}

// how far from the top the shell breaks there
export function crackEdge(ph) {
  const at = ((ph % FULL_TURN) + FULL_TURN) % FULL_TURN;
  const next = Math.max(
    0,
    TEETH.findIndex(([a]) => a > at),
  );
  const [b, thB] = TEETH[next];
  const [a, thA] = TEETH.at(next - 1);
  const apart = (b - a + FULL_TURN) % FULL_TURN;
  return thA + ((thB - thA) * ((at - a + FULL_TURN) % FULL_TURN)) / apart;
}

// the columns of points that the shell is made of: one at every tooth, and three in between
const COLUMNS = TEETH.flatMap(([a], i) => {
  const last = i === TEETH.length - 1;
  const b = TEETH[last ? 0 : i + 1][0] + (last ? FULL_TURN : 0);
  return [0, 1, 2, 3].map(k => a + ((b - a) * k) / 4);
});
COLUMNS.push(COLUMNS[0] + FULL_TURN);

function makeShell(top) {
  const p = [];
  const n = [];
  const ix = [];
  const W = COLUMNS.length - 1;
  const H = 18;
  for (let j = 0; j <= H; j++) {
    for (let i = 0; i <= W; i++) {
      const ph = COLUMNS[i];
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
  const shell = new THREE.Mesh(shapeFrom({ position: p, normal: n }, ix), shellMat);
  shell.add(new THREE.Mesh(brokenEdge(), rimMat));
  return shell;
}

// how thick the shell is, seen where it has broken
function brokenEdge() {
  const p = [];
  const ix = [];
  COLUMNS.forEach((ph, i) => {
    const th = crackEdge(ph);
    p.push(...eggPoint(th, ph), ...eggPoint(th, ph, 0.95));
    if (i) ix.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  });
  return shapeFrom({ position: p }, ix);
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
  eggTop.add(new THREE.Mesh(shapeFrom({ position: p, normal: n }, ix), spotMat));
}
