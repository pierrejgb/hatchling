// The moonlit meadow behind the window: its colors, the light, and what moves in it. Its plants are in
// meadow-plants.js.

import * as THREE from 'three';
import { rand, vec } from '../helpers.js';
import { root, scene } from '../scene.js';
import { mesh } from '../shapes.js';
import { clippedMaterial, CUT_FAR, groundAt, nightWindow, SEE, windowView } from './night-window.js';
import { glsl, MIST, SKY } from './meadow-colors.js';
import { growMeadow } from './meadow-plants.js';
import { buildFrame } from './window-frame.js';

// colors for night and for dawn; grass sways, and shakes where something hides
const meadowMat = new THREE.ShaderMaterial({
  uniforms: windowView,
  side: THREE.DoubleSide,
  vertexShader: `attribute vec3 dark, light; attribute float sway; uniform mat4 pane; uniform float dawn, time; uniform vec3 rustle; varying vec4 vPane; varying vec3 vTint;
    void main() { vec3 P = position; vec2 off = P.xz - rustle.xy; float shake = exp(-dot(off, off) / 0.03) * rustle.z;
      P.x += sway * (sin(time * 1.3 + P.x * 2.1 + P.z * 1.7) * 0.02 + shake * sin(time * 31.0 + P.x * 40.0) * 0.05); P.z += sway * shake * cos(time * 27.0) * 0.03;
      ${SEE} vTint = mix(dark, light, dawn); gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.0); }`,
  fragmentShader:
    `uniform float opening; varying vec4 vPane; varying vec3 vTint; void main() { ${CUT_FAR} gl_FragColor = vec4(vTint, 1.0); #include <colorspace_fragment>
    }`.replace('#include', '\n#include'),
});

const skyMat = new THREE.ShaderMaterial({
  uniforms: windowView,
  side: THREE.DoubleSide,
  vertexShader: `uniform mat4 pane; varying vec4 vPane; varying vec3 vWay; void main() { vec3 P = position; ${SEE} vWay = P; gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.0); }`,
  fragmentShader: `uniform float opening, dawn; uniform vec3 moon; varying vec4 vPane; varying vec3 vWay;
    float pit(vec2 q, vec2 c, float r) { return smoothstep(r + 0.09, r - 0.09, distance(q, c)); }
    void main() { ${CUT_FAR}
      vec3 d = normalize(vWay); float up = smoothstep(-0.03, 0.42, d.y), away = length(cross(d, moon)); // away: from the middle of the moon
      vec3 color = mix(mix(${glsl(MIST[0])}, ${glsl(MIST[1])}, dawn), mix(${glsl(SKY[0])}, ${glsl(SKY[1])}, dawn), up);
      color += vec3(0.32, 0.38, 0.5) * (1.0 - 0.8 * dawn) * (0.55 * exp(-away * 22.0) + 0.3 * exp(-away * 6.0));
      vec3 side = normalize(cross(moon, vec3(0.0, 1.0, 0.0))); vec2 q = vec2(dot(d, side), dot(d, cross(side, moon))) / 0.062;
      vec3 face = mix(vec3(0.93, 0.89, 0.74), vec3(0.72, 0.69, 0.62), 0.6 * max(max(pit(q, vec2(-0.32, 0.3), 0.26), pit(q, vec2(0.36, -0.05), 0.2)), max(pit(q, vec2(-0.1, -0.45), 0.17), pit(q, vec2(0.25, 0.52), 0.11))));
      color = mix(color, face, smoothstep(1.03, 0.97, length(q)) * (1.0 - 0.75 * dawn)); gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
    }`,
});

{
  const sky = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 14, Math.PI, Math.PI), skyMat);
  const meadow = new THREE.Mesh(growMeadow(), meadowMat);
  sky.frustumCulled = meadow.frustumCulled = false;
  nightWindow.add(meadow, sky);
}
buildFrame();

// Fireflies wander over the grass, and gather above a hiding place when a player needs help
const FIREFLIES = 18;

export const fireflies = new THREE.InstancedMesh(
  new THREE.OctahedronGeometry(0.011),
  clippedMaterial(new THREE.MeshBasicMaterial({ color: 0xe9ff8c })),
  FIREFLIES,
);

export const fireflyAt = Array.from({ length: FIREFLIES }, () => vec());
fireflies.frustumCulled = false;
nightWindow.add(fireflies);

export const fireflyHome = fireflyAt.map((_, i) => {
  const z = -1 - 3.2 * (i / FIREFLIES);
  const x = rand(-1, 1) * (0.55 - z * 0.45);
  return vec(x, groundAt(x, z) + rand(0.2, 0.75), z);
});

// where the player is pointing
export const grassMark = mesh(
  new THREE.TorusGeometry(0.15, 0.007, 8, 40),
  clippedMaterial(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })),
  root,
);

grassMark.visible = false;

// darkens the room a little
export const roomDusk = new THREE.Mesh(
  new THREE.SphereGeometry(28, 16, 10),
  new THREE.MeshBasicMaterial({
    color: 0x050920,
    transparent: true,
    opacity: 0,
    side: THREE.BackSide,
    depthWrite: false,
  }),
);

roomDusk.renderOrder = -10;
roomDusk.visible = false;
scene.add(roomDusk);
