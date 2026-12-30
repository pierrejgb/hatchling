// Shows what the next squeeze takes, and where something that is held belongs. Not by color alone: what can be taken
// gets an outline and rises a little, and the glow grows as the thing comes closer.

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
const OUTLINE = 0.0021; // seen from half a meter

// An outline is the same shape once more, a little thicker and inside out, so only its rim shows around the thing. Gold,
// with a thin dark edge for bright rooms and straw hats. There are a few of them, which go to whatever stands out.
const LAYERS = [
  [0xffd447, 1],
  [0x4a2f12, 1.45],
];
const outlineGroup = new THREE.Group();
scene.add(outlineGroup);

function makeLayer(color, share, count) {
  const wide = { value: 0 };
  const material = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  material.onBeforeCompile = shader => {
    shader.uniforms.wide = wide;
    shader.vertexShader =
      'uniform float wide;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed += normalize(normal) * wide;',
      );
  };
  const shapes = Array.from({ length: count }, () => {
    const m = mesh(new THREE.BufferGeometry(), material, outlineGroup);
    m.matrixAutoUpdate = m.visible = false;
    return m;
  });
  return { wide, share, shapes };
}

const mostParts = Math.max(...things.map(t => t.parts.length));
const outlines = Array.from({ length: 4 }, () => LAYERS.map(([color, share]) => makeLayer(color, share, mostParts)));

// t: the thing that gets this outline, or nothing
function drawOutline(layers, t) {
  t?.parts.forEach(part => part.updateWorldMatrix(true, false));
  for (const { wide, share, shapes } of layers) {
    shapes.forEach((m, i) => {
      const part = t?.parts[i];
      m.visible = !!part;
      if (!part) return;
      m.geometry = part.geometry;
      m.matrix.copy(part.matrixWorld);
      m.matrixWorldNeedsUpdate = true;
    });
    if (!t) continue;
    const at = t.parts[0].matrixWorld;
    const far = headWorld.distanceTo(vec().setFromMatrixPosition(at));
    wide.value = (OUTLINE * share * t.lit * clamp(far / 0.5, 0.7, 3)) / at.getMaxScaleOnAxis();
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
  outlines.forEach((o, i) => drawOutline(o, lit[i]));
  showPlace();
}

// ready before the first one is needed, so the picture doesn't stutter
renderer.compile(outlineGroup, camera, scene);
