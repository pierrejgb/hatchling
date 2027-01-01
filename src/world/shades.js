// Soft shadows right under things, so that they stand on something. They are painted, the lights don't make them.

import * as THREE from 'three';
import { renderer } from '../scene.js';
import { mesh } from '../shapes.js';

// dark in the middle, and nothing left at the edge
const SOFT = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, `rgba(0,0,0,${(Math.cos((i / 12) * Math.PI) + 1) / 2})`);
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  renderer.initTexture(t);
  return t;
})();

const flat = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);

// lying down, 1 meter from the middle to the edge. dark: from 0 to 1
export const softShade = (parent, dark, shape = flat) =>
  mesh(shape, new THREE.MeshBasicMaterial({ map: SOFT, transparent: true, opacity: dark, depthWrite: false }), parent);

// In the plain nest the shadow is a round sheet that follows the hollow: its height at these distances from the middle
const RINGS = [0, 0.015, 0.035, 0.056, 0.077, 0.096];
const HEIGHTS = [-0.0105, -0.011, -0.0132, -0.0178, -0.011, 0.002];
const AROUND = 28;
const WIDE = RINGS.at(-1);

export function hollowSheet() {
  const g = new THREE.RingGeometry(0, 1, AROUND, RINGS.length - 1);
  const at = g.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const ring = Math.floor(i / (AROUND + 1));
    const a = ((i % (AROUND + 1)) / AROUND) * Math.PI * 2;
    const x = Math.cos(a) * RINGS[ring];
    const z = -Math.sin(a) * RINGS[ring];
    at.setXYZ(i, x, HEIGHTS[ring], z);
    g.attributes.uv.setXY(i, 0.5 + x / WIDE / 2, 0.5 - z / WIDE / 2);
  }
  return g;
}

// What the owl has put in the nest is full of bumps. There the shadow is a dark copy that lies exactly on top of it.
const overBumps = new THREE.ShaderMaterial({
  uniforms: { dark: { value: 0 }, wide: { value: WIDE } },
  vertexShader: `varying vec2 away;
    void main() {
      away = position.xz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `uniform float dark, wide;
    varying vec2 away;
    void main() {
      gl_FragColor = vec4(0.0, 0.0, 0.0, dark * (0.5 + 0.5 * cos(3.14159 * min(1.0, length(away) / wide))));
    }`,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -2,
});
const copies = [];

export function shadeBumps(group) {
  for (const o of group.children.filter(x => x.isMesh)) {
    o.updateMatrix();
    const copy = mesh(o.geometry.clone().applyMatrix4(o.matrix), overBumps, group);
    copy.raycast = () => {};
    copies.push(copy);
  }
}

// wide: compared with the whole nest
export function darkenBumps(dark, wide) {
  overBumps.uniforms.dark.value = dark;
  overBumps.uniforms.wide.value = WIDE * wide;
  for (const c of copies) c.visible = dark > 0.01;
}
