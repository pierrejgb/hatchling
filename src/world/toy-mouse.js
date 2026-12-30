// The squeaky toy mouse.

import * as THREE from 'three';
import { TOY_COLORS } from '../settings.js';
import { vec } from '../helpers.js';
import { root } from '../scene.js';
import { ball, bead, fuse, mesh, recolored } from '../shapes.js';
import { black } from '../owl/paint.js';
import { thisOwl } from '../owl/links.js';
import { cloth, coral } from './hats.js';

// mode: home (on its shelf), held (in a hand), air (tossed), down (landed, the owl is on its way), beak (being brought
// back)
export const toy = {
  g: new THREE.Group(),
  mode: 'home',
  by: null, // the hand that holds it
  aimed: false, // held by a mouse or a finger, which aim instead of throwing
  far: false, // it was pointed at from a distance
  lift: 0, // how far it rises when somebody is about to take it
  t: 0, // seconds in this mode
  home: vec(0.215, 0.189, -0.01),
  start: vec(), // where it was picked up
  from: vec(), // the flight of a toss: from, to, how fast it goes up, and how long it takes
  to: vec(),
  stand: vec(), // where the owl stands to pick it up
  rise: 0,
  time: 1,
  due: false, // the owl still has to bring it to a hand
  rest: 0,
  fetched: 0, // how often it was tossed
  brought: 0, // how often the owl has brought it back
  coming: false, // the owl is on its way back with it
};

export const TOY_SCALE = 1.3;
export const TAIL = 0.054;
const toyMain = recolored(0xffffff);
const toyTrim = recolored(0xffffff);

export const toyShade = mesh(
  new THREE.CircleGeometry(0.035, 24),
  new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }),
  root,
  [0, 0, 0],
  [1, 1, 1],
  [-Math.PI / 2, 0, 0],
);

{
  // +z is its nose
  const g = toy.g;
  root.add(g);
  g.visible = toyShade.visible = false;
  mesh(ball, toyMain, g, [0, 0, -0.003], [0.0145, 0.0132, 0.021]);
  mesh(ball, toyMain, g, [0, -0.001, 0.0135], [0.0098, 0.0092, 0.0145], [0.12, 0, 0]);
  mesh(bead, coral, g, [0, -0.002, 0.0285], [0.0029, 0.0027, 0.0025]);
  mesh(ball, toyTrim, g, [0.0045, 0.0052, -0.009], [0.0088, 0.0086, 0.0095]); // a sewn-on patch
  [-1, 1].forEach(s => {
    mesh(ball, toyMain, g, [s * 0.0098, 0.0118, 0.0065], [0.0082, 0.0082, 0.0024], [-0.15, s * 0.35, 0]);
    mesh(ball, toyTrim, g, [s * 0.0101, 0.0117, 0.0082], [0.0056, 0.0056, 0.0016], [-0.15, s * 0.35, 0]);
    mesh(bead, black, g, [s * 0.0062, 0.0042, 0.0205], [0.0021, 0.0024, 0.0019]);
  });

  // stitches
  for (let i = 0; i < 5; i++) {
    mesh(
      bead,
      cloth,
      g,
      [-0.0075 - Math.sin(i * 0.8) * 0.0012, 0.0098 - i * 0.0004, -0.013 + i * 0.0042],
      [0.0019, 0.0007, 0.0006],
      [0, 0.2, 0.6],
    );
  }
  mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        vec(0, -0.002, -0.022),
        vec(0.004, -0.004, -0.031),
        vec(-0.0045, -0.003, -0.042),
        vec(0, 0, -TAIL),
      ]),
      20,
      0.0017,
      7,
    ),
    toyTrim,
    g,
  );
  mesh(bead, toyTrim, g, [0, 0, -TAIL], [0.0027, 0.0027, 0.0027]);
  fuse(g);
}

export function resetToy() {
  Object.assign(toy, { mode: 'home', by: null, t: 0, due: false, rest: 0, fetched: 0, brought: 0, coming: false });
  toy.g.visible = toyShade.visible = false;
  toy.g.position.copy(toy.home);
  toy.g.scale.setScalar(0.001);
  const [a, b] = TOY_COLORS[(thisOwl.first + thisOwl.last) % TOY_COLORS.length];
  toyMain.color.set(a);
  toyTrim.color.set(b);
}

export const setToyMode = mode => {
  toy.mode = mode;
  toy.t = 0;
};
