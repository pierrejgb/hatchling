// Colors of the meadow, [at night, at dawn].

import * as THREE from 'three';

export const rgb = hex => new THREE.Color(hex).toArray();
export const glsl = hex => `vec3(${rgb(hex).map(v => v.toFixed(4))})`;

// the haze in the distance
export const MIST = [0x41599a, 0xffc39a];
export const SKY = [0x0d1438, 0x7d93d6]; // [night, dawn]
