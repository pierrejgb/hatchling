// The shape of the meadow: land, grass, flowers, trees and stars, all in one, so that it is drawn in one go.

import * as THREE from 'three';
import { pick, rand, smooth, vec } from '../helpers.js';
import { cone } from '../shapes.js';
import { mixPaint } from '../owl/paint.js';
import { groundAt, SPOTS, WINDOW_RADIUS, windowView } from './night-window.js';
import { MIST, rgb, SKY } from './meadow-colors.js';

const GRASS = [0x1d4247, 0x6d9a5a];
const TIPS = [0x4f8a86, 0xc3cf7c];
const LEAF = [0x1b3547, 0x5d8558];
const BARK = [0x2a2b45, 0x8a6350];

// every point of every triangle: where it is, its color at night and at dawn, and how much it sways
const points = [];
const nightColors = [];
const dawnColors = [];
const sways = [];

// Farther away, colors fade into the haze. k: how light it is.
const shade = (p, hexes, k = 1) =>
  hexes.map((h, i) => {
    const c = rgb(h);
    const m = rgb(MIST[i]);
    return mixPaint(
      c.map(v => v * k),
      m,
      smooth(-p.z, 3, 15) * 0.85,
    );
  });

function addPoint(p, colors, sway = 0) {
  points.push(p.x, p.y, p.z);
  nightColors.push(...colors[0]);
  dawnColors.push(...colors[1]);
  sways.push(sway);
}

// adds a solid shape, lit softly from the moon's side. hexes: its color at night and at dawn. flat: without that light
function addShape(g, hexes, m, flat) {
  g = g.index ? g.toNonIndexed() : g.clone();
  if (m) g.applyMatrix4(m);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const at = vec().fromBufferAttribute(p, i);
    addPoint(
      at,
      flat
        ? hexes.map(rgb)
        : shade(
            at,
            hexes,
            0.55 +
              0.75 * Math.max(0, vec().fromBufferAttribute(n, i).dot(windowView.moon.value) * 0.6 + n.getY(i) * 0.4),
          ),
    );
  }
}

const placeAt = (x, y, z, sx, sy = sx, sz = sx) => new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z);

const seed = new THREE.OctahedronGeometry(1);
const puff = new THREE.IcosahedronGeometry(1, 2);
const stem = new THREE.CylinderGeometry(0.6, 1, 1, 7).translate(0, 0.5, 0);

export function growMeadow() {
  layLand();
  sowGrass();
  plantFlowers();
  growForest();
  hangStars();

  // the thickness of the window
  addShape(
    new THREE.CylinderGeometry(WINDOW_RADIUS + 0.004, WINDOW_RADIUS + 0.004, 0.09, 48, 1, true)
      .rotateX(Math.PI / 2)
      .translate(0, 0, -0.045),
    [0x35273a, 0x7a553f],
    null,
    true,
  );
  const g = new THREE.BufferGeometry();
  [
    ['position', points, 3],
    ['dark', nightColors, 3],
    ['light', dawnColors, 3],
    ['sway', sways, 1],
  ].forEach(([n, a, k]) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)));

  // the lists are copied now, and they are big
  for (const list of [points, nightColors, dawnColors, sways]) list.length = 0;
  return g;
}

function layLand() {
  const land = new THREE.PlaneGeometry(2, 1, 40, 30);
  const q = land.attributes.position; // fans out into the distance
  for (let i = 0; i < q.count; i++) {
    const v = 0.5 + q.getY(i);
    const z = -(0.02 + 16 * v ** 1.6);
    const x = q.getX(i) * (2.2 - z * 0.95);
    q.setXYZ(i, x, groundAt(x, z), z);
  }
  land.computeVertexNormals();
  addShape(land, GRASS);
}

// one triangle of grass. lean: how far its tip is to the side and to the back
function addBlade(x, z, h, w, lean, colors = [GRASS, TIPS]) {
  const y = groundAt(x, z);
  const a = rand(-0.9, 0.9);
  const base = vec(x, y, z);
  const low = shade(base, colors[0], 0.9);
  const tip = vec(x + lean[0], y + h, z + lean[1]);
  addPoint(vec(x - Math.cos(a) * w, y, z - Math.sin(a) * w), low);
  addPoint(vec(x + Math.cos(a) * w, y, z + Math.sin(a) * w), low);
  addPoint(tip, shade(tip, colors[1], rand(0.7, 1.15)), 1);
}

function addTuft(x, z, n, r, tall) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, 6.283);
    const d = Math.sqrt(Math.random()) * r;
    addBlade(x + Math.cos(a) * d, z + Math.sin(a) * d, tall * rand(0.6, 1) * (1 - (0.35 * d) / r), 0.011, [
      Math.cos(a) * d * 0.7 + rand(-0.02, 0.02),
      Math.sin(a) * d * 0.5,
    ]);
  }
}

function sowGrass() {
  for (let i = 0; i < 1500; i++) {
    const z = -0.35 - 6.5 * Math.random() ** 1.25;
    const x = rand(-1, 1) * (1.2 - z * 0.85);
    addBlade(x, z, rand(0.05, 0.12), 0.009 - z * 0.0012, [rand(-0.03, 0.03), rand(-0.02, 0.02)]);
  }
  SPOTS.forEach(([x, z]) => addTuft(x, z, 85, 0.17, 0.25));
  [
    [0.05, -1.35],
    [-1.15, -1.9],
    [1.25, -2.1],
    [0.75, -3.2],
    [-0.75, -3.3],
    [-2.1, -3.4],
    [2.2, -3.8],
    [0.2, -4.2],
  ].forEach(([x, z]) => addTuft(x, z, 45, 0.14, 0.2));
}

// pale flowers
function plantFlowers() {
  for (let i = 0; i < 34; i++) {
    const z = -0.9 - 4 * Math.random();
    const x = rand(-1, 1) * (0.7 - z * 0.75);
    const y = groundAt(x, z);
    const h = rand(0.09, 0.16);
    const c = pick([
      [0xaebfe8, 0xffffff],
      [0xc9b4ea, 0xf0c4e6],
      [0xd9d3b0, 0xffe59a],
    ]);
    addBlade(x, z, h, 0.004, [0, 0]);
    for (let k = 0; k < 5; k++) {
      addShape(
        seed,
        c,
        placeAt(x + Math.cos(k * 1.257) * 0.012, y + h + Math.sin(k * 1.257) * 0.012, z, 0.009, 0.009, 0.004),
        true,
      );
    }
    addShape(seed, [0xe8d58a, 0xffcf5a], placeAt(x, y + h, z + 0.004, 0.007), true);
  }
}

function addTree(x, z, s) {
  const y = groundAt(x, z) - 0.05;
  addShape(stem, BARK, placeAt(x, y, z, 0.09 * s, 0.75 * s, 0.09 * s));
  [
    [0, 1.05, 0, 0.42],
    [-0.3, 0.85, 0.05, 0.3],
    [0.3, 0.88, -0.05, 0.32],
    [0.05, 1.38, 0, 0.27],
  ].forEach(([a, b, c, r]) => addShape(puff, LEAF, placeAt(x + a * s, y + b * s, z + c * s, r * s)));
}

function addPine(x, z, s) {
  const y = groundAt(x, z) - 0.05;
  addShape(stem, BARK, placeAt(x, y, z, 0.05 * s, 0.4 * s, 0.05 * s));
  [
    [0.25, 0.36, 0.6],
    [0.6, 0.28, 0.5],
    [0.92, 0.2, 0.45],
  ].forEach(([b, r, h]) => addShape(cone, LEAF, placeAt(x, y + (b + h / 2) * s, z, r * s, h * s, r * s)));
}

function growForest() {
  [
    [2.9, -4.6, 1.35],
    [-3.3, -5.6, 1.4],
    [-1.3, -8.5, 1.1],
    [4.6, -8, 1.5],
    [0.9, -10.5, 1.15],
    [-5.6, -9, 1.6],
  ].forEach(t => addTree(...t));
  [
    [1.9, -7.4, 1.2],
    [2.5, -8.1, 1.5],
    [-2.5, -7.6, 1.35],
    [-3.4, -9.5, 1.6],
    [3.4, -10.5, 1.7],
    [-0.3, -12, 1.5],
    [6.8, -10.5, 1.9],
    [-7.4, -11, 1.8],
  ].forEach(t => addPine(...t));
}

// stars, which fade into the morning sky
function hangStars() {
  for (let i = 0; i < 130; i++) {
    const a = rand(-1.25, 1.25);
    const up = rand(0.1, 1.05);
    const d = vec(Math.sin(a) * Math.cos(up), Math.sin(up), -Math.cos(a) * Math.cos(up));
    if (d.angleTo(windowView.moon.value) < 0.13) continue;
    const k = smooth(d.y, -0.03, 0.42);
    const c = [pick([0xffffff, 0xcfdcff, 0xfff0c8]), 0];
    const g = seed.clone();
    c[1] = new THREE.Color(...mixPaint(rgb(MIST[1]), rgb(SKY[1]), k)).getHex();
    addShape(g, c, placeAt(d.x * 18.5, d.y * 18.5, d.z * 18.5, rand(0.022, 0.05)), true);
  }
}
