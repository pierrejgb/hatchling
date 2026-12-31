// Small helpers for numbers, places and lists.

import * as THREE from 'three';

export const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = THREE.MathUtils.clamp;
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];

// dice of their own, so a thing always looks the same and nothing else in the game changes
export const fixedDice = seed => {
  let n = seed;
  return (a = 0, b = 1) => {
    n = (n * 16807) % 2147483647;
    return a + (n / 2147483647) * (b - a);
  };
};

export const smooth = THREE.MathUtils.smoothstep;

export const shuffled = a =>
  a
    .map(x => [Math.random(), x])
    .sort((x, y) => x[0] - y[0])
    .map(x => x[1]);

export const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));

export const sum = a => a.reduce((x, y) => x + y, 0);
