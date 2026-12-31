// Moss and maple leaves for the nest, in the nest itself and in the bundles on the twigs.

import * as THREE from 'three';
import { clamp, fixedDice, smooth, vec } from '../helpers.js';
import { limb, mat, mesh, painted, shapeFrom, tinyBead } from '../shapes.js';
import { tile } from './textures.js';
import { onCircle, put, sheetOf } from './nest-shapes.js';

const ROUND_ANGLE = Math.PI * 2;

/* Moss */

const MOSS_DARK = new THREE.Color(0x3f6428);
const MOSS_MID = new THREE.Color(0x7ba23f);
const MOSS_LIGHT = new THREE.Color(0xb7d267);

// tiny green stars, as moss looks from close by. The color comes from the cushion
const mossTile = tile(x => {
  const dice = fixedDice(91);
  const size = 256;
  x.fillStyle = '#c4cfae';
  x.fillRect(0, 0, size, size);
  x.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const [a, b, long, turn] = [dice(0, size), dice(0, size), dice(5, 9), dice(0, 6)];
    x.strokeStyle = ['#b3c096', '#d5dfb9', '#e9f1cd', '#fbffe6'][Math.floor(dice(0, 4))];
    x.lineWidth = dice(2.4, 3.6);

    // what sticks out on one side comes in again on the other. Only there, because each star costs time
    for (const p of overTheEdge(a, long, size)) {
      for (const q of overTheEdge(b, long, size)) mossStar(x, p, q, long, turn);
    }
  }
}, 256);
const mossSkin = mat(0xffffff, { vertexColors: true, map: mossTile });

function overTheEdge(a, long, size) {
  return a < long ? [a, a + size] : a > size - long ? [a, a - size] : [a];
}

function mossStar(x, a, b, long, turn) {
  x.beginPath();
  for (let i = 0; i < 6; i++) {
    const t = turn + (i / 6) * ROUND_ANGLE;
    x.moveTo(a, b);
    x.lineTo(a + Math.cos(t) * long, b + Math.sin(t) * long);
  }
  x.stroke();
}

// the highest lump at a place: how high it is there, and its own shade, from 0 to 1
function lumpAt(lumps, x, z) {
  let top = 0;
  let shade = 0;
  lumps.forEach(([a, b, wide, high], i) => {
    const h = high * Math.sqrt(Math.max(0, 1 - ((x - a) ** 2 + (z - b) ** 2) / wide ** 2));
    if (h <= top) return;
    top = h;
    shade = ((i * 37) % 10) / 10;
  });
  return [top, shade];
}

// A soft cushion: one skin over many round lumps, darker in between. lumps: [x, z, how wide, how high]. ground(x, z): how
// high it lies. reach(a): how far it goes in each direction
export function mossCushion(g, lumps, ground, reach, around, rings) {
  const list = { position: [], color: [], uv: [] };
  const index = [];
  for (let j = 0; j <= rings; j++) {
    const thin = 0.3 + 0.7 * (1 - smooth(j / rings, 0.86, 1)); // it gets lower at its edge
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * ROUND_ANGLE;
      const r = (j / rings) ** 0.85 * reach(a);
      const [x, , z] = onCircle(a, r);
      const [top, shade] = lumpAt(lumps, x, z);
      const c = MOSS_DARK.clone().lerp(MOSS_MID, smooth(top, 0.0005, 0.0065));
      c.lerp(MOSS_LIGHT, smooth(top, 0.005, 0.0125) * (0.35 + 0.65 * shade));
      list.position.push(x, ground(x, z) + top * thin, z);
      list.color.push(c.r, c.g, c.b);
      list.uv.push(x / 0.075, z / 0.075);
      if (i === around || j === rings) continue;
      const p = j * (around + 1) + i;
      const q = p + around + 1;
      index.push(p, q, p + 1, p + 1, q, q + 1);
    }
  }
  mesh(shapeFrom(list, index), mossSkin, g);
}

const mossStem = mat(0xb06a3a);
const mossCap = mat(0xe0a24a);

// a thin stem with a small capsule on it, which is how moss blooms. lean: which way it leans
export function mossBloom(g, [x, y, z], high, lean) {
  const tip = [x + Math.sin(lean) * high * 0.4, y + high, z + Math.cos(lean) * high * 0.4];
  limb(g, [x, y, z], tip, 0.0007, 0.0006, mossStem, 4);
  const turn = [0.5 * Math.cos(lean), 0, -0.5 * Math.sin(lean)];
  mesh(tinyBead, mossCap, g, tip, [0.0014, 0.0025, 0.0014], turn);
}

/* Maple leaves */

// inside, toward the tips, and the ribs and stem
export const MAPLE_RED = [
  [0xf7a83a, 0xd9482a, 0xc2502a],
  [0xf9c04a, 0xec7a28, 0xcf7428],
  [0xe5662e, 0xb02a26, 0x9c2f24],
].map(([inner, outer, rib]) => [new THREE.Color(inner), new THREE.Color(outer), mat(rib)]);

// half of its outline, from the stem to the tip: [to the side, forward]
const MAPLE_HALF = [
  [0, 0.07],
  [0.1, 0],
  [0.21, 0.028],
  [0.37, 0],
  [0.35, 0.11],
  [0.47, 0.17],
  [0.31, 0.25],
  [0.44, 0.3],
  [0.6, 0.29],
  [0.59, 0.39],
  [0.76, 0.5],
  [0.58, 0.53],
  [0.53, 0.64],
  [0.4, 0.55],
  [0.24, 0.47],
  [0.25, 0.63],
  [0.37, 0.7],
  [0.25, 0.76],
  [0.21, 0.87],
  [0.12, 0.87],
  [0, 1.08],
];
const RIBS_FROM = [0, 0.1];
const MAPLE_TIPS = [
  [0, 1.08],
  [0.76, 0.5],
  [-0.76, 0.5],
  [0.37, 0],
  [-0.37, 0],
];

// The leaf in ten parts: from every tip to the notches beside it. So it can fold exactly along its ribs
const MAPLE_PARTS = [
  [0, 3],
  [3, 6],
  [6, 10],
  [10, 14],
  [14, 20],
].flatMap(([from, to]) => {
  const part = [RIBS_FROM, ...MAPLE_HALF.slice(from, to + 1)];
  return [part, part.map(([x, y]) => [-x, y])];
});

// how far a point of the leaf is from the nearest rib
const offRib = (x, y) =>
  Math.min(
    ...MAPLE_TIPS.map(([a, b]) => {
      const [dx, dy] = [a - RIBS_FROM[0], b - RIBS_FROM[1]];
      const u = clamp(((x - RIBS_FROM[0]) * dx + (y - RIBS_FROM[1]) * dy) / (dx * dx + dy * dy), 0, 1);
      return Math.hypot(x - RIBS_FROM[0] - dx * u, y - RIBS_FROM[1] - dy * u);
    }),
  );

// where a point of the outline is on the leaf: it folds a little along its ribs, and its tips bend up
const onLeaf = (x, y, up = 0) => [x, 0.34 * offRib(x, y) + 0.1 * Math.hypot(x, y - 0.35) ** 2 - 0.03 + up, y - 0.45];

const halfway = ([a, b], [c, d]) => [(a + c) / 2, (b + d) / 2];

// four smaller triangles bend better than one
function quarters([a, b, c]) {
  const [ab, bc, ca] = [halfway(a, b), halfway(b, c), halfway(c, a)];
  return [
    [a, ab, ca],
    [ab, b, bc],
    [ca, bc, c],
    [ab, bc, ca],
  ];
}
const turnsLeft = ([[a, b], [c, d], [e, f]]) => (c - a) * (f - b) > (d - b) * (e - a);

// the leaf itself, seen from both sides, with color that changes toward the tips
function mapleFace([inner, outer]) {
  const list = { position: [], color: [] };
  const corner = ([x, y]) => {
    const c = inner.clone().lerp(outer, smooth(Math.hypot(x, y - 0.3), 0.15, 0.62));
    list.position.push(...onLeaf(x, y));
    list.color.push(c.r, c.g, c.b);
    return list.position.length / 3 - 1;
  };
  const index = [];
  for (const part of MAPLE_PARTS) {
    const outline = part.map(([x, y]) => new THREE.Vector2(x, y));
    for (const face of THREE.ShapeUtils.triangulateShape(outline, [])) {
      for (const piece of quarters(face.map(i => part[i]))) {
        const [i, j, k] = piece.map(corner);
        index.push(...(turnsLeft(piece) ? [i, k, j] : [i, j, k]));
      }
    }
  }
  return bothSides(list, index);
}

function bothSides(list, index) {
  const n = list.position.length / 3;
  const back = [];
  for (let i = 0; i < index.length; i += 3) back.push(index[i] + n, index[i + 2] + n, index[i + 1] + n);
  const twice = Object.fromEntries(Object.entries(list).map(([k, v]) => [k, [...v, ...v]]));
  return shapeFrom(twice, [...index, ...back]);
}

// a rib from the stem toward a tip, thinner on the way
function mapleRib([x, y], wide) {
  const [dx, dy] = [x - RIBS_FROM[0], y - RIBS_FROM[1]];
  const long = Math.hypot(dx, dy);
  const rows = Array.from({ length: 6 }, (_, i) => {
    const u = (i / 5) * 0.86;
    const w = (wide * (1 - 0.8 * (i / 5))) / long;
    const [a, b] = [RIBS_FROM[0] + dx * u, RIBS_FROM[1] + dy * u];
    return [onLeaf(a - dy * w, b + dx * w, 0.009), onLeaf(a, b, 0.016), onLeaf(a + dy * w, b - dx * w, 0.009)];
  });
  return sheetOf(rows);
}

const mapleStem = long =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      vec(0, 0, -0.33),
      vec(0.01, 0.03, -0.57),
      vec(0.06, 0.06, -0.45 - long * 0.65),
      vec(0.05, 0.09, -0.45 - long),
    ]),
    6,
    0.026,
    5,
  );

// A maple leaf with five lobes. Only three ribs, in nearly its own color: more of them made it look busy.
// size: how long it is, in meters. at, turn: where its middle is, and how it lies. stem: how long that is
export function mapleLeaf(g, size, [inner, outer, rib], at, turn, stem = 0.45) {
  put(g, mapleFace([inner, outer]), painted, at, turn, size);
  MAPLE_TIPS.slice(0, 3).forEach((tip, i) => put(g, mapleRib(tip, i ? 0.012 : 0.015), rib, at, turn, size));
  put(g, mapleStem(stem), rib, at, turn, size);
}
