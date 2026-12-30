// What is only there during Cozy Nest: three twigs with a bundle on each, and the owl's perch behind the nest.

import * as THREE from 'three';
import { game, page } from '../state.js';
import { clamp, smooth, vec } from '../helpers.js';
import { root } from '../scene.js';
import { ball, bead, fuse, limb, mat, mesh, tinyBead } from '../shapes.js';
import { beakGrip, owlModel } from '../owl/model.js';
import { mouthAt } from '../owl/state.js';
import { butter, cloth, coral, leafGreen, petal } from './hats.js';
import { addLeaves, growBranch, wood } from './branches.js';
import { nest, NEST_LAYERS } from './nest-catalog.js';
import { blade, bloom, forkedTwig, mapleBlade, nestDice, put, stalk, strip, TAPERED } from './nest-shapes.js';
import { RIM_TIP } from './nest-layers.js';

// Left, front and right, in the order of the list and of the buttons on the page. They stay clear of the rim, the owl's
// perch, the Menu sign and the sign on the other side
const TRAYS = [
  [-0.25, 0.015, 0.075],
  [0, -0.052, 0.208],
  [0.25, 0.015, 0.075],
];
export const NEST_PERCH = vec(0.15, 0, -0.185); // where the owl's feet are
export const offerSizes = { trays: 0, perch: 0 };

const tan = mat(0xd6ad7b);
const nestBranch = (base, make) => {
  const g = new THREE.Group();
  g.visible = false;
  root.add(g);
  make(g);
  fuse(g);
  return { g, base: vec(...base) };
};

const [leftTray, frontTray, rightTray] = TRAYS;
const trayBranches = [
  nestBranch([-0.12, -0.12, 0.05], g => {
    twigTo(g, [[-0.12, -0.12, 0.05], [-0.19, -0.07, 0.06], leftTray]);
    addLeaves(g, [
      [-0.2, -0.05, 0.062, 0.6],
      [-0.16, -0.085, 0.06, -0.5],
    ]);
  }),
  nestBranch([0, -0.13, 0.13], g => {
    twigTo(g, [[0, -0.13, 0.13], [0.012, -0.108, 0.176], frontTray]);
    addLeaves(g, [[0.026, -0.105, 0.178, -0.5]]);
  }),
  nestBranch([0.12, -0.12, 0.05], g => {
    twigTo(g, [[0.12, -0.12, 0.05], [0.19, -0.065, 0.04], rightTray]);
    addLeaves(g, [[0.2, -0.045, 0.045, -0.6]]);
  }),
];

// a twig that ends in a slice of wood
function twigTo(g, [from, bend, [x, y, z]]) {
  limb(g, from, bend, 0.0085, 0.0062, wood);
  limb(g, bend, [x, y - 0.006, z], 0.0062, 0.0045, wood);
  mesh(ball, wood, g, bend, [0.0063, 0.0063, 0.0063]);
  mesh(new THREE.CylinderGeometry(0.036, 0.033, 0.006, 24), wood, g, [x, y - 0.003, z]);
  mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.001, 24), tan, g, [x, y + 0.0002, z]);
}

const perchBranch = nestBranch([0.09, -0.12, -0.09], g => {
  const { x, z } = NEST_PERCH;
  limb(g, [0.09, -0.12, -0.09], [0.13, -0.06, -0.165], 0.0095, 0.0075, wood);
  limb(g, [0.13, -0.06, -0.165], [x, -0.008, z], 0.0075, 0.0065, wood);
  mesh(ball, wood, g, [0.13, -0.06, -0.165], [0.0076, 0.0076, 0.0076]);
  limb(g, [x - 0.058, -0.009, z - 0.02], [x + 0.062, -0.004, z + 0.022], 0.0062, 0.005, wood);
  mesh(ball, wood, g, [x - 0.058, -0.009, z - 0.02], [0.0062, 0.0062, 0.0062]);
  mesh(ball, wood, g, [x + 0.062, -0.004, z + 0.022], [0.005, 0.005, 0.005]);
  addLeaves(g, [
    [x + 0.07, 0.002, z + 0.024, 0.5],
    [0.142, -0.04, -0.17, -0.6],
  ]);
});

/* The bundles */

const dye = Object.fromEntries(
  Object.entries({
    bark: 0x7d5a3c,
    pale: 0xb98f5c,
    vine: 0x5f9a4a,
    lime: 0x86b957,
    willow: 0xf0dfb4,
    straw: 0xdcc084,
    moss: 0x6f9a3c,
    mossy: 0x87b04b,
    gold: 0xe9b23a,
    yellow: 0xf4cb5c,
    down: 0xfaf5ea,
    gray: 0xc3ccdb,
    lilac: 0xb49be0,
    berry: 0x46509e,
    berries: 0x5b68bd,
    green: 0x3f7a45,
    red: 0xc9472d,
    orange: 0xe27a2c,
  }).map(([k, c]) => [k, mat(c)]),
);
const circle = (r, y, wave = 0) =>
  Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return [Math.sin(a) * (r + wave * Math.sin(a * 4)), y + wave * Math.cos(a * 4), Math.cos(a) * r];
  });
const spray = (n, wide) => Array.from({ length: n }, (_, i) => (i / (n - 1) - 0.5) * wide);

// each one rests on its slice of wood, with 0 at its foot
const BUNDLES = {
  twigs(g) {
    const dice = nestDice(3);
    for (let i = 0; i < 7; i++) {
      const y = 0.007 + (i % 3) * 0.0062;
      const z = ((i % 4) - 1.5) * 0.0075;
      const skew = dice(-0.012, 0.012);
      const from = [-0.042, y + dice(-0.002, 0.002), z - skew];
      forkedTwig(
        g,
        from,
        [0.042, y + dice(-0.002, 0.004), z + skew],
        [0, 0.014, dice(-0.012, 0.012)],
        i % 2 ? dye.bark : dye.pale,
      );
    }
    mesh(
      new THREE.TorusGeometry(0.015, 0.0019, 6, 20),
      cloth,
      g,
      [-0.006, 0.0135, 0],
      [1, 0.85, 1],
      [0, Math.PI / 2, 0],
    );
  },
  vines(g) {
    stalk(g, circle(0.027, 0.01, 0.0035), 0.0034, dye.vine, true, 48);
    stalk(g, circle(0.024, 0.017, -0.0035), 0.003, dye.lime, true, 48);
    const leaf = blade(0.019, 0.015, { curl: 0.003, rows: 3 });
    [0.3, 1.7, 3, 4.3, 5.4].forEach(a =>
      put(g, leaf, leafGreen, [Math.sin(a) * 0.027, 0.018, Math.cos(a) * 0.027], [a + 0.6, -0.45, 0]),
    );
    const end = Array.from({ length: 14 }, (_, i) => {
      const u = i / 13;
      const r = 0.0105 * (1 - 0.75 * u);
      return [0.02 + Math.sin(u * 9.5) * r, 0.03 + u * 0.008 - Math.cos(u * 9.5) * r, 0.012];
    });
    stalk(g, end, 0.0023, dye.lime, false, 28);
  },
  willow(g) {
    [0.031, 0.024, 0.017].forEach((r, i) =>
      strip(
        u => [Math.sin(u * 6.6 + i) * r, 0.011 + i * 0.004 + u * 0.003, Math.cos(u * 6.6 + i) * r],
        0.015,
        0.0018,
        18,
        0.2,
      ).forEach(s => mesh(s, i % 2 ? dye.straw : dye.willow, g)),
    );
    strip(u => [0.03 + 0.016 * u, 0.012 + 0.014 * Math.sin(u * 2.4), 0.012 - 0.022 * u], 0.0135, 0.0018, 8).forEach(s =>
      mesh(s, dye.willow, g),
    );
  },
  moss(g) {
    const dice = nestDice(5);
    [
      [0, 0.012, 0, 0.022],
      [-0.019, 0.009, 0.006, 0.015],
      [0.019, 0.01, 0.004, 0.016],
      [0.004, 0.009, 0.019, 0.015],
      [-0.006, 0.009, -0.018, 0.015],
      [-0.008, 0.024, 0.004, 0.014],
      [0.011, 0.022, -0.003, 0.012],
    ].forEach(([x, y, z, s], i) => mesh(bead, i % 2 ? dye.mossy : dye.moss, g, [x, y, z], [s, s * dice(0.72, 0.9), s]));
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7;
      mesh(
        tinyBead,
        dye.mossy,
        g,
        [Math.sin(a) * 0.026, 0.008 + dice(0, 0.006), Math.cos(a) * 0.026],
        [0.008, 0.007, 0.008],
      );
    }
  },
  leaves(g) {
    const leaf = blade(0.042, 0.022, { curl: 0.006 });
    [0, 1, 2].forEach(k =>
      spray(4, 2.6).forEach((a, i) =>
        put(
          g,
          leaf,
          [dye.gold, dye.yellow, mat(0xcf8f2b)][(i + k) % 3],
          [0, 0.005 + k * 0.006, -0.012 + k * 0.004],
          [a + k * 0.35 + (k === 2 ? 3 : 0), -0.2 - k * 0.25, 0],
          1 - k * 0.1,
        ),
      ),
    );
  },
  feathers(g) {
    const plume = blade(0.066, 0.024, { curl: 0.014, ridge: 0.08, rows: 7, wide: TAPERED });
    const quill = blade(0.063, 0.0016, { curl: 0.0128, ridge: 0.6, rows: 7 });
    spray(5, 1.9).forEach((a, i) => {
      // their upper sides face the player
      const p = [a * 0.008, 0.006, 0.004 + (i % 2) * 0.004];
      const turn = [Math.PI - a, -1.05 + Math.abs(a) * 0.2, 0];
      put(g, plume, i % 2 ? dye.gray : dye.down, p, turn);
      put(g, quill, tan, [p[0], p[1], p[2] + 0.0012], turn);
    });
    mesh(new THREE.TorusGeometry(0.0085, 0.002, 6, 16), coral, g, [0, 0.012, 0], [1, 1, 0.8], [Math.PI / 2, 0, 0]);
  },
  flowers(g) {
    [
      [-0.02, 0.034, 0.004, cloth],
      [0.003, 0.046, -0.004, petal],
      [0.023, 0.032, 0.006, dye.lilac],
      [0.002, 0.026, 0.02, cloth],
    ].forEach(([x, y, z, m], i) => {
      stalk(
        g,
        [
          [x * 0.15, 0.002, z * 0.3],
          [x * 0.5, y * 0.6, z * 0.5],
          [x, y, z],
        ],
        0.0015,
        dye.vine,
      );
      bloom(g, [x, y, z], [x * 25, 0.65], m, butter, i === 1 ? 1.35 : 1.15);
    });
    const leaf = blade(0.024, 0.01, { curl: 0.004, rows: 3 });
    [-1.7, -0.6, 0.7, 1.8, 3].forEach(a => put(g, leaf, leafGreen, [0, 0.007, 0], [a, -0.45, 0]));
  },
  berries(g) {
    stalk(
      g,
      [
        [-0.034, 0.005, -0.006],
        [-0.01, 0.015, 0],
        [0.018, 0.02, 0.002],
        [0.034, 0.03, 0],
      ],
      0.0024,
      dye.bark,
    );
    [
      [-0.016, 0.014, 0.008],
      [0.012, 0.018, 0.01],
      [0.028, 0.024, 0.002],
    ].forEach(([x, y, z]) =>
      [
        [0, 0, 0],
        [0.009, 0.001, 0.002],
        [-0.008, 0.002, 0.003],
        [0.002, 0.009, 0],
        [0, 0.001, 0.0095],
      ].forEach(([a, b, c], i) =>
        mesh(bead, i % 2 ? dye.berries : dye.berry, g, [x + a, y + b, z + c], [0.0066, 0.0066, 0.0066]),
      ),
    );
    const leaf = blade(0.03, 0.015, { curl: 0.005, rows: 4 });
    [-2.2, -0.9, 2.4].forEach((a, i) => put(g, leaf, dye.green, [-0.012 + i * 0.016, 0.016, -0.002], [a, -0.35, 0]));
  },
  maple(g) {
    const leaf = mapleBlade(0.052);
    [
      [-0.95, dye.orange, 0.9],
      [0.95, dye.orange, 0.95],
      [0, dye.red, 1.05],
    ].forEach(([a, m, s], i) => {
      stalk(
        g,
        [
          [0, 0.002, 0.016],
          [Math.sin(a) * 0.006, 0.008, i * 0.004],
        ],
        0.0016,
        dye.bark,
      );
      put(g, leaf, m, [Math.sin(a) * 0.006, 0.008, i * 0.004], [Math.PI - a, -0.85, 0], s);
    });
  },
};

// Everything that can be put in the nest. by: the hand that holds it, open: it can be taken now, u: how far it has come
// out, going: seconds on its way to the owl, now that the owl does the placing
export const offers = NEST_LAYERS.flatMap(l =>
  l.materials.map((m, i) => {
    const g = new THREE.Group();
    BUNDLES[m.id](g);
    fuse(g);
    g.visible = false;
    root.add(g);
    const home = vec(...TRAYS[i]).add(vec(0, 0.003, 0));
    g.position.copy(home);
    g.scale.setScalar(0.001);
    return {
      g,
      layer: l.id,
      id: m.id,
      material: m,
      i,
      home,
      by: null,
      trip: null,
      lift: 0,
      open: false,
      u: 0,
      going: null,
    };
  }),
);

export const offerOf = id => offers.find(x => x.id === id);
export const offerIsOut = x => x.open && !x.going && x.u > 0.8;
export const heldOffer = () => offers.find(x => x.by) ?? null;

// whoever holds one lets go of it, and it goes back to its twig
export function dropOffers(h = null) {
  offers.forEach(x => {
    if (!h || x.by === h) x.by = x.trip = null;
  });
}

// the one that is in the nest already has a gold ring on its slice of wood
const nowRing = mesh(
  new THREE.TorusGeometry(0.037, 0.0022, 6, 36),
  new THREE.MeshBasicMaterial({ color: 0xffd95a }),
  root,
  [0, 0, 0],
  [1, 1, 1],
  [Math.PI / 2, 0, 0],
);
nowRing.visible = false;

const FLIGHT = 0.55; // seconds from its twig to the owl's beak
export const GIVE_SECONDS = 0.6; // until it is in the nest

// layer: the materials to show, or null. perch: the owl needs its perch
export function animateOffers(dt, layer, perch) {
  const ease = 1 - Math.exp(-7 * dt);
  offerSizes.trays += ((layer ? 1 : 0) - offerSizes.trays) * ease;
  offerSizes.perch += ((perch ? 1 : 0) - offerSizes.perch) * ease;
  trayBranches.forEach(b => growBranch(b, offerSizes.trays));
  growBranch(perchBranch, offerSizes.perch);
  const now = layer && offers.find(x => x.layer === layer && nest[layer] === x.id);
  nowRing.visible = !!now && offerSizes.trays > 0.9;
  if (now) nowRing.position.copy(now.home).setY(now.home.y - 0.004);
  for (const x of offers) moveOffer(x, dt, x.layer === layer);
  moveDemoTwig();
}

function moveOffer(x, dt, wanted) {
  const at = x.g.position;
  if (x.going) {
    x.going.t += dt;
    const u = clamp(x.going.t / FLIGHT, 0, 1);
    at.lerpVectors(x.going.from, mouthAt(beakGrip).add(vec(0, -0.028, 0)), smooth(u, 0, 1)).y +=
      Math.sin(u * Math.PI) * 0.02;
    x.g.scale.setScalar(1 - 0.35 * u);
    if (u < 1) return;
    x.going = null;
    x.u = 0;
    at.copy(x.home);
  }
  x.open = wanted;

  // the one that was there makes room first
  const clear = offerSizes.trays > 0.7 && !offers.some(o => o !== x && o.i === x.i && !o.going && o.u > 0.1);
  x.u = clamp(x.u + (wanted && (clear || x.u > 0.1) ? 4 : -7) * dt, 0, 1);
  x.g.visible = x.u > 0.02;
  x.g.scale.setScalar(Math.max(0.001, smooth(x.u, 0, 1)));
  if (x.by) return;
  const bob = page.calm ? 0 : Math.sin(game.clock * 1.8 + x.i * 1.7) * 0.0015;
  at.lerp(x.home.clone().add(vec(0, 0.0015 + bob + x.lift, 0)), 1 - Math.exp(-9 * dt));
}

// it leaves its twig: to the owl's beak, or it is already at the nest
export function giveOffer(x, flies) {
  x.by = x.trip = null;
  x.going = flies ? { t: 0, from: x.g.position.clone() } : null;
  if (flies) return;
  x.u = 0;
  x.g.position.copy(x.home);
  x.g.scale.setScalar(0.001);
}

/* The twig that the owl tucks in first, to show how it is done */

const demoTwig = new THREE.Group();
forkedTwig(demoTwig, [-0.034, 0, 0], [0.036, 0.002, 0.002], [0, 0.012, 0.006], dye.pale, 0.0036);
fuse(demoTwig);
demoTwig.visible = false;
root.add(demoTwig);

let demoAt = null; // 'beak', 'nest' or null
export const placeDemoTwig = where => {
  demoAt = where;
};

function moveDemoTwig() {
  demoTwig.visible = !!demoAt;
  if (demoAt === 'beak') {
    demoTwig.position.copy(mouthAt(beakGrip));
    demoTwig.rotation.set(0, owlModel.rotation.y, 0);
  } else if (demoAt) {
    demoTwig.position.copy(RIM_TIP).setY(0.02);
    demoTwig.rotation.set(0.2, 2.2, 0.2);
  }
}

// at once, for a new egg
export function foldOffers() {
  offerSizes.trays = offerSizes.perch = 0;
  offers.forEach(x => {
    x.u = 0;
    x.g.visible = false;
  });
}

export function clearOffers() {
  dropOffers();
  offers.forEach(x => Object.assign(x, { open: false, going: null }));
  placeDemoTwig(null);
}
