// Shows what the next squeeze takes, and where something that is held belongs. Not by color alone: what can be taken
// gets a soft glow around it and rises a little, and the glow at the owl grows as the thing comes closer.

import * as THREE from 'three';
import { clamp, smooth, vec } from '../helpers.js';
import { camera, renderer, root, scene } from '../scene.js';
import { mesh } from '../shapes.js';
import { mouthAt, owl } from '../owl/state.js';
import { hoppers } from '../world/grasshoppers.js';
import { hats } from '../world/hats.js';
import { gapTo, hands, headPos, headWorld } from '../input/hands.js';
import { wearingSpot } from '../input/reach.js';
import { pointerMaterial, withTint } from '../input/pointers.js';
import { forgetTargets, things } from './picking-up.js';

const LIFT = 0.012;
const HALO = 0.0095; // how wide the glow is, seen from half a meter
const STEPS = 7; // from the thing outward, each one wider and fainter
const BRIGHT = 0.9; // right at the edge of the thing

// The glow is the same shape a few more times, each a little wider and fainter, so it has no edge of its own. They lie
// behind the thing, and only what sticks out around it can be seen. Of what overlaps, the brightest counts, so a thing
// made of many parts glows as evenly as a simple one. There are a few of them, which go to whatever stands out.
const haloGroup = new THREE.Group();
scene.add(haloGroup);

const haloMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: {
      color: { value: new THREE.Color(0xffdf94) },
      wide: { value: 0 },
      behind: { value: 0 },
      strength: { value: 0 },
    },
    vertexShader: `
      attribute vec3 outward;
      uniform float wide, behind;
      void main() {
        vec4 at = modelViewMatrix * vec4(position, 1.0);
        at.xyz += normalize(normalMatrix * outward) * wide;
        at.xyz *= 1.0 + behind / length(at.xyz);
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: `
      uniform vec3 color;
      uniform float strength;
      void main() {
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
        gl_FragColor *= strength;
      }`,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.MaxEquation,
  });

// Which way each point moves to make a shape wider. Points in the same place go the same way, or the glow would tear
// open at sharp edges. On both sides of a thin leaf those ways cancel out: then away from the middle.
function addOutward(g) {
  if (g.attributes.outward) return;
  const { position, normal } = g.attributes;
  g.computeBoundingBox();
  const middle = g.boundingBox.getCenter(vec());
  const sums = new Map();
  const keys = Array.from({ length: position.count }, (_, i) =>
    [position.getX(i), position.getY(i), position.getZ(i)].map(x => Math.round(x * 1e5)).join(),
  );
  keys.forEach((k, i) => {
    if (!sums.has(k)) sums.set(k, { sum: vec(), n: 0 });
    const s = sums.get(k);
    s.sum.add(vec().fromBufferAttribute(normal, i));
    s.n++;
  });
  const out = keys.flatMap((k, i) => {
    const { sum, n } = sums.get(k);
    const way = sum.length() > 0.3 * n ? sum.clone() : vec().fromBufferAttribute(position, i).sub(middle);
    return (way.lengthSq() ? way.normalize() : vec(0, 1, 0)).toArray();
  });
  g.setAttribute('outward', new THREE.Float32BufferAttribute(out, 3));
}
things.forEach(t => t.parts.forEach(part => addOutward(part.geometry)));

function makeStep(i, count) {
  const material = haloMaterial();
  const shapes = Array.from({ length: count }, () => {
    const m = mesh(new THREE.BufferGeometry(), material, haloGroup);
    m.matrixAutoUpdate = m.visible = false;
    return m;
  });
  const u = i / STEPS;
  return { u: u + 1 / STEPS, bright: BRIGHT * (1 - u) ** 1.6, set: material.uniforms, shapes };
}

const mostParts = Math.max(...things.map(t => t.parts.length));
const halos = Array.from({ length: 4 }, () => Array.from({ length: STEPS }, (_, i) => makeStep(i, mostParts)));

// t: the thing that glows, or nothing
function drawHalo(steps, t) {
  t?.parts.forEach(part => part.updateWorldMatrix(true, false));
  const far = t ? headWorld.distanceTo(vec().setFromMatrixPosition(t.parts[0].matrixWorld)) : 0;
  for (const { u, bright, set, shapes } of steps) {
    shapes.forEach((m, i) => {
      const part = t?.parts[i];
      m.visible = !!part;
      if (!part) return;
      m.geometry = part.geometry;
      m.matrix.copy(part.matrixWorld);
      m.matrixWorldNeedsUpdate = true;
    });
    if (!t) continue;
    set.wide.value = HALO * u * clamp(far / 0.5, 0.7, 3);
    set.behind.value = t.size;
    set.strength.value = bright * t.lit;
  }
}

const glow = mesh(
  withTint(new THREE.RingGeometry(0, 1, 40, 8), p => [1, 0.86, 0.42, (1 - Math.min(1, p.length())) ** 1.1]),
  pointerMaterial(),
  root,
);
glow.visible = false;

// where a thing goes that somebody holds, or null for things without such a place
function placeOf(held) {
  const spot = hats.includes(held) ? wearingSpot(held) : mouthAt();
  const far = held.by.flat ? gapTo(held.by, spot) : held.g.position.distanceTo(spot);
  return { spot, near: held.trip ? 0 : 1 - smooth(far, 0.09, 0.32) };
}

function showPlace() {
  const places = [...hats, ...hoppers].filter(x => x.by).map(placeOf);
  const best = places.sort((a, b) => b.near - a.near)[0];
  glow.visible = !!best && best.near > 0.02;
  if (!glow.visible) return;
  const k = owl.size / 1.4;

  // behind the owl, so it shines around it and not over its face
  glow.position.copy(best.spot).add(
    best.spot
      .clone()
      .sub(headPos)
      .setLength(0.05 * k),
  );
  glow.scale.setScalar((0.12 + 0.07 * best.near) * k);
  glow.lookAt(headWorld);
  glow.material.opacity = best.near;
}

export function animateHighlights(dt) {
  forgetTargets();
  const aimed = hands.map(h => h.target?.t);
  for (const t of things) {
    t.lit += ((aimed.includes(t) ? 1 : 0) - t.lit) * (1 - Math.exp(-16 * dt));
    if (t.lit < 0.02) t.lit = 0;
    t.x.lift = LIFT * t.lit;
  }
  const lit = things.filter(t => t.lit && t.x.g.visible).sort((a, b) => b.lit - a.lit);
  halos.forEach((o, i) => drawHalo(o, lit[i]));
  showPlace();
}

// ready before the first one is needed, so the picture doesn't stutter
renderer.compile(haloGroup, camera, scene);
