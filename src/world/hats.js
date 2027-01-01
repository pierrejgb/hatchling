// The hats and the scarf.

import * as THREE from 'three';
import { game } from '../state.js';
import { clamp, vec } from '../helpers.js';
import { root } from '../scene.js';
import { bead, fuse, limb, mat, mesh, painted, shapeFrom, softBall, tinyBead } from '../shapes.js';
import { FULL_TURN } from './egg.js';
import { body, head } from '../owl/model.js';

// Each one is modeled where the owl wears it: hats around the top of the head (between the ear tufts), the scarf around
// the neck. The bow tie, glasses, hair bow and sun hat are in glasses-and-bows.js.
export const hats = [];
export const coral = mat(0xe8604c);
export const butter = mat(0xffd978);
export const mint = mat(0x58c4ae);
const hatBlack = mat(0x2b2a3a, { roughness: 0.6 });
export const cloth = mat(0xfff1da);
export const leafGreen = mat(0x6fae5c);
export const petal = mat(0xf59ab5);
const gown = mat(0x1f6b4c);
const tweed = mat(0xc39a66);
const tweedDark = mat(0x8f6a43);
const wizard = mat(0x4b3fa6);
const linen = mat(0xfffbf2);
const crownGold = mat(0xffc23d, { roughness: 0.3, emissive: 0x8a5200, emissiveIntensity: 0.35 });

// the grown owl's size, so nothing changes size when it is put on
export const HAT_SCALE = 1.4;

// slot: 'head', 'face' or 'neck', one thing at a time on each; home: its place on the branches; prize: what the sign
// says about a hat the owl has to earn; cheer: said when it is put on; hold: where to take hold of it on the owl, from
// its spot; reach: from how far; grip: where to take hold of it on its branch; plural: 'glasses', not 'a glasses';
// nod: how far the owl can lower its head with it on
export function addHat(
  title,
  slot,
  spot,
  turn,
  home,
  make,
  {
    prize = null,
    cheer = 'Very fancy!',
    hold = [0, 0.016, 0],
    reach = slot === 'head' ? 0.085 : 0.06,
    grip = [0, 0.02, 0],
    plural = false,
    nod = 0.4,
  } = {},
) {
  const g = new THREE.Group();
  make(g);
  fuse(g);
  g.visible = false;
  root.add(g);
  hats.push({
    g,
    title,
    slot,
    spot: vec(...spot),
    turn: new THREE.Euler(...turn),
    home: vec(...home),
    by: null,
    worn: false,
    away: true,
    prize,
    cheer,
    hold: vec(...hold),
    reach,
    grip: vec(...grip),
    plural,
    nod,
    got: !prize,
    isNew: false,
  });
}

addHat(
  'party hat',
  'head',
  [0, 0.0585, 0.001],
  [-0.08, 0, 0.1],
  [-0.185, 0.024, 0.13],
  g => {
    for (let i = 0; i < 5; i++) {
      mesh(
        new THREE.CylinderGeometry(0.0172 * (1 - (i + 1) / 5.4), 0.0172 * (1 - i / 5.4), 0.0082, 24),
        i % 2 ? butter : mint,
        g,
        [0, 0.0041 + i * 0.0082, 0],
      );
    }
    mesh(bead, coral, g, [0, 0.043, 0], [0.0062, 0.0062, 0.0062]);
    for (let i = 0; i < 14; i++) {
      mesh(
        tinyBead,
        coral,
        g,
        [Math.cos((i / 14) * 6.283) * 0.0172, 0.0005, Math.sin((i / 14) * 6.283) * 0.0172],
        [0.0034, 0.0028, 0.0034],
      );
    }
  },
  { cheer: 'Party time!' },
);

addHat(
  'top hat',
  'head',
  [0, 0.0585, -0.001],
  [-0.1, 0, -0.12],
  [-0.262, 0.062, 0.085],
  g => {
    mesh(new THREE.CylinderGeometry(0.0255, 0.0255, 0.0022, 32), hatBlack, g, [0, 0.001, 0]);
    mesh(new THREE.TorusGeometry(0.0255, 0.0018, 8, 32), hatBlack, g, [0, 0.0016, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    mesh(new THREE.CylinderGeometry(0.0185, 0.0158, 0.028, 28), hatBlack, g, [0, 0.0155, 0]);
    mesh(new THREE.CylinderGeometry(0.0167, 0.0163, 0.0062, 28), coral, g, [0, 0.0055, 0]);
  },
  { cheer: 'Very fancy!' },
);

addHat(
  'flower crown',
  'head',
  [0, 0.05, -0.002],
  [-0.16, 0, 0],
  [-0.215, 0.138, 0.03],
  g => {
    mesh(
      new THREE.TorusGeometry(1, 0.075, 8, 40),
      leafGreen,
      g,
      [0, 0, 0],
      [0.0375, 0.0335, 0.036],
      [Math.PI / 2, 0, 0],
    );

    // five petals and a middle, facing outward
    for (let i = 0; i < 9; i++) {
      const a = ((i + 0.5) / 9) * Math.PI * 2 + Math.PI / 2;
      const f = new THREE.Group();
      const big = i % 2 ? 0.85 : 1.1;
      f.position.set(Math.cos(a) * 0.039, 0.002, Math.sin(a) * 0.035);
      f.rotation.set(-0.5, Math.PI / 2 - a, 0, 'YXZ');
      f.updateMatrix();
      const add = (m, p, r) => {
        const o = mesh(tinyBead, m, g);
        o.scale.set(...r);
        o.position.set(...p);
        o.updateMatrix();
        o.matrix.premultiply(f.matrix);
        o.matrix.decompose(o.position, o.quaternion, o.scale);
      };
      for (let k = 0; k < 5; k++) {
        add(
          [cloth, petal, coral][i % 3],
          [Math.cos(k * 1.2566) * 0.0042 * big, Math.sin(k * 1.2566) * 0.0042 * big, 0],
          [0.0032 * big, 0.0032 * big, 0.0016],
        );
      }
      add(butter, [0, 0, 0.0012], [0.0026 * big, 0.0026 * big, 0.0018]);
    }
  },
  { cheer: 'So lovely!' },
);

// One piece of knitted cloth. shape(u, v): a point of it, from 0 to 1 along the cloth and around it. The stripes are only
// colors, so its folds run on underneath them. along, around: how many points in a stripe
function knit(g, shape, colors, stripes, along, around) {
  const list = { position: [], normal: [], color: [] };
  const index = [];
  const e = 0.002;
  const out = (u, at) => {
    const v = clamp(at, 2 * e, 1 - 2 * e); // it may come to a point at its ends, and a point faces nowhere
    const a = shape(u + e, v).sub(shape(u - e, v));
    return a.cross(shape(u, v + e).sub(shape(u, v - e))).normalize();
  };
  for (let k = 0; k < stripes; k++) {
    const c = colors[k % colors.length].color;
    const first = list.position.length / 3;
    for (let i = 0; i <= along; i++) {
      for (let j = 0; j <= around; j++) {
        const u = (k + i / along) / stripes;
        const v = j / around;
        list.position.push(...shape(u, v));
        list.normal.push(...out(u, v));
        list.color.push(c.r, c.g, c.b);
        if (i === along || j === around) continue;
        const a = first + i * (around + 1) + j;
        const b = a + around + 1;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  mesh(shapeFrom(list, index), painted, g);
}

// around the neck: a soft, flat roll with a fold in it, and stripes that lean a little
function scarfRoll(u, v) {
  const b = v * FULL_TURN;
  const a = u * FULL_TURN + 0.055 * Math.sin(b) + 0.35;
  const out = Math.cos(b);
  const up = Math.sin(b);
  const puff = 1 + 0.06 * Math.sin(a * 3 + 1);
  const fold = Math.exp(-(((up - 0.18 - 0.34 * Math.sin(a * 2 + 0.6)) / 0.24) ** 2)) * Math.max(0, out);
  const wide = 0.0071 * Math.sign(out) * Math.abs(out) ** 0.8 * puff - 0.0017 * fold - 0.0011 * up;
  const high = 0.0084 * Math.sign(up) * Math.abs(up) ** 0.9 * puff + Math.sin(a * 2) * 0.0006;
  return vec(Math.sin(a) * (0.0425 + wide), high, Math.cos(a) * (0.0395 + wide));
}

// closed at the top and the bottom
function scarfKnot(u, v) {
  const a = u * FULL_TURN;
  const b = Math.PI * (1 - v);
  const r = Math.sin(b) ** 0.85 * (1 + 0.07 * Math.cos(a * 4 + v * 2.2));
  return vec(0.0155 + Math.sin(a) * r * 0.0078, -0.0005 + Math.cos(b) * 0.0098, 0.0447 + Math.cos(a) * r * 0.0064);
}

// An end that hangs down over the belly: flat, with a soft wave and a fringe. front: how far it lies on top
function scarfEnd(g, { x, lean, long, wave, colors, front }) {
  const at = (u, w) => {
    const d = 0.004 + long * u;
    const side = w * (0.0046 + 0.0032 * Math.min(1, u * 2.2));
    return vec(
      x - Math.sin(lean) * d + Math.cos(lean) * side,
      -d - Math.sin(lean) * side,
      0.0482 + front - d * d * 0.1 + 0.0011 * Math.sin(w * 2.6 + wave + u * 2.5) - 0.0012 * w * w,
    );
  };
  const flat = (u, v) => {
    const b = v * FULL_TURN;
    const w = Math.sin(b);
    return at(u, Math.sign(w) * Math.abs(w) ** 0.7).add(vec(0, 0, Math.cos(b) * 0.0011));
  };
  knit(g, flat, colors, 5, 3, 12);

  // its lower edge, between front and back
  const rim = Array.from({ length: 12 }, (_, i) => flat(1, i / 12).toArray());
  const index = rim.flatMap((_, i) => [12, (i + 1) % 12, i]);
  mesh(shapeFrom({ position: [...rim, at(1, 0).toArray()].flat() }, index), colors[0], g);
  for (let i = 0; i < 5; i++) {
    const from = at(0.94, (i - 2) / 2.3).toArray(); // inside the cloth
    limb(g, from, at(1.13 + 0.02 * (i % 2), (i - 2) / 2.1).toArray(), 0.0005, 0.001, colors[0], 5);
  }
}

addHat(
  'scarf',
  'neck',
  [0, 0.0875, 0.001],
  [0.1, 0, 0],
  [-0.25, 0.23, -0.01],
  g => {
    knit(g, scarfRoll, [coral, cloth], 18, 4, 16);
    knit(g, scarfKnot, [coral], 1, 22, 10);
    scarfEnd(g, { x: 0.0118, lean: 0.23, long: 0.036, wave: 0, colors: [cloth, coral], front: 0.001 });
    scarfEnd(g, { x: 0.0188, lean: -0.13, long: 0.043, wave: 1.7, colors: [coral, cloth], front: 0.0022 });
  },
  { cheer: 'So cozy!', hold: [0.016, -0.0035, 0.045], grip: [0, 0, 0] }, // by its knot
);

// Hats the owl earns. They are never its favorite, because they aren't there from the start.
addHat(
  'graduation cap',
  'head',
  [0, 0.056, -0.001],
  [-0.12, 0, 0.07],
  [0.345, 0.135, 0.045],
  g => {
    mesh(new THREE.CylinderGeometry(0.0195, 0.0215, 0.012, 28), gown, g, [0, 0.005, 0]);
    mesh(new THREE.CylinderGeometry(0.0219, 0.0219, 0.003, 28), butter, g, [0, 0.0008, 0]);
    mesh(new THREE.BoxGeometry(0.052, 0.0026, 0.052), gown, g, [0, 0.0122, 0], [1, 1, 1], [0, Math.PI / 4, 0]);
    mesh(bead, butter, g, [0, 0.0142, 0], [0.0032, 0.0018, 0.0032]);

    // the tassel
    limb(g, [0, 0.0145, 0], [0.0165, 0.0142, 0.0185], 0.001, 0.001, butter);
    limb(g, [0.0165, 0.0142, 0.0185], [0.0172, 0.001, 0.0198], 0.001, 0.001, butter);
    mesh(bead, butter, g, [0.0172, 0.0005, 0.0198], [0.0025, 0.0025, 0.0025]);
    mesh(new THREE.CylinderGeometry(0.0018, 0.0039, 0.0115, 10), butter, g, [0.0172, -0.0062, 0.0198]);
  },
  {
    prize: {
      won: n => n + ' is an expert at fetch and has earned a graduation cap!',
      on: n => ['So smart!', n + ' is top of the class.'],
    },
  },
);

addHat(
  'detective hat',
  'head',
  [0, 0.0535, -0.001],
  [-0.1, 0, -0.06],
  [-0.345, 0.098, 0.06],
  g => {
    const dome = (i, m) =>
      mesh(
        new THREE.SphereGeometry(1, 6, 10, (i * Math.PI) / 4, Math.PI / 4, 0, Math.PI / 2),
        m,
        g,
        [0, 0.001, 0],
        [0.0255, 0.0245, 0.027],
      );
    for (let i = 0; i < 8; i++) dome(i, i % 2 ? tweed : tweedDark);
    mesh(new THREE.CylinderGeometry(0.0262, 0.0262, 0.0036, 32), tweedDark, g, [0, 0.0018, 0], [1, 1, 1.055]);

    // a brim in front and behind, and ear flaps
    [1, -1].forEach(s => {
      mesh(softBall, tweed, g, [0, 0.0006, s * 0.0275], [0.0195, 0.0021, 0.0165], [s * 0.2, 0, 0]);
      mesh(softBall, tweedDark, g, [s * 0.0215, 0.0135, 0], [0.0042, 0.0125, 0.0125], [0, 0, s * 0.5]);
    });
    [1, -1].forEach(s => {
      mesh(bead, coral, g, [s * 0.0062, 0.0262, 0.0005], [0.0062, 0.0028, 0.0036], [0, 0, s * 0.35]);
      limb(g, [s * 0.002, 0.0262, 0.001], [s * 0.0065, 0.0228, 0.0085], 0.0013, 0.0017, coral);
    });
    mesh(bead, coral, g, [0, 0.0262, 0.0008], [0.0027, 0.0027, 0.0027]);
  },
  {
    prize: {
      won: n => n + ' is a master hunter and earned a detective hat!',
      on: n => ['Case closed!', 'No moth can hide from ' + n + '.'],
    },
  },
);

// a bent cone: a tube along a path that gets thinner
function taper(points, radii, m, parent, around = 26) {
  const path = new THREE.CatmullRomCurve3(points.map(p => vec(...p)));
  const n = 22;
  const g = new THREE.TubeGeometry(path, n, 1, around);
  const p = g.attributes.position;
  const c = vec();
  const v = vec();
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / (around + 1)) / n;
    const at = t * (radii.length - 1);
    const k = Math.min(radii.length - 2, Math.floor(at));
    path.getPointAt(t, c);
    v.fromBufferAttribute(p, i)
      .sub(c)
      .multiplyScalar(radii[k] + (radii[k + 1] - radii[k]) * (at - k))
      .add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return mesh(g, m, parent);
}

const starPatch = (() => {
  const q = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    const r = i % 2 ? 0.45 : 1;
    q[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  return new THREE.ShapeGeometry(q);
})();

addHat(
  'wizard hat',
  'head',
  [0, 0.0565, -0.001],
  [-0.12, 0, -0.06],
  [0.25, 0.2, -0.015],
  g => {
    mesh(softBall, wizard, g, [0, 0.0008, 0], [0.0285, 0.0024, 0.0285]);
    taper(
      [
        [0, 0, 0],
        [0.0005, 0.017, 0],
        [0.002, 0.033, -0.001],
        [0.0085, 0.0465, -0.002],
        [0.0195, 0.0515, -0.002],
      ],
      [0.0185, 0.0138, 0.0092, 0.0055, 0.0012],
      wizard,
      g,
    );
    mesh(new THREE.CylinderGeometry(0.0179, 0.0189, 0.0052, 30, 1, true), butter, g, [0, 0.0042, 0]);
    mesh(bead, butter, g, [0.0195, 0.0515, -0.002], [0.0032, 0.0032, 0.0032]);
    [
      [0.25, 0.0135, 0.0158, 0.0046],
      [-0.62, 0.0205, 0.0138, 0.0034],
      [0.95, 0.024, 0.0126, 0.0031],
      [0.02, 0.0285, 0.0115, 0.0037],
      [2.4, 0.016, 0.0151, 0.0042],
      [3.6, 0.0255, 0.0121, 0.0036],
      [-1.75, 0.013, 0.0159, 0.004],
    ].forEach(
      ([a, y, r, big]) =>
        (mesh(
          starPatch,
          butter,
          g,
          [Math.sin(a) * r + 0.0006, y, Math.cos(a) * r],
          [big, big, big],
          [-0.28 * Math.cos(a), a, a * 1.7],
        ).rotation.order = 'YXZ'),
    );
  },
  { cheer: 'Abracadabra!' },
);

addHat(
  "chef's hat",
  'head',
  [0, 0.056, -0.001],
  [-0.1, 0, 0.08],
  [0.275, 0.05, 0.09],
  g => {
    mesh(new THREE.CylinderGeometry(0.0184, 0.0174, 0.0175, 30), linen, g, [0, 0.0085, 0]);
    mesh(new THREE.TorusGeometry(0.0176, 0.0011, 8, 34), linen, g, [0, 0.0008, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      mesh(softBall, linen, g, [Math.cos(a) * 0.0158, 0.0242, Math.sin(a) * 0.0158], [0.0092, 0.0088, 0.0092]);
    }
    mesh(softBall, linen, g, [0, 0.0265, 0], [0.0205, 0.0098, 0.0205]);
  },
  { cheer: 'Order up!' },
);

addHat(
  'crown',
  'head',
  [0, 0.0565, -0.001],
  [-0.1, 0, 0.05],
  [0.195, 0.135, 0.06],
  g => {
    mesh(softBall, coral, g, [0, 0.0065, 0], [0.0172, 0.0115, 0.0172]);
    mesh(new THREE.CylinderGeometry(0.0205, 0.0192, 0.0078, 36, 1, true), crownGold, g, [0, 0.0039, 0]);
    mesh(new THREE.CylinderGeometry(0.0188, 0.0178, 0.0078, 36, 1, true).scale(-1, 1, 1), crownGold, g, [0, 0.0039, 0]);
    [0.0003, 0.0078].forEach((y, i) =>
      mesh(
        new THREE.TorusGeometry(i ? 0.0197 : 0.0186, 0.0011, 8, 40),
        crownGold,
        g,
        [0, y, 0],
        [1, 1, 1],
        [Math.PI / 2, 0, 0],
      ),
    );
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const x = Math.sin(a);
      const z = Math.cos(a);
      mesh(
        new THREE.ConeGeometry(0.0062, 0.0135, 4),
        crownGold,
        g,
        [x * 0.0205, 0.0143, z * 0.0205],
        [1, 1, 0.34],
        [0.12, a, 0],
      ).rotation.order = 'YXZ';
      mesh(bead, crownGold, g, [x * 0.0214, 0.0218, z * 0.0214], [0.0024, 0.0024, 0.0024]);
      mesh(bead, [coral, mint, petal][i % 3], g, [x * 0.0203, 0.0042, z * 0.0203], [0.0026, 0.0026, 0.0026]);
    }
  },
  {
    prize: {
      won: n => n + ' has every stamp and earned a crown!',
      on: n => ['All hail ' + n + '!', 'You collected every stamp. What a royal owl!'],
    },
  },
);

export function earnHat(title) {
  const hat = hats.find(x => x.title === title);
  if (!hat.got) {
    hat.got = hat.isNew = true;
    game.newHats.push({ hat, t: 0 });
  }
}

export const wearer = hat => (hat.slot === 'neck' ? body : head);

export function putOn(hat) {
  hats.forEach(o => {
    if (o !== hat && o.worn && o.slot === hat.slot) takeOff(o);
  });
  wearer(hat).add(hat.g);
  hat.g.position.copy(hat.spot);
  hat.g.rotation.copy(hat.turn);
  hat.g.scale.setScalar(1);
  hat.worn = true;
  hat.by = null;
}

export function takeOff(hat) {
  if (hat.worn) {
    root.attach(hat.g);
    hat.worn = false;
  }
}

export const upright = new THREE.Quaternion();
