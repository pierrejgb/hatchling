// More to wear: a bow tie, three pairs of glasses, a hair bow and a sun hat.

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { smooth, vec } from '../helpers.js';
import { bead, mat, mesh, softBall, tinyBead } from '../shapes.js';
import { eyePlace } from '../owl/model.js';
import { addHat, butter, cloth, petal } from './hats.js';

const royal = mat(0x3f5cc0);
const royalDark = mat(0x2b4193);
const brown = mat(0x7a3f24);
const pink = mat(0xe8558a);
const pinkGlass = mat(0xff5f9a, { transparent: true, opacity: 0.27, depthWrite: false });
const rose = mat(0xd8658c);
const frameBlack = mat(0x33323f);
const darkGlass = mat(0x15141f);
const shine = mat(0xaab4cc);
const silver = mat(0xd5dae6);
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

// The bow tie, right under the chin on a band around the neck. It is held by its knot and faces up a little.
const TIE_TILT = 0.28;
addHat(
  'bow tie',
  'neck',
  [0, 0.0925, 0.0475],
  [-TIE_TILT, 0, 0],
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
      vec(0, -0.0015, -0.042)
        .applyEuler(new THREE.Euler(TIE_TILT, 0, 0))
        .toArray(),
      [0.0335, 0.0375, 0.036],
      [Math.PI / 2 + TIE_TILT, 0, 0],
    );
  },
  { cheer: 'Very dapper!', hold: [0, 0, 0], grip: [0, 0, 0], nod: 0.08 },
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

// The arms and the bridge. hinge: where the arms start, bridge: where the bridge does, both around the eye
function addArms(g, m, { thick, out, hinge, bridge }) {
  [1, -1].forEach(s => {
    // the arm goes around the side of the head and ends in the feathers
    const arm = [vec(s * 0.0495, 0.0268, 0.022), vec(s * 0.0533, 0.0262, 0.005), vec(s * 0.0495, 0.0235, -0.006)].map(
      p => p.sub(GLASSES_AT),
    );
    mesh(tube([beforeEye(s, ...hinge, out), ...arm], thick * 0.85, false, 12), m, g);
  });
  const side = beforeEye(1, ...bridge, out);
  const middle = vec(0, side.y + 0.0022, side.z + 0.0012);
  mesh(tube([side, middle, vec(-side.x, side.y, side.z)], thick, false, 10), m, g);
}

// a flat shape in front of an eye
function lie(g, m, s, shape, out) {
  const { turn } = eyePlace(s);
  mesh(shape, m, g, beforeEye(s, 0, 0, out).toArray(), [1, 1, 1], [turn.x, turn.y, turn.z]);
}

const flatShape = (points, s) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(s * x, y)));

// A thick frame with soft edges, between two outlines around the eye, and the glass in it
function addRims(g, m, glass, outer, inner, out) {
  const soft = 0.0009;
  [1, -1].forEach(s => {
    const shape = flatShape(outer, s);
    shape.holes.push(flatShape(inner, s));
    const rim = new THREE.ExtrudeGeometry(shape, {
      depth: 0.0018,
      bevelThickness: soft,
      bevelSize: soft,
      bevelOffset: -soft,
      bevelSegments: 2,
    });
    rim.deleteAttribute('normal');
    rim.deleteAttribute('uv');
    const smoothRim = mergeVertices(rim, 1e-6);
    smoothRim.computeVertexNormals();
    smoothRim.setAttribute('uv', new THREE.Float32BufferAttribute(smoothRim.attributes.position.count * 2, 2));
    lie(g, m, s, smoothRim, out - 0.0009);

    // to be seen from the front and from behind
    lie(g, glass, s, new THREE.ShapeGeometry(flatShape(inner, s)), out);
    lie(g, glass, s, new THREE.ShapeGeometry(flatShape(inner, -s)).rotateY(Math.PI), out);
  });
}

const addGlasses = (title, home, make, cheer) =>
  addHat(title, 'face', GLASSES_AT.toArray(), [0, 0, 0], home, make, {
    cheer,
    hold: [0, 0, 0.004],
    grip: [0, 0, 0],
    plural: true,
  });

const around = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2));

// the outline of a heart, with round tips. wide: how much is added all around
function heart(wide) {
  const at = (p, i) => p[(i + p.length) % p.length];
  let p = around(72, a => [
    Math.sin(a) ** 3 * 0.0232 + 0.0008,
    (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.00142 + 0.0024,
  ]);
  for (let k = 0; k < 6; k++) p = p.map((q, i) => q.map((v, j) => (at(p, i - 1)[j] + 2 * v + at(p, i + 1)[j]) / 4));
  return p.map(([x, y], i) => {
    const [dx, dy] = at(p, i + 1).map((v, j) => v - at(p, i - 1)[j]);
    const k = wide / Math.hypot(dx, dy);
    return [x - dy * k, y + dx * k];
  });
}

// a shape with straight sides and round corners: [x, y, how round]
function cornered(corners) {
  const q = new THREE.Path();
  corners.forEach(([x, y, r], i) => {
    const toward = ([a, b]) => {
      const k = r / Math.hypot(a - x, b - y);
      return [x + (a - x) * k, y + (b - y) * k];
    };
    q[i ? 'lineTo' : 'moveTo'](...toward(corners.at(i - 1)));
    q.quadraticCurveTo(x, y, ...toward(corners[(i + 1) % corners.length]));
  });
  return q.getPoints(7).map(p => [p.x, p.y]);
}

addGlasses(
  'round glasses',
  [-0.33, 0.28, -0.005],
  g => {
    const out = 0.0075;
    [1, -1].forEach(s => {
      const rim = around(24, a => beforeEye(s, Math.cos(a) * 0.0184, Math.sin(a) * 0.0184, out));
      mesh(tube(rim, 0.0018, true, 48), brown, g);
    });
    addArms(g, brown, { thick: 0.0018, out, hinge: [0.0184, 0.004], bridge: [-0.0178, 0.0045] });
  },
  'So wise!',
);

addGlasses(
  'heart glasses',
  [0.32, 0.305, -0.005],
  g => {
    const out = 0.0125;
    addRims(g, pink, pinkGlass, heart(0.0022), heart(-0.0022), out);
    addArms(g, pink, { thick: 0.0025, out, hinge: [0.0228, 0.0088], bridge: [-0.0188, 0.0085] });
  },
  'Love it!',
);

// Straight on top, wider there than below
addGlasses(
  'sunglasses',
  [-0.39, 0, 0.08],
  g => {
    const out = 0.0132;
    const outer = cornered([
      [-0.0187, 0.0135, 0.0035],
      [0.0238, 0.0155, 0.003],
      [0.0172, -0.0172, 0.0115],
      [-0.015, -0.0178, 0.0105],
    ]);
    const inner = cornered([
      [-0.0152, 0.0085, 0.0035],
      [0.0186, 0.0099, 0.004],
      [0.0143, -0.0143, 0.0095],
      [-0.0125, -0.0148, 0.0085],
    ]);
    addRims(g, frameBlack, darkGlass, outer, inner, out);
    addArms(g, frameBlack, { thick: 0.0027, out, hinge: [0.022, 0.0125], bridge: [-0.0165, 0.0088] });

    // light on the glass, on the same side in both, and a rivet on each corner
    const stripe = new THREE.ShapeGeometry(
      flatShape(
        [
          [0.0045, 0.0068],
          [-0.0008, -0.0052],
          [0.0026, -0.0052],
          [0.0079, 0.0068],
        ],
        1,
      ),
    );
    [1, -1].forEach(s => {
      lie(g, shine, s, stripe, out + 0.0006);
      mesh(tinyBead, silver, g, beforeEye(s, 0.0196, 0.0124, out + 0.0017).toArray(), [0.0011, 0.0011, 0.0006]);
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
  [0, 0.055, -0.002],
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
    const wide = i => 0.0245 + i * 0.0052;
    const high = i => 0.0012 - i * i * 0.00028;
    for (let i = 0; i < 5; i++) ring(wide(i), high(i), i, 0.45);

    // under the rings of the brim, so nothing shows between them: out along the lower side, and back along the upper one
    const under = [0, 1, 2, 3, 4].map(i => new THREE.Vector2(wide(i), high(i)));
    const back = under.map(q => new THREE.Vector2(q.x, q.y + 0.0004)).reverse();
    mesh(new THREE.LatheGeometry([...under, ...back], 34), strawDark, g, [0, 0, 0], [1, 1, 1.05]);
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
