// The cracks in the egg. They lie on the shell, and every point of them knows when it is its turn, so they grow, open and
// taper by themselves.

import * as THREE from 'three';
import { fixedDice, smooth } from '../helpers.js';
import { shapeFrom } from '../shapes.js';
import { crackEdge, egg, eggOut, eggPoint, FULL_TURN, TEETH } from './egg.js';

// far: how far they have grown, from 0 to 1. glow: how much light comes out, from 0 to 1
export const cracks = { far: { value: 0 }, glow: { value: 0 } };

// the owl pecks here, at the side of the player
const FRONT = Math.PI / 2;

const dice = fixedDice(77);

// begin: when it is a point's turn. aside: which way it goes when the crack opens. deep: 1 in the middle, 0 at the edges
const list = { position: [], aside: [], begin: [], deep: [] };
const index = [];

// The points of a crack from corner to corner, close enough together to follow the shell
function pointsAlong(corners) {
  const line = [[...corners[0], true]];
  corners.slice(1).forEach(([th, ph], i) => {
    const [th0, ph0] = corners[i];
    const steps = Math.max(2, Math.ceil(Math.hypot(th - th0, ph - ph0) / 0.045));
    for (let k = 1; k <= steps; k++) {
      line.push([th0 + ((th - th0) * k) / steps, ph0 + ((ph - ph0) * k) / steps, k === steps]);
    }
  });
  return line;
}

// One crack. corners: where it goes, as [from the top, around the egg]. from, to: when it begins and ends.
// wide: half of its width where it begins and where it ends
function crack(corners, [from, to], [wide, narrow]) {
  const line = pointsAlong(corners);
  const at = line.map(([th, ph]) => eggPoint(th, ph, 1.004));
  line.forEach(([th, ph, corner], i) => {
    const u = i / (line.length - 1);
    const along = at[Math.min(i + 1, at.length - 1)].clone().sub(at[Math.max(i - 1, 0)]);
    const w = (wide + (narrow - wide) * u) * (corner ? 1.15 : dice(0.7, 1.05));
    const side = along.cross(eggOut(th, ph)).normalize().multiplyScalar(w);
    const first = list.position.length / 3;
    for (const k of [-1, 0, 1]) {
      list.position.push(...at[i]);
      list.aside.push(side.x * k, side.y * k, side.z * k);
      list.begin.push(from + (to - from) * u);
      list.deep.push(k ? 0 : 1);
    }
    if (!i) return;
    for (const a of [first, first + 1]) index.push(a - 3, a, a - 2, a - 2, a, a + 1);
  });
}

// it begins with a small star, where the owl pecks
const firstPeck = [crackEdge(FRONT), FRONT];
for (const [a, long] of [
  [-1.45, 0.16],
  [1.35, 0.13],
  [2.75, 0.1],
]) {
  const [th, ph] = firstPeck;
  crack(
    [
      firstPeck,
      [th + Math.sin(a) * long * 0.55 + dice(-0.02, 0.02), ph + Math.cos(a) * long * 0.5],
      [th + Math.sin(a) * long, ph + Math.cos(a) * long],
    ],
    [0, 0.16],
    [0.0011, 0],
  );
}

// A side branch from a tooth of the shell, and sometimes one more from the middle of it
function branch(th, ph, i, begin) {
  const up = th < 1.35 ? -1 : 1;
  const long = dice(0.12, 0.3) * (i % 3 ? 0.7 : 1.15);
  const lean = dice(-0.5, 0.5);
  const middle = [th + up * long * 0.5, ph + long * (lean + 0.35)];
  const tip = [th + up * long, ph + long * lean * 0.7];
  crack([[th, ph], middle, tip], [begin, Math.min(1, begin + 0.22)], [0.0012, 0]);
  if (i % 2) return;
  const twig = [middle[0] + up * long * 0.22, middle[1] - long * 0.45 * Math.sign(lean || 1)];
  crack([middle, twig], [begin + 0.12, Math.min(1, begin + 0.25)], [0.0008, 0]);
}

// Then it goes around the egg both ways, from tooth to tooth, so the shell comes apart exactly there
for (const way of [-1, 1]) {
  const teeth = TEETH.map(([ph, th]) => [th, ((((ph - FRONT) * way) % FULL_TURN) + FULL_TURN) % FULL_TURN])
    .filter(([, far]) => far > 0.05 && far < Math.PI)
    .sort((a, b) => a[1] - b[1]);
  const behind = [crackEdge(FRONT + Math.PI), FRONT + way * Math.PI];
  crack([firstPeck, ...teeth.map(([th, far]) => [th, FRONT + way * far]), behind], [0.12, 0.92], [0.0017, 0.0012]);
  teeth.forEach(([th, far], i) => {
    if (i % 5 !== 4) branch(th, FRONT + way * far, i, 0.12 + (0.8 * far) / Math.PI);
  });
}

// dark brown, darkest in the middle, until the light comes through
const crackMat = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  uniforms: { far: cracks.far, glow: cracks.glow },
  vertexShader: `
    attribute vec3 aside;
    attribute float begin;
    attribute float deep;
    uniform float far;
    varying float inside;
    void main() {
      inside = deep;
      float open = smoothstep(0.0, 0.3, far * 1.3 - begin) * (0.55 + 0.45 * far);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position + aside * open, 1.0);
    }`,
  fragmentShader: `
    uniform float glow;
    varying float inside;
    void main() {
      vec3 dark = mix(vec3(0.21, 0.09, 0.04), vec3(0.09, 0.035, 0.02), inside);
      gl_FragColor = vec4(mix(dark, vec3(1.0, 0.62, 0.16), glow * smoothstep(0.25, 0.9, inside)), 1.0);
      #include <colorspace_fragment>
    }`,
});

cracks.mesh = new THREE.Mesh(shapeFrom(list, index), crackMat);
cracks.mesh.frustumCulled = false;
egg.add(cracks.mesh);

// It cracks in jumps, together with the sound, which comes at each fifth. warmth: 0 to 1
export function growCracks(warmth) {
  const jumps = Math.floor(warmth * 5);
  const since = warmth * 5 - jumps;
  cracks.far.value = jumps
    ? Math.min(1, 0.17 + (0.83 * (jumps - 1 + smooth(since, 0, 0.3))) / 4)
    : 0.17 * smooth(since, 0.25, 0.6);
  cracks.glow.value = smooth(warmth, 0.35, 1);
}
