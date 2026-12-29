// More to wear: a bow tie, three pairs of glasses, a hair bow and a sun hat.

import * as THREE from 'three';
import { smooth, vec } from '../helpers.js';
import { bead, mat, mesh, softBall, tinyBead } from '../shapes.js';
import { eyePlace } from '../owl/model.js';
import { addHat, butter, cloth, petal } from './hats.js';

const royal = mat(0x3f5cc0);
const royalDark = mat(0x2b4193);
const brown = mat(0x7a3f24);
const pink = mat(0xe8558a);
const rose = mat(0xd8658c);
const frameBlack = mat(0x33323f);
const darkGlass = mat(0x15141f);
const shine = mat(0xaab4cc);
const straw = mat(0xf0d08c);
const strawDark = mat(0xdcb469);

const tube = (points, thick, closed, steps) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed), steps, thick, 6, closed);

// Half a bow: a soft cushion that starts at the knot and gets taller toward its end. surface: how far its front is from
// the middle, at x (0 at the knot, 1 at the end) and y (-1 to 1), so things can lie on it
function bowLoop(long, tall, thick) {
  const heightAt = x => tall * (0.42 + 0.58 * smooth(x, 0, 0.85));
  const depthAt = x => thick * (0.65 + 0.35 * smooth(x, 0, 0.6));
  const g = new THREE.SphereGeometry(1, 18, 12);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [a, b, c] = [p.getX(i), p.getY(i), p.getZ(i)];
    const r = (a ** 4 + b ** 4 + c ** 4) ** -0.25; // a cube with round corners
    const x = (a * r + 1) / 2;
    p.setXYZ(i, x * long, b * r * heightAt(x), c * r * depthAt(x));
  }
  g.computeVertexNormals();
  return { g, at: (x, y) => [x * long, y * heightAt(x), depthAt(x) * (1 - (2 * x - 1) ** 4 - y ** 4) ** 0.25] };
}

// The bow tie, on a band around the neck. It is held by its knot.
addHat(
  'bow tie',
  'neck',
  [0, 0.079, 0.044],
  [-0.12, 0, 0],
  [-0.385, 0.19, 0.03],
  g => {
    const { g: loop, at } = bowLoop(0.0235, 0.0112, 0.0052);
    [1, -1].forEach(s => {
      const turn = [0, s < 0 ? Math.PI : 0, 0];
      mesh(loop, royal, g, [0, 0, 0], [1, 1, 1], turn);
      [
        [0.42, 0],
        [0.68, 0.52],
        [0.68, -0.52],
        [0.88, 0],
      ].forEach(([x, y]) => {
        const [a, b, c] = at(x, y);
        mesh(tinyBead, butter, g, [s * a, b, c - 0.0002], [0.0019, 0.0019, 0.0008]);
      });
    });
    mesh(bead, royalDark, g, [0, 0, 0.0006], [0.0042, 0.0062, 0.0056]);
    mesh(
      new THREE.TorusGeometry(1, 0.075, 6, 32),
      royalDark,
      g,
      [0, 0.006, -0.0398],
      [0.0368, 0.0372, 0.036],
      [Math.PI / 2 + 0.12, 0, 0],
    );
  },
  { cheer: 'Very dapper!', hold: [0, 0, 0], grip: [0, 0, 0] },
);

// Glasses. The middle is between the eyes. Every rim lies in front of its own eye and is turned the same way.
const GLASSES_AT = vec(0, 0.0205, 0.045);

// from a place in front of an eye (x: away from the beak, out: toward the player) to a place on the glasses
function beforeEye(s, x, y, out) {
  const { at, turn } = eyePlace(s);
  return vec(s * x, y, out)
    .applyEuler(turn)
    .add(at)
    .sub(GLASSES_AT);
}

// outline: the shape of one rim, as places around the eye. hinge: which height the arms start at
function addFrame(g, m, outline, { thick, out, hinge, bridge }) {
  const outer = Math.max(...outline.map(([x]) => x));
  [1, -1].forEach(s => {
    const rim = outline.map(([x, y]) => beforeEye(s, x, y, out));
    mesh(tube(rim, thick, true, 48), m, g);

    // the arm goes around the side of the head and ends in the feathers
    const arm = [vec(s * 0.0495, 0.0268, 0.022), vec(s * 0.0533, 0.0262, 0.005), vec(s * 0.0495, 0.0235, -0.006)].map(
      p => p.sub(GLASSES_AT),
    );
    mesh(tube([beforeEye(s, outer, hinge, out), ...arm], thick * 0.85, false, 12), m, g);
  });
  const side = beforeEye(1, -bridge, 0.0045, out);
  const middle = vec(0, side.y + 0.0022, side.z + 0.0012);
  mesh(tube([side, middle, vec(-side.x, side.y, side.z)], thick, false, 10), m, g);
}

const addGlasses = (title, home, make, cheer) =>
  addHat(title, 'face', GLASSES_AT.toArray(), [0, 0, 0], home, make, {
    cheer,
    hold: [0, 0, 0.004],
    grip: [0, 0, 0],
    plural: true,
  });

const around = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2));

addGlasses(
  'round glasses',
  [-0.33, 0.28, -0.005],
  g =>
    addFrame(
      g,
      brown,
      around(24, a => [Math.cos(a) * 0.0184, Math.sin(a) * 0.0184]),
      { thick: 0.0018, out: 0.0075, hinge: 0.004, bridge: 0.0178 },
    ),
  'So wise!',
);

addGlasses(
  'heart glasses',
  [0.32, 0.305, -0.005],
  g =>
    addFrame(
      g,
      pink,
      around(36, a => [
        Math.sin(a) ** 3 * 0.0203,
        (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.0013 + 0.0022,
      ]),
      { thick: 0.0021, out: 0.0105, hinge: 0.007, bridge: 0.0195 },
    ),
  'Love it!',
);

addGlasses(
  'sunglasses',
  [-0.39, 0, 0.08],
  g => {
    const outline = [
      [-0.0168, 0.0118],
      [0.002, 0.0142],
      [0.0202, 0.0158],
      [0.0212, 0.0095],
      [0.0176, -0.0075],
      [0.0095, -0.0165],
      [-0.0035, -0.0168],
      [-0.0135, -0.0095],
    ];
    const out = 0.0128;
    addFrame(g, frameBlack, outline, { thick: 0.0022, out, hinge: 0.012, bridge: 0.016 });
    [1, -1].forEach(s => {
      const { at, turn } = eyePlace(s);
      const lie = (shape, m, front, flip = 1) => {
        const p = vec(0, 0, out + front)
          .applyEuler(turn)
          .add(at)
          .sub(GLASSES_AT);
        mesh(shape.clone().scale(1, 1, flip), m, g, p.toArray(), [1, 1, 1], [turn.x, turn.y, turn.z]);
      };
      const edge = new THREE.CatmullRomCurve3(
        outline.map(([x, y]) => vec(s * x, y, 0)),
        true,
      ).getPoints(40);
      const lens = new THREE.ShapeGeometry(new THREE.Shape(edge.map(p => new THREE.Vector2(p.x, p.y))));
      lie(lens, darkGlass, 0);
      lie(lens, darkGlass, 0, -1);

      // light on the glass, on the same side in both
      const stripe = (x, w) =>
        new THREE.ShapeGeometry(
          new THREE.Shape(
            [
              [x, 0.0095],
              [x - 0.0062, -0.0045],
              [x - 0.0062 + w, -0.0045],
              [x + w, 0.0095],
            ].map(q => new THREE.Vector2(...q)),
          ),
        );
      lie(stripe(0.0045, 0.0036), shine, 0.0009);
    });
  },
  'So cool!',
);

// A ribbon beside one ear tuft. It is held by its knot too.
addHat(
  'hair bow',
  'head',
  [0.0165, 0.0595, 0.0265],
  [-0.32, 0.2, -0.3],
  [0.355, 0.217, 0],
  g => {
    const { g: loop } = bowLoop(0.0265, 0.0145, 0.0068);
    [1, -1].forEach(s => {
      mesh(loop, petal, g, [0, 0.001, 0], [1, 1, 1], [0, s < 0 ? Math.PI : 0, s * 0.14]);

      // a fold in each half, and the two ends of the ribbon
      mesh(bead, rose, g, [s * 0.0092, 0.0024, 0.0056], [0.0062, 0.0011, 0.0011], [0, s * 0.12, s * 0.2]);
      mesh(bead, rose, g, [s * 0.0085, -0.0105, -0.0005], [0.0044, 0.0095, 0.0018], [0.1, 0, s * 0.75]);
    });
    mesh(bead, rose, g, [0, 0, 0.0012], [0.0052, 0.0072, 0.0066]);
  },
  { cheer: 'So pretty!', hold: [0, 0, 0], reach: 0.06, grip: [0, 0, 0] },
);

// Straw in rings, one a little lighter than the next, with a ribbon and a daisy
addHat(
  'sun hat',
  'head',
  [0, 0.0535, -0.002],
  [-0.06, 0, 0.06],
  [0.395, 0.02, 0.055],
  g => {
    const ring = (r, y, i, flat) =>
      mesh(
        new THREE.TorusGeometry(r, 0.0031, 5, 34),
        i % 2 ? straw : strawDark,
        g,
        [0, y, 0],
        [1, 1.05, flat],
        [Math.PI / 2, 0, 0],
      );
    for (let i = 0; i < 5; i++) ring(0.0245 + i * 0.0052, 0.0012 - i * i * 0.00028, i, 0.45);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 1.45;
      ring(Math.max(0.002, Math.cos(a) ** 0.75 * 0.0222), 0.0075 + Math.sin(a) * 0.0215, i, 1);
    }
    mesh(softBall, straw, g, [0, 0.005, 0], [0.0238, 0.0245, 0.025]);
    mesh(new THREE.CylinderGeometry(0.0256, 0.0262, 0.0084, 36, 1, true), petal, g, [0, 0.0072, 0], [1, 1, 1.05]);

    // the daisy, on the ribbon
    const a = 0.62;
    const at = vec(Math.sin(a) * 0.0268, 0.0092, Math.cos(a) * 0.0281);
    const turn = new THREE.Euler(-0.1, a, 0, 'YXZ');
    const add = (m, x, y, z, size, tilt = 0) => {
      const o = mesh(tinyBead, m, g, vec(x, y, z).applyEuler(turn).add(at).toArray(), size);
      o.quaternion.setFromEuler(turn).multiply(new THREE.Quaternion().setFromAxisAngle(vec(0, 0, 1), tilt));
    };
    for (let i = 0; i < 9; i++) {
      const b = (i / 9) * Math.PI * 2;
      add(cloth, Math.cos(b) * 0.0064, Math.sin(b) * 0.0064, 0, [0.0045, 0.0023, 0.0014], b);
    }
    add(butter, 0, 0, 0.0009, [0.0034, 0.0034, 0.0024]);
  },
  { cheer: 'Hello, sunshine!' },
);
