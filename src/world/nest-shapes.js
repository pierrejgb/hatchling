// Leaves, strips and stems: the shapes that nest materials are made of.

import * as THREE from 'three';
import { smooth, vec } from '../helpers.js';
import { bead, limb, mesh } from '../shapes.js';

// dice of their own, so a nest always looks the same and nothing else in the game changes
export const nestDice = seed => {
  let n = seed;
  return (a = 0, b = 1) => {
    n = (n * 16807) % 2147483647;
    return a + (n / 2147483647) * (b - a);
  };
};

// a place on a circle onCircle the nest. a: 0 is the front, toward the player
export const onCircle = (a, r, y = 0) => [Math.sin(a) * r, y, Math.cos(a) * r];

// Rows of points become a thin sheet that can be seen from both sides
function sheetOf(rows) {
  const n = rows[0].length;
  const points = [...rows, ...rows].flat(2);
  const back = rows.length * n;
  const index = [];
  for (let i = 0; i < rows.length - 1; i++) {
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j;
      const [b, c, d] = [a + 1, a + n, a + n + 1];
      index.push(a, c, b, b, c, d, back + a, back + b, back + c, back + b, back + d, back + c);
    }
  }
  return shapeOf(points, index);
}

function shapeOf(points, index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const OVAL = t => Math.sin(Math.PI * t ** 0.85) ** 0.75;
export const TAPERED = t => smooth(t, 0, 0.3) * (1 - t ** 3) ** 0.8;

// A leaf, petal or feather that starts at 0 and points forward (z). curl: how far its tip bends up, ridge: how high its
// middle is, wide: its outline from 0 to 1
export function blade(len, width, { curl = 0, ridge = 0.12, rows = 5, wide = OVAL } = {}) {
  return sheetOf(
    Array.from({ length: rows + 1 }, (_, i) => {
      const t = i / rows;
      const w = Math.max(0.0001, (width / 2) * wide(t));
      const y = curl * t * t;
      return [
        [-w, y, len * t],
        [0, y + w * ridge * 2, len * t],
        [w, y, len * t],
      ];
    }),
  );
}

// five points with deep notches between them, like a maple leaf. It starts at its stalk and points forward
export function mapleBlade(size) {
  const half = [
    [0, 1],
    [0.2, 0.62],
    [0.42, 0.72],
    [0.62, 0.5],
    [1.02, 0.95],
    [1.22, 0.52],
    [1.6, 0.42],
    [2.02, 0.66],
    [2.5, 0.3],
  ];
  const edge = [
    ...half,
    ...half
      .slice(1)
      .reverse()
      .map(([a, r]) => [-a, r]),
  ];
  const middle = 0.42 * size;
  const ring = edge.map(([a, r], i) => [
    Math.sin(a) * r * size * 0.62,
    i % 2 ? 0 : -0.07 * size * r,
    middle + Math.cos(a) * r * size * 0.58,
  ]);
  const n = ring.length + 1;
  const points = [[0, 0.05 * size, middle], ...ring, [0, 0.05 * size, middle], ...ring].flat();
  const index = [];
  for (let i = 0; i < ring.length; i++) {
    const a = 1 + i;
    const b = 1 + ((i + 1) % ring.length);
    index.push(0, a, b, n, n + b, n + a);
  }
  return shapeOf(points, index);
}

// A flat strip along a path. at(u): its middle, from u = 0 to 1; lean: how far its upper edge leans out
export function strip(at, wide, thick, n, lean = 0) {
  const sides = [[], [], [], []];
  for (let i = 0; i <= n; i++) {
    const p = vec(...at(i / n));
    const out = vec(p.x, 0, p.z).normalize();
    const w = wide * Math.min(1, 0.45 + Math.min(i, n - i) * 0.3);
    const up = vec(0, w / 2, 0).addScaledVector(out, (lean * w) / 2);
    out.multiplyScalar(thick / 2);
    const corner = (o, u) => p.clone().addScaledVector(out, o).addScaledVector(up, u).toArray();
    const c = [corner(1, 1), corner(1, -1), corner(-1, -1), corner(-1, 1)];
    sides.forEach((s, k) => s.push([c[k], c[(k + 1) % 4]]));
  }
  return sides.map(sheetOf);
}

// puts a shape in its place. turn: onCircle the upright axis, then up or down, then over its side
export function put(g, shape, m, p, [turn, pitch, roll] = [0, 0, 0], s = 1) {
  const o = mesh(shape, m, g, p, [s, s, s]);
  o.rotation.set(pitch, turn, roll, 'YXZ');
  return o;
}

export const stalk = (g, points, r, m, closed = false, n = points.length * 3) =>
  mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        points.map(p => vec(...p)),
        closed,
      ),
      n,
      r,
      5,
      closed,
    ),
    m,
    g,
  );

// a twig with a fork in it
export function forkedTwig(g, from, to, side, m, thick = 0.0034) {
  const [a, b] = [vec(...from), vec(...to)];
  const fork = a.clone().lerp(b, 0.55);
  limb(g, from, to, thick, thick * 0.55, m, 5);
  limb(
    g,
    fork.toArray(),
    b
      .clone()
      .lerp(fork, 0.25)
      .add(vec(...side))
      .toArray(),
    thick * 0.75,
    thick * 0.4,
    m,
    5,
  );
}

// an open bloom that faces up. m: its petals, heart: its middle
const flowerPetal = blade(0.0125, 0.0072, { curl: 0.002, ridge: 0.05, rows: 3 });
export function bloom(g, p, [turn, pitch], m, heart, s = 1) {
  const face = new THREE.Object3D();
  face.position.set(...p);
  face.rotation.set(pitch, turn, 0, 'YXZ');
  face.updateMatrix();
  const add = o => {
    o.updateMatrix();
    o.matrix.premultiply(face.matrix).decompose(o.position, o.quaternion, o.scale);
  };
  for (let i = 0; i < 6; i++) add(put(g, flowerPetal, m, [0, 0, 0], [(i / 6) * Math.PI * 2, -0.18, 0], s));
  add(mesh(bead, heart, g, [0, 0.0016 * s, 0], [0.0042 * s, 0.0028 * s, 0.0042 * s]));
}
