// The nest that the player and the owl make together: the layers on top of the plain nest, a faint picture of the layer
// that is about to go on, and the marks that show where it goes.

import * as THREE from 'three';
import { page } from '../state.js';
import { clamp, fixedDice, smooth, vec } from '../helpers.js';
import { root } from '../scene.js';
import { bead, fuse, mat, mesh } from '../shapes.js';
import { butter, cloth, leafGreen, petal } from './hats.js';
import { nest, NEST_LAYERS } from './nest-catalog.js';
import { shadeBumps } from './shades.js';
import { blade, bloom, feather, forkedTwig, leaf, lieDown, onCircle, put, stalk, strip } from './nest-shapes.js';
import { MAPLE_RED, mapleLeaf, mossBloom, mossCushion } from './moss-and-maple.js';

const TWIG_BROWN = [0x6b4a34, 0xa87c50, 0xcaa06c].map(c => mat(c));
const VINE = [0x5f9a4a, 0x86b957].map(c => mat(c));
const WILLOW = [0xfdf0cd, 0xf3deaa, 0xe6cb90].map(c => mat(c));
const LEAF_BED = mat(0xa8701f);
const FEATHER_BED = mat(0xd9c6a5);
// a leaf and its rib; a feather, its bars and its shaft
export const GOLDEN = [
  [0xe9b23a, 0xa86a1c],
  [0xf6cf5e, 0xb9812a],
  [0xd08a26, 0x8a5216],
  [0xdca63a, 0x96601a],
].map(x => x.map(c => mat(c)));
export const PLUMAGE = [
  [0xfaf2e2, 0xb58a5c, 0xc9b595],
  [0xe6d2b0, 0x8a6240, 0xf6ead2],
  [0xf3efe8, 0x8d8f9c, 0xb9b4aa],
].map(x => x.map(c => mat(c)));
const LILAC = mat(0xb49be0);
const BERRY = [0x46509e, 0x5b68bd].map(c => mat(c));
const DEEP_GREEN = mat(0x3f7a45);

const ROUND = Math.PI * 2;
export const RIM_TIP = vec(...onCircle(2, 0.102, 0.028)); // the loose end that the owl tucks in, on its side of the nest
const TRIM_TURN = -0.35; // the decorations are at the front, a little to the left
export const TRIM_AT = vec(...onCircle(TRIM_TURN, 0.112, 0.035));

// Every material is built onCircle the middle of the nest. tip: the one small part that the owl moves, built onCircle the
// place where it is fixed (at), and how far it is turned before the owl has set it right (tilt)
const BUILDERS = {
  twigs: { make: weaveTwigs, at: RIM_TIP, tilt: [-0.9, 0, 0.3], tip: twigTip },
  vines: { make: weaveVines, at: RIM_TIP, tilt: [-0.8, 0.3, 0.5], tip: vineTip },
  willow: { make: weaveWillow, at: RIM_TIP, tilt: [0, 0.5, 0.35], tip: willowTip },
  moss: { make: layMoss },
  leaves: { make: layLeaves, at: vec(...onCircle(0.85, 0.05, 0.014)), tilt: [-0.7, 0.5, 0], tip: looseLeaf },
  feathers: { make: layFeathers, at: vec(...onCircle(1.6, 0.098, 0.037)), tilt: [0, 0, 0], tip: looseFeather },
  flowers: { make: setFlowers, at: vec(...onCircle(-0.3, 0.108, 0.02)), tilt: [0.75, 0, 0.5], tip: tallFlower },
  berries: { make: setBerries, at: vec(...onCircle(-0.2, 0.112, 0.03)), tilt: [0.4, 0, 0], tip: berrySprig },
  maple: { make: setMaple, at: vec(...onCircle(-0.3, 0.106, 0.028)), tilt: [0.3, 1.3, 0.4], tip: turnedLeaf },
};

function weaveTwigs(g) {
  const dice = fixedDice(41);
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * ROUND + dice(-0.12, 0.12);
    const [x, y, z] = onCircle(a, dice(0.096, 0.109), dice(0.004, 0.024) - backDip(a));
    const way = a + Math.PI / 2 + dice(-0.38, 0.38);
    const half = dice(0.036, 0.048);
    const rise = dice(-0.012, 0.013);
    const end = s => [x + Math.sin(way) * half * s, y + rise * s, z + Math.cos(way) * half * s];
    forkedTwig(g, end(-1), end(1), onCircle(a, dice(0.008, 0.017), dice(0.008, 0.017)), TWIG_BROWN[i % 3], 0.0042);
  }
}

// lower at the back, where the owl's tail is
const backDip = a => 0.012 * Math.exp(-(((a - Math.PI) / 0.4) ** 2));

function twigTip(g) {
  forkedTwig(g, [0, 0, 0], [-0.034, 0.004, 0.022], [0.006, 0.013, 0.004], TWIG_BROWN[2], 0.0038);
}

// two strands that wind onCircle each other
function weaveVines(g) {
  [0, 1].forEach(k => {
    const points = Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * ROUND;
      const turn = a * 7 + k * Math.PI;
      return onCircle(a, 0.102 + 0.0105 * Math.sin(turn), 0.014 + 0.0125 * Math.cos(turn) - backDip(a));
    });
    stalk(g, points, 0.0036, VINE[k], true, 96);
  });
  const dice = fixedDice(7);
  const small = blade(0.017, 0.0135, { curl: 0.002, rows: 3 });
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * ROUND + dice(-0.15, 0.15);
    put(g, small, i % 2 ? leafGreen : VINE[1], onCircle(a, 0.106, 0.021 - backDip(a)), [a + dice(-1, 1), -0.5, 0]);
  }

  // loops that stand out from the rim
  [-1.35, 0.75, 1.5, 2.8, 4].forEach(a => stalk(g, loop(a, 0.0125), 0.0026, VINE[1], true, 20));
}

const loop = (a, r) =>
  Array.from({ length: 8 }, (_, i) => {
    const b = (i / 8) * ROUND;
    return onCircle(a + (Math.cos(b) * r) / 0.11, 0.112 + 0.003 * Math.sin(b), 0.026 + r * Math.sin(b) - backDip(a));
  });

const curl = (size, turns = 1.6) =>
  Array.from({ length: 16 }, (_, i) => {
    const u = i / 15;
    const b = u * turns * ROUND;
    const r = size * (1 - 0.75 * u);
    return [-u * 0.004, size + size * 0.9 * u - Math.cos(b) * r, Math.sin(b) * r];
  });

function vineTip(g) {
  stalk(g, curl(0.0115), 0.0024, VINE[1], false, 30);
}

function weaveWillow(g) {
  for (let i = 0; i < 8; i++) {
    const from = (i / 8) * ROUND + 0.1;
    const path = u => {
      const a = from + u * 1.75;
      const inOut = Math.sin(u * Math.PI * 3 + i * Math.PI);
      return onCircle(a, 0.107 + 0.0055 * inOut, 0.001 + 0.018 * Math.sin(Math.PI * u) + (i % 2) * 0.01 - backDip(a));
    };
    strip(path, 0.0155, 0.0018, 12, -0.35).forEach(s => mesh(s, WILLOW[i % 3], g));
  }
}

function willowTip(g) {
  const path = u => [-0.044 * u, 0.004 + 0.012 * Math.sin(Math.PI * u), 0.03 * u + 0.0001];
  strip(path, 0.0135, 0.0018, 8).forEach(s => mesh(s, WILLOW[0], g));
}

// moss: a cushion that follows the hollow of the nest, with thin stems here and there
function layMoss(g) {
  const dice = fixedDice(19);
  const ground = (x, z) => -0.008 + 0.024 * smooth(Math.hypot(x, z), 0.03, 0.09);
  const lumps = [[0, 0, 0.03, 0.006]];
  [
    [0.03, 7],
    [0.052, 11],
    [0.07, 15],
    [0.086, 19],
  ].forEach(([r, n], ring) => {
    for (let i = 0; i < n; i++) {
      const [x, , z] = onCircle(((i + ring / 2) / n) * ROUND + dice(-0.1, 0.1), r + dice(-0.005, 0.005));
      lumps.push([x, z, dice(0.012, 0.0185), dice(0.0065, 0.013)]);
    }
  });
  const reach = a => 0.0955 + 0.003 * Math.sin(a * 9) + 0.002 * Math.sin(a * 17 + 1);
  mossCushion(g, lumps, ground, reach, 72, 18);
  for (let i = 0; i < 26; i++) {
    const [x, , z] = onCircle(dice(0, ROUND), dice(0.055, 0.088));
    mossBloom(g, [x, ground(x, z) + 0.006, z], dice(0.012, 0.02), dice(0, ROUND));
  }
}

// Leaves and feathers lie as they fell: each points its own way, and together they follow the hollow of the nest.
// rings: how far from the middle, how many, how high, how steep it is there. ways: which way one points, from its angle
function scatter(dice, rings, ways, lay) {
  rings.forEach(([r, n, y, slope], ring) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + ring / 2) / n) * ROUND + dice(-0.12, 0.12);
      const [way, pitch, roll] = lieDown(a, ways(a), slope);
      const at = onCircle(a, r + dice(-0.005, 0.005), y + dice(0, 0.004));
      lay(at, [way, pitch + dice(-0.16, 0.08), roll + dice(-0.18, 0.18)], dice(0.86, 1.12), i + ring);
    }
  });
}

function layLeaves(g) {
  const dice = fixedDice(23);
  mesh(bead, LEAF_BED, g, [0, -0.024, 0], [0.07, 0.013, 0.07]);
  const rings = [
    [0.012, 4, -0.007, 0.05],
    [0.034, 9, -0.004, 0.2],
    [0.056, 13, 0.001, 0.36],
    [0.077, 15, 0.011, 0.5],
  ];
  scatter(
    dice,
    rings,
    () => dice(0, ROUND),
    (at, turn, s) => leaf(g, 0.034, GOLDEN[Math.floor(dice(0, 4))], at, turn, s),
  );
}

function looseLeaf(g) {
  leaf(g, 0.036, GOLDEN[1], [0, 0.004, 0], [2.1, -0.2, 0.15], 1.05);
}

function layFeathers(g) {
  const dice = fixedDice(31);
  mesh(bead, FEATHER_BED, g, [0, -0.024, 0], [0.07, 0.013, 0.07]);
  const rings = [
    [0.01, 3, -0.007, 0.05],
    [0.033, 6, -0.003, 0.2],
    [0.055, 9, 0.001, 0.34],
    [0.077, 12, 0.012, 0.42],
  ];

  // around the nest more than out of it, as when an owl has turned in it
  scatter(
    dice,
    rings,
    a => a + Math.PI / 2 + dice(-0.55, 0.55),
    (at, turn, s, i) => feather(g, 0.056, PLUMAGE[i % 3], at, turn, s),
  );
}

function looseFeather(g) {
  feather(g, 0.056, PLUMAGE[0], [0, 0.002, -0.006], [0.75, -0.12, 0.2]);
}

function setFlowers(g) {
  const at = [
    [-0.78, 0.111, 0.031, 1, cloth],
    [-0.54, 0.119, 0.038, 1.15, petal],
    [-0.05, 0.118, 0.036, 1.1, cloth],
    [0.16, 0.111, 0.029, 0.9, LILAC],
  ];
  at.forEach(([a, r, y, s, m]) => {
    stalk(
      g,
      [onCircle(a + 0.12, 0.094, 0.008), onCircle(a + 0.06, r - 0.004, y - 0.012), onCircle(a, r, y)],
      0.0014,
      VINE[0],
    );
    bloom(g, onCircle(a, r, y), [a, 0.75], m, butter, s);
  });
  const small = blade(0.02, 0.009, { curl: 0.003, rows: 3 });
  [-0.95, -0.66, -0.42, -0.16, 0.06, 0.3].forEach((a, i) =>
    put(g, small, i % 2 ? leafGreen : DEEP_GREEN, onCircle(a, 0.104, 0.02), [a + (i % 2 ? 0.5 : -0.5), -0.15, 0]),
  );
}

function tallFlower(g) {
  stalk(
    g,
    [
      [0, 0, 0],
      [0.001, 0.014, 0.004],
      [0, 0.026, 0.009],
    ],
    0.0015,
    VINE[0],
  );
  bloom(g, [0, 0.026, 0.009], [-0.3, 0.7], LILAC, butter, 1.3);
}

// berries hang together in rounded clusters
function berryCluster(g, [x, y, z], s = 1) {
  [
    [0, 0, 0],
    [0.0085, 0.001, 0.002],
    [-0.0082, 0.0015, 0.0025],
    [0.004, 0.0075, 0.001],
    [-0.0045, 0.0078, 0.0015],
    [0.0005, 0.002, 0.0085],
  ].forEach(([a, b, c], i) => {
    const r = (0.0056 + (i % 3) * 0.0005) * s;
    mesh(bead, BERRY[i % 2], g, [x + a * s, y + b * s, z + c * s], [r, r, r]);
  });
}

function setBerries(g) {
  const path = [-1, -0.8, -0.6, -0.4, -0.2].map((a, i) => onCircle(a, 0.108 + 0.004 * Math.sin(i * 1.6), 0.026));
  stalk(g, path, 0.0021, TWIG_BROWN[0]);
  [-0.88, -0.52].forEach((a, i) => berryCluster(g, onCircle(a, 0.116, 0.03), i ? 1.12 : 0.95));
  const small = blade(0.026, 0.0135, { curl: 0.004, rows: 4 });
  [-0.98, -0.7, -0.34].forEach((a, i) =>
    put(g, small, DEEP_GREEN, onCircle(a, 0.107, 0.03), [a + (i - 1) * 0.8, -0.35, 0]),
  );
}

function berrySprig(g) {
  stalk(
    g,
    [
      [0, 0, 0],
      [0.012, 0.007, -0.001],
      [0.023, 0.007, 0.001],
    ],
    0.0018,
    TWIG_BROWN[0],
  );
  berryCluster(g, [0.026, 0.005, 0.003], 1.1);
  put(g, blade(0.022, 0.012, { curl: 0.004, rows: 4 }), DEEP_GREEN, [0.01, 0.006, 0], [0.2, -0.4, 0]);
}

function setMaple(g) {
  [
    [-1.06, 0.109, 0.03, [-1.5, 0.62, 0.15], 0.04, 1],
    [-0.76, 0.113, 0.034, [-0.35, 0.78, -0.12], 0.045, 0],
    [-0.5, 0.108, 0.025, [-0.95, 0.5, 0.2], 0.038, 2],
    [-0.03, 0.111, 0.03, [0.42, 0.66, 0.1], 0.043, 1],
    [0.24, 0.108, 0.03, [0.05, 0.85, -0.2], 0.038, 2],
  ].forEach(([a, r, y, turn, size, c]) => mapleLeaf(g, size, MAPLE_RED[c], onCircle(a, r, y), turn, 0.4));
}

function turnedLeaf(g) {
  mapleLeaf(g, 0.049, MAPLE_RED[0], [0, 0.01, 0.012], [-0.25, 0.72, 0.05], 0.35);
}

/* The layers in the nest */

export const nestLayerRoot = new THREE.Group();
root.add(nestLayerRoot);

// layer: one of NEST_LAYERS. u: how far it has come out, wait: seconds until it does, tilt: how far its loose part is still
// off, squash: how far the bedding is pressed down, gone: what was just taken out: { id, u: from 1 down to 0 }
const view = { rim: null, bedding: null, trim: null };
for (const layer in view) view[layer] = { id: null, u: 1, wait: 0, tilt: 0, squash: 0, drift: 0, gone: null };

const built = {};
for (const id in BUILDERS) {
  const b = BUILDERS[id];
  const g = new THREE.Group();
  g.visible = false;
  nestLayerRoot.add(g);
  b.make(g);
  fuse(g);
  if (NEST_LAYERS.find(l => l.id === 'bedding').materials.some(m => m.id === id)) shadeBumps(g);
  const tip = b.tip ? new THREE.Group() : null;
  if (tip) {
    b.tip(tip);
    fuse(tip);
    tip.position.copy(b.at);
    g.add(tip);
  }
  built[id] = { g, tip };
}

// Puts the owl's nest on show. wait: seconds until the newest layer appears, while it is still on its way there
export function showNest(newest = null, wait = 0) {
  for (const layer in view) {
    const v = view[layer];
    const id = nest[layer];
    if (v.id === id && layer !== newest) continue;
    v.gone = !id && v.id && !page.calm ? { id: v.id, u: 1 } : null;
    Object.assign(v, { was: layer === newest && wait ? v.id : null, id, u: 0, wait, tilt: 0, squash: 0, drift: 0 });
    if (!id || layer !== newest) v.u = 1;
  }
}

export const nestView = layer => view[layer];

// everything where it belongs, at once
export function settleLayers() {
  for (const layer in view) Object.assign(view[layer], { u: 1, wait: 0, tilt: 0, drift: 0, was: null, gone: null });
}

export function animateNestLayers(dt) {
  for (const id in built) built[id].g.visible = false;
  for (const layer in view) {
    const v = view[layer];
    v.wait = Math.max(0, v.wait - dt);
    if (v.gone) takeAway(v, dt);
    if (v.wait) {
      if (v.was) built[v.was].g.visible = true;
      continue;
    }
    if (!v.id) continue;
    v.u = clamp(v.u + dt / 0.35, 0, 1);
    const { g, tip } = built[v.id];
    const k = page.calm ? 1 : 0.8 + 0.2 * smooth(v.u, 0, 1);
    g.visible = true;
    g.scale.set(k, k * (1 - 0.35 * v.squash), k);
    if (tip) placeTip(BUILDERS[v.id], tip, v);
  }
}

// what was taken out sinks and shrinks
function takeAway(v, dt) {
  v.gone.u -= dt / 0.35;
  const { g } = built[v.gone.id];
  const k = Math.max(0.001, v.gone.u);
  g.visible = v.gone.u > 0;
  g.scale.set(0.75 + 0.25 * k, k, 0.75 + 0.25 * k);
  if (v.gone.u <= 0) v.gone = null;
}

function placeTip({ at, tilt }, tip, v) {
  tip.rotation.set(...tilt.map(x => x * v.tilt));

  // the loose feather comes down from above
  const d = v.drift;
  tip.position.copy(at).add(vec(Math.sin(d * 7) * 0.02 * d, 0.11 * d, Math.cos(d * 5) * 0.014 * d));
  tip.rotation.z += Math.sin(d * 7) * 0.5 * d;
}

/* Where the next layer goes */

const GUIDE_GOLD = new THREE.MeshBasicMaterial({ color: 0xffd95a, transparent: true, opacity: 0.85 });
const marks = {
  rim: mesh(
    new THREE.TorusGeometry(0.116, 0.0026, 6, 56),
    GUIDE_GOLD,
    root,
    [0, 0.03, 0],
    [1, 1, 1],
    [Math.PI / 2, 0, 0],
  ),
  bedding: mesh(
    new THREE.TorusGeometry(0.052, 0.0026, 6, 40),
    GUIDE_GOLD,
    root,
    [0, 0.03, 0],
    [1, 1, 1],
    [Math.PI / 2, 0, 0],
  ),
  trim: mesh(
    new THREE.TorusGeometry(0.13, 0.003, 6, 28, 1.3),
    GUIDE_GOLD,
    root,
    [0, 0.03, 0],
    [1, 1, 1],
    [Math.PI / 2, 0, Math.PI / 2 - 0.65 - TRIM_TURN],
  ),
};
const faint = new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.3, depthWrite: false });
const ghosts = [0, 1].map(() => mesh(new THREE.BufferGeometry(), faint, nestLayerRoot));
[...Object.values(marks), ...ghosts].forEach(m => {
  m.visible = false;
});

// what is about to go on, and where. Nothing: neither. u: the clock, for a slow pulse
export function showTarget(layer, id, clock = 0) {
  for (const k in marks) marks[k].visible = k === layer;
  const parts = id ? [built[id].g.children.find(o => o.isMesh), built[id].tip?.children[0]] : [];
  ghosts.forEach((m, i) => {
    m.visible = !!parts[i];
    if (!parts[i]) return;
    m.geometry = parts[i].geometry;
    m.position.copy(i ? BUILDERS[id].at : vec());
  });
  if (layer) GUIDE_GOLD.opacity = page.calm ? 0.85 : 0.7 + 0.25 * Math.sin(clock * 4);
}

// How high the nest is at this place, for whoever walks over it
const down = new THREE.Raycaster();
export function nestHeight(x, z, others) {
  nestLayerRoot.updateWorldMatrix(true, true);
  const from = root.localToWorld(vec(x, 0.16, z));
  down.set(from, vec(0, -1, 0));
  down.far = 0.2;
  const seen = [nest.rim, nest.bedding].filter(Boolean).map(id => built[id].g);
  const hit = down.intersectObjects([...seen, ...others], true)[0];
  return hit ? 0.16 - hit.distance : -0.04;
}
