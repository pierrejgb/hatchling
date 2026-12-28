// Eyelids that close while the owl hides.

import * as THREE from 'three';
import { vec } from '../helpers.js';
import { scene } from '../scene.js';

// Eyelids: for later rounds the player's eyes "close" softly while the owl hides. They hang in front of both eyes and
// turn with the head. The room stays faintly visible, for balance. Not on phones, and not for someone who is walking.
export const eyelids = new THREE.Mesh(
  new THREE.SphereGeometry(0.4, 24, 16),
  new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.BackSide,
    uniforms: { shut: { value: 0 } },
    vertexShader:
      'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float shut; varying vec3 d; void main() {
    vec3 n = normalize(d); float up = degrees(asin(n.y)), side = 1.0 - n.x * n.x * 0.5, gap = mix(75.0, -9.0, shut) * side, low = mix(75.0, -3.0, shut) * side;
    float lid = max(smoothstep(-6.0, 6.0, up + 6.0 - gap), smoothstep(-6.0, 6.0, -up - 6.0 - low)), rim = lid * (1.0 - lid) * 4.0;
    gl_FragColor = vec4(mix(vec3(0.085, 0.045, 0.06), vec3(0.42, 0.2, 0.16), rim * 0.6), lid * 0.93); }`,
  }),
);

eyelids.renderOrder = 50;
eyelids.frustumCulled = false;
eyelids.visible = false;
scene.add(eyelids);
export const eyelidState = { shut: 0, want: 0, speed: 0, was: vec() }; // speed: how fast the player walks, smoothed
