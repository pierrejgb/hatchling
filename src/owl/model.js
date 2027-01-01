// The shape of the owl.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, smooth, vec } from '../helpers.js';
import { root } from '../scene.js';
import { ball, fuse, mat, mesh, shapeFrom } from '../shapes.js';
import { spotMat } from '../world/egg.js';
import {
  amber,
  apricot,
  black,
  CREAM,
  DARK,
  feather,
  lidMat,
  LIGHT,
  MAIN,
  mixPaint,
  paintedForm,
  PEACH,
  plumage,
  pupilMat,
  TAN,
  white,
} from './paint.js';

export const owlModel = new THREE.Group();
export const body = new THREE.Group();
export const head = new THREE.Group();
head.rotation.order = 'YXZ'; // it nods the way it is turned
head.closeUp = true;
root.add(owlModel);
owlModel.add(body);
body.add(head);

const slim = y => 1 - 0.16 * y - 0.1 * y * y; // narrower toward the shoulders

mesh(
  paintedForm(
    52,
    36,
    d => vec(d.x * 0.0485 * slim(d.y), 0.054 + d.y * 0.057, d.z * 0.044 * slim(d.y)),
    (p, d) =>
      mixPaint(
        mixPaint(DARK, MAIN, smooth(p.y, 0, 0.075)),
        CREAM,
        smooth(d.z, 0.1, 0.2) * (1 - smooth(Math.hypot(p.x / 0.0365, (p.y - 0.062) / 0.056), 0.9, 1.06)),
      ),
    true,
  ),
  plumage,
  body,
);

// a point of the belly, and which way the belly faces there
const onBelly = (x, y) => {
  const dy = (y - 0.054) / 0.057;
  const k = slim(dy);
  return vec(x, y, Math.sqrt(Math.max(0, 1 - dy * dy - (x / (0.0485 * k)) ** 2)) * 0.044 * k);
};
const bellyOut = (x, y) => {
  const across = onBelly(x + 0.0004, y).sub(onBelly(x - 0.0004, y));
  const up = onBelly(x, y + 0.0004).sub(onBelly(x, y - 0.0004));
  return across.cross(up).normalize();
};

const FLECK = mixPaint(CREAM, mixPaint(PEACH, TAN, 0.55), 0.72);

// A small drop, pointed at the top. It follows the belly a hair above it and gets the same light, so it looks painted on
function fleck(x0, y0, size) {
  const list = { position: [], normal: [], fixed: [], dyed: [] };
  const index = [];
  const ACROSS = 4;
  const DOWN = 7;
  for (let j = 0; j <= DOWN; j++) {
    const v = j / DOWN;
    const half = 0.0029 * size * Math.sin(Math.PI * Math.min(1, 0.04 + v * 0.93) ** 1.6);
    const y = y0 + 0.0035 - 0.0085 * size * v;
    for (let i = 0; i <= ACROSS; i++) {
      const x = x0 + half * ((i / ACROSS) * 2 - 1);
      const out = bellyOut(x, y);
      list.position.push(...onBelly(x, y).addScaledVector(out, 0.0002));
      list.normal.push(...out);
      list.fixed.push(...FLECK.slice(0, 3));
      list.dyed.push(...FLECK.slice(3));
      if (i === ACROSS || j === DOWN) continue;
      const a = j * (ACROSS + 1) + i;
      const b = a + ACROSS + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return shapeFrom(list, index);
}

[3, 4, 5, 4, 5, 4].forEach((n, row) => {
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.0135 + Math.sin(i * 5 + row * 3) * 0.0008;
    mesh(fleck(x, 0.035 + row * 0.0104, 0.9 + 0.12 * Math.sin(i * 3 + row * 7)), plumage, body);
  }
});

fuse(body);
export const tail = new THREE.Group();
tail.position.set(0, 0.034, -0.034);
tail.rotation.x = 0.95;
body.add(tail);

[-2, -1, 0, 1, 2].forEach(i =>
  mesh(
    feather(0.046 - Math.abs(i) * 0.004, 0.0085, 0.0022, DARK, MAIN, LIGHT),
    plumage,
    tail,
    [i * 0.003, 0, -Math.abs(i) * 0.0012],
    [1, 1, 1],
    [0, 0, i * 0.17],
  ),
);

fuse(tail);

export const feet = [-1, 1].map(s => {
  const f = new THREE.Group();
  f.position.set(s * 0.018, 0.003, 0.022);
  body.add(f);
  [-0.42, 0, 0.42].forEach(a =>
    mesh(ball, apricot, f, [Math.sin(a) * 0.011, 0, Math.cos(a) * 0.011], [0.0038, 0.0036, 0.0095], [0, a, 0]),
  );
  mesh(ball, apricot, f, [0, 0.001, -0.004], [0.0038, 0.0036, 0.005]);
  fuse(f);
  return f;
});

head.position.set(0, 0.106, 0.002);

// Heart-shaped face: how far a point is outside (+) or inside (-) its outline
const softMin = (a, b, k) => {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return b + (a - b) * h - k * h * (1 - h);
};

const faceEdge = (x, y) =>
  softMin(
    softMin(Math.hypot(x - 0.0205, y - 0.0195) - 0.0225, Math.hypot(x + 0.0205, y - 0.0195) - 0.0225, 0.004),
    Math.hypot(x, y - clamp(y, 0.001, 0.006)) - 0.0125,
    0.012,
  );

const onHead = (across, turn) =>
  vec(
    Math.cos(turn) * Math.sin(across) * 0.0525,
    0.019 + Math.sin(turn) * Math.sin(across) * 0.043 * (1 - 0.05 * Math.sin(turn) * Math.sin(across)),
    Math.cos(across) * 0.046,
  );

// where the face ends in each direction, so rings of points can follow it for a clean edge
const outline = new Map();

const faceEnds = turn => {
  const key = turn.toFixed(4);
  if (outline.has(key)) return outline.get(key);
  let lo = 0;
  let hi = 1.45;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    const p = onHead(m, turn);
    if (faceEdge(p.x, p.y) < 0) {
      lo = m;
    } else {
      hi = m;
    }
  }
  outline.set(key, lo);
  return lo;
};

mesh(
  paintedForm(
    84,
    52,
    d => {
      const u = Math.acos(clamp(d.z, -1, 1)) / Math.PI;
      const turn = Math.hypot(d.x, d.y) < 1e-6 ? 0 : Math.atan2(d.y, d.x);
      const end = faceEnds(turn);
      const p = onHead(
        u < 0.45 ? end * (1 - (1 - u / 0.45) ** 1.7) : end + (Math.PI - end) * ((u - 0.45) / 0.55) ** 1.7,
        turn,
      );

      // raised rim, dished face
      if (p.z > 0) {
        const f = faceEdge(p.x, p.y);
        p.z += 0.0022 * Math.exp(-(((f - 0.001) / 0.0028) ** 2)) - 0.0025 * smooth(-f, 0, 0.012);
      }
      return p;
    },
    p => {
      const f = faceEdge(p.x, p.y);
      const top = mixPaint(MAIN, DARK, smooth(p.y, 0.03, 0.06) * 0.75);
      if (p.z < 0.004) return top;
      return mixPaint(
        mixPaint(CREAM, PEACH, smooth(-f, 0.009, 0.016) * 0.45),
        mixPaint(DARK, top, smooth(f, 0.0018, 0.0055)),
        smooth(f, -0.0008, 0.0012),
      );
    },
    true,
  ),
  plumage,
  head,
);

export const lids = [];
export const smiles = [];
export const tufts = [];
const EYE = 0.0152;

// s: -1 the owl's right side, 1 its left
export const eyePlace = s => ({ at: vec(s * 0.0205, 0.0205, 0.0388), turn: new THREE.Euler(-0.03, s * 0.22, 0) });

// The parts of an eye stick through each other. Their rings of points face forward and have many corners, so the lines
// where they meet are clean circles. The pupil and its gleam are a little smaller than they look: the last bit is painted
// on what is behind them, with a soft edge (see paintSpot). The back is open: it is inside the head.
const eyeBall = new THREE.SphereGeometry(1, 64, 18, 0, 2 * Math.PI, 0, 0.7 * Math.PI).rotateX(Math.PI / 2);

[-1, 1].forEach(s => {
  makeEye(s);
  makeTuft(s);
});

// The same shape, measured from the middle of its painted spot. size: of the shape, out: which way the spot faces
function aroundSpot(middle, size, out) {
  const g = eyeBall.clone();
  const turned = new THREE.Quaternion().setFromUnitVectors(out, vec(0, 0, 1));
  const { position, uv } = g.attributes;
  for (let i = 0; i < position.count; i++) {
    const p = vec().fromBufferAttribute(position, i).multiply(size).sub(middle).applyQuaternion(turned);
    uv.setXY(i, p.x, p.y);
  }
  return g;
}

// s: -1 the owl's right side, 1 its left
function makeEye(s) {
  const { at: middle, turn } = eyePlace(s);
  const at = (x, y, z) =>
    vec(x * EYE, y * EYE, z * EYE)
      .applyEuler(turn)
      .add(middle)
      .toArray();
  const r = [turn.x, turn.y, turn.z];
  const part = (m, p, sx, sz, g = eyeBall) => mesh(g, m, head, at(...p), [EYE * sx, EYE * sx, EYE * sz], r);
  part(apricot, [0, 0, -0.05], 1.07, 0.44);
  part(amber, [0, 0, 0], 1, 0.5, aroundSpot(vec(-s * 0.05, 0, 0), vec(1, 1, 0.5), vec(0, 0, 1)));

  // one gleam, on the same side in both eyes. It lies flat on the pupil, so both look equally round
  const x = 0.27 - s * 0.065;
  const y = 0.3;
  const wide = 0.72;
  const z = 0.38 * Math.sqrt(1 - (x * x + y * y) / wide ** 2);
  const out = vec(x / wide ** 2, y / wide ** 2, z / 0.38 ** 2).normalize();
  part(pupilMat, [-s * 0.05, 0, 0.2], wide, 0.38, aroundSpot(vec(x, y, z), vec(wide, wide, 0.38), out));
  const flat = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromEuler(turn).multiply(new THREE.Quaternion().setFromUnitVectors(vec(0, 0, 1), out)),
  );
  mesh(
    ball,
    white,
    head,
    at(x - s * 0.05, y, 0.2 + z),
    [EYE * 0.18, EYE * 0.18, EYE * 0.035],
    [flat.x, flat.y, flat.z],
  );
  const face = new THREE.Group();
  head.add(face);

  // a little wider than the rim, or that shows from the side
  const lid = mesh(eyeBall, lidMat, face, at(0, 0, 0.03), [EYE * 1.1, EYE * 1.1, EYE * 0.72], r);
  lid.visible = false;
  lids.push(lid);
  const smile = mesh(
    new THREE.TorusGeometry(EYE * 0.62, EYE * 0.085, 8, 20, Math.PI),
    black,
    face,
    at(0, -0.25, 0.7),
    [1, 1, 1],
    r,
  );
  smile.visible = false;
  smiles.push(smile);
}

// the feathers over the eye that look like an ear
function makeTuft(s) {
  const t = new THREE.Group();
  t.position.set(s * 0.024, 0.049, 0.018);
  t.rotation.set(-0.3, s * 0.35, -s * 0.85);
  head.add(t);
  [
    [0, 0.047, 0.0052, 0.1],
    [0.004, 0.038, 0.005, -0.1],
    [-0.004, 0.036, 0.0048, 0.3],
    [0.008, 0.028, 0.0046, -0.28],
  ].forEach(([x, len, w, a], i) =>
    mesh(
      feather(len, w, 0.0032, i % 2 ? MAIN : DARK, i % 2 ? LIGHT : MAIN, null, 2.2),
      plumage,
      t,
      [s * x, -0.007, -i * 0.0012],
      [1, 1, 1],
      [Math.PI, 0, s * a],
    ),
  );
  fuse(t);
  tufts.push(t);
}

fuse(head);
// The beak: a solid, rounded drop that bulges forward and curves down to a point, with a small lower half tucked behind
// it
export const beak = mesh(new THREE.SphereGeometry(1, 18, 16), apricot, head, [0, 0.0165, 0.0455]);

{
  const p = beak.geometry.attributes.position;
  const wide = t =>
    t < 0.36 ? Math.sin(((t / 0.36) * Math.PI) / 2) ** 0.75 : Math.cos((((t - 0.36) / 0.64) * Math.PI) / 2) ** 0.9;
  for (let i = 0; i < p.count; i++) {
    // t: 0 at the top, 1 at the tip
    const t = (1 - p.getY(i)) / 2;
    const r = Math.hypot(p.getX(i), p.getZ(i)) || 1;
    const w = wide(clamp(t, 0, 1));
    p.setXYZ(
      i,
      (p.getX(i) / r) * w * 0.0068,
      -0.0225 * t,
      (p.getZ(i) / r) * w * 0.0062 + 0.0052 * Math.sin(Math.min(1, t * 1.05) * 2.35),
    );
  }
  beak.geometry.computeVertexNormals();
}

export const jaw = mesh(
  ball,
  mat(0xc9762f, { roughness: 0.6 }),
  head,
  [0, 0.0012, 0.0468],
  [0.0044, 0.0062, 0.0034],
  [0.25, 0, 0],
);

// what shows between them when it yawns
export const throat = mesh(ball, mat(0x7a2f3a), head, [0, 0.0005, 0.0435], [0.006, 0.009, 0.004]);
throat.visible = false;

// between the two halves: where it holds things
export const beakGrip = new THREE.Object3D();
beakGrip.position.set(0, -0.0022, 0.0492);
head.add(beakGrip);

// The three layers of feathers on a wing, from the longest to the shortest. n: how many, len and thick: of one feather,
// from, to, edge: its paint, fold and fan: how far the first and the last one turn in each pose, at: where they start,
// grow: how much shorter the first ones are
const FEATHER_LAYERS = [
  {
    n: 5,
    len: 0.074,
    thick: 0.0022,
    from: DARK,
    to: mixPaint(DARK, MAIN, 0.4),
    edge: LIGHT,
    fold: [0.12, 0.52],
    fan: [-0.12, 1.05],
    at: [0.002, 0, 0.004],
    grow: 0.3,
  },
  {
    n: 4,
    len: 0.05,
    thick: 0.0024,
    from: mixPaint(DARK, MAIN, 0.6),
    to: MAIN,
    edge: mixPaint(LIGHT, CREAM, 0.15),
    fold: [0.02, 0.42],
    fan: [-0.1, 0.95],
    at: [0.0045, 0, 0.006],
    grow: 0,
  },
  {
    n: 3,
    len: 0.03,
    thick: 0.003,
    from: MAIN,
    to: mixPaint(MAIN, LIGHT, 0.3),
    edge: mixPaint(LIGHT, CREAM, 0.35),
    fold: [-0.05, 0.4],
    fan: [-0.1, 0.8],
    at: [0.0066, 0.002, 0.007],
    grow: 0,
  },
];

// Each wing is one mesh with two poses, folded against the body (0) and fanned out (1).
export const wings = [-1, 1].map(s => {
  const parts = [];
  const hug = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.1, s * 0.42, 0));
  FEATHER_LAYERS.forEach(({ n, len, thick, from, to, edge, fold, fan, at: [x, y, z], grow }) => {
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const g = feather(
        len * (1 - grow * (1 - u) ** 2 * 0.6 - (u > 0.8 ? 0.03 : 0)),
        0.0105,
        thick,
        from,
        to,
        edge,
      ).rotateY(Math.PI / 2);
      const at = [s * (x - u * 0.0022), y, z - u * 0.004];
      const open = g
        .clone()
        .rotateX(THREE.MathUtils.lerp(...fan, u))
        .translate(...at);
      g.rotateX(THREE.MathUtils.lerp(...fold, u))
        .translate(...at)
        .applyMatrix4(hug);
      g.morphAttributes.position = [open.attributes.position];
      g.morphAttributes.normal = [open.attributes.normal];
      parts.push(g);
    }
  });
  return mesh(mergeGeometries(parts), plumage, body, [s * 0.041, 0.086, -0.004]);
});

const paintRecipes = []; // every painted mesh, with its paint recipe kept off the graphics card

owlModel.traverse(o => {
  if (o.material === plumage) {
    const a = o.geometry.attributes;
    paintRecipes.push({ g: o.geometry, fixed: a.fixed.array, dyed: a.dyed.array });
    o.geometry.deleteAttribute('fixed');
    o.geometry.deleteAttribute('dyed');
    o.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(a.position.count * 3), 3));
  }
});

export function dressOwl(hexes) {
  const c = hexes.map(h => new THREE.Color(h).toArray());
  paintRecipes.forEach(({ g, fixed, dyed }) => {
    const out = g.attributes.color;
    for (let i = 0; i < fixed.length; i++) {
      const j = i - (i % 3);
      out.array[i] = fixed[i] + dyed[j] * c[0][i % 3] + dyed[j + 1] * c[1][i % 3] + dyed[j + 2] * c[2][i % 3];
    }
    out.needsUpdate = true;
  });
  lidMat.color.set(hexes[1]).lerp(new THREE.Color(hexes[2]), 0.25);

  // the egg's spots hint at who is inside
  spotMat.color.set(hexes[2]);
}
