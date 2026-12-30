// Dots on the hands, and a beam and a dot wherever pointing does something.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { smooth, vec } from '../helpers.js';
import { root } from '../scene.js';
import { ball, mesh } from '../shapes.js';
import { hands, headPos, headWorld, MOUSE, palmUp } from './hands.js';
import { isCarrying } from './reach.js';

export const handDots = hands.map(() =>
  mesh(
    ball,
    new THREE.MeshBasicMaterial({ color: 0xffd95a, transparent: true, opacity: 0.75 }),
    root,
    [0, 0, 0],
    [0.006, 0.006, 0.006],
  ),
);

// Pointers: a short beam from the hand and a dot where it lands, whenever pointing does something. Faint while it is
// aimed at nothing in particular.
const BEAM = 0.45;

export const pointerMaterial = o =>
  new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, ...o });

export const withTint = (g, f) => {
  const p = g.attributes.position;
  const c = [];
  for (let i = 0; i < p.count; i++) c.push(...f(vec().fromBufferAttribute(p, i)));
  return g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));
};

const beamGeo = withTint(
  new THREE.CylinderGeometry(0.0009, 0.0024, 1, 8, 8, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2),
  p => [1, 0.96, 0.8, Math.min(1, -p.z * 7) * (1 + p.z) ** 0.8 * 0.95],
);

const dotGeo = mergeGeometries([
  withTint(new THREE.RingGeometry(0.9, 1.5, 28), () => [0.09, 0.1, 0.2, 0.6]),
  withTint(new THREE.CircleGeometry(1, 28).translate(0, 0, 0.01), () => [1, 0.85, 0.35, 1]),
]);

export const beams = hands.slice(0, MOUSE).map(() => {
  const b = {
    line: mesh(beamGeo, pointerMaterial(), root),
    dot: mesh(dotGeo, pointerMaterial({ depthTest: false }), root),
    want: 0,
    hit: null,
    at: vec(),
  };
  b.dot.renderOrder = 20;
  b.line.visible = b.dot.visible = false;
  return b;
});

// for this moment only. hit: where it lands, if that is anything
export const showPointer = (h, want, hit = null) => {
  const b = beams[h.i];
  if (b) {
    b.want = Math.max(b.want, want);
    if (hit) b.hit = hit;
  }
};

export function animatePointers(dt) {
  beams.forEach((b, i) => {
    const h = hands[i];
    const far = b.hit ? h.origin.distanceTo(b.hit) : BEAM;

    // so close to a surface, touching takes over
    const near = h.src?.hand ? smooth(far, 0.05, 0.13) : smooth(far, 0.02, 0.05);
    const want = h.active && h.points && !h.flat && !palmUp(h) && !h.petting && !isCarrying(h) ? b.want : 0;
    const k = 1 - Math.exp(-14 * dt);
    const line = b.line.material;
    const dot = b.dot.material;
    line.opacity += (want * near - line.opacity) * k;
    dot.opacity += ((want && b.hit ? 1 : 0) - dot.opacity) * k;
    b.line.visible = line.opacity > 0.02;
    b.dot.visible = dot.opacity > 0.02;
    if (h.active && h.points) {
      b.line.position.copy(h.origin);
      b.line.quaternion.setFromUnitVectors(vec(0, 0, -1), h.dir);
      b.line.scale.set(1, 1, Math.max(0.01, Math.min(BEAM, far)));
    }
    if (b.hit) {
      b.at.copy(b.hit);
      b.dot.position.copy(b.hit);
      b.dot.scale.setScalar(b.hit.distanceTo(headPos) * (h.pinch ? 0.0055 : 0.0075));
      b.dot.lookAt(headWorld);
    }
    b.want = 0;
    b.hit = null;
  });
}
