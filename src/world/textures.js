// Wood and leaves: painted patterns, drawn here when the game starts.

import * as THREE from 'three';
import { renderer } from '../scene.js';

let diceSeed = 11;

// its own dice, so the wood and the leaves are the same every time
export const roll = (a, b) => {
  diceSeed = (diceSeed * 16807) % 2147483647;
  return a + ((b - a) * diceSeed) / 2147483647;
};

// A square picture that repeats without a seam. draw(x, round): whatever is drawn inside round() and sticks out on one
// side comes back in on the other.
export function tile(draw, size = 512) {
  const c = document.createElement('canvas');
  const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c);
  c.width = c.height = size;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  draw(x, f => {
    for (const i of [-1, 0, 1]) {
      for (const j of [-1, 0, 1]) {
        x.save();
        x.translate(i * size, j * size);
        f();
        x.restore();
      }
    }
  });

  // on the graphics card right away, not when the trees first come up
  renderer.initTexture(t);
  return t;
}

// bark: long thin streaks, two dark ones for every light one. White, because the wood itself has the color
export function grain(streaks, around, up) {
  const t = tile((x, round) => {
    x.fillStyle = '#fff';
    x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < streaks; i++) {
      const left = roll(0, 512);
      const top = roll(0, 512);
      const long = roll(70, 260);
      const bend = roll(-14, 14);
      const wide = roll(3, 8);
      const line = Array.from({ length: 13 }, (_, k) => {
        const s = Math.sin((k / 12) * Math.PI);
        return [left + s * bend + Math.sin(k * 0.9 + i) * 3, top + (long * k) / 12, (s * wide) / 2];
      });
      x.fillStyle = i % 3 === 2 ? '#fffaf2' : '#cfc3bd';
      round(() => {
        x.beginPath();
        line.forEach(([a, b, w]) => x.lineTo(a - w, b));
        [...line].reverse().forEach(([a, b, w]) => x.lineTo(a + w, b));
        x.fill();
      });
    }
  });
  t.repeat.set(around, up);
  return t;
}

// A trunk with ridges, one meter tall: they wander, deepen and fade on the way up, the grooves are darker, and the foot
// spreads into roots.
export function ridged(top, foot, ridges, deep, rows, roots, colors) {
  const p = [];
  const tint = [];
  const uv = [];
  const around = ridges * 4;
  const [dark, mid, light] = colors.map(c => new THREE.Color(c));
  const each = (a, b) => Array.from({ length: ridges }, () => roll(a, b));
  const amount = each(0.45, 1);
  const lean = each(-0.4, 0.4);
  const phase = each(0, 6);

  // four points to a ridge: 0 is the groove, 2 the crest
  const point = (i, j) => {
    const y = j / rows;
    const k = Math.floor(i / 4) % ridges;
    const part = i % 4;
    const much = amount[k] * (0.62 + 0.38 * Math.sin(y * 11 + phase[k] * 3));
    const sway = ((Math.sin(y * 9 + phase[k]) + 0.6 * Math.sin(y * 17 + phase[k] * 2)) * 0.2) / ridges;
    const a = ((i + (part === 2 ? lean[k] : 0)) / around + sway) * Math.PI * 2;
    const flare = roots * Math.max(0, 1 - y / 0.16) ** 2 * (0.35 + 0.325 * (Math.sin(a * 5 + 1) + 1));
    const r = foot + (top - foot) * y + flare + (part === 0 ? -deep * much : part === 2 ? deep * 0.25 : 0);
    return [
      [Math.sin(a) * r, y - 0.5, Math.cos(a) * r],
      part === 0 ? mid.clone().lerp(dark, much) : part === 2 ? mid.clone().lerp(light, much * 0.8) : mid,
      y,
    ];
  };
  const add = ([at, c, y], u) => {
    p.push(...at);
    tint.push(c.r, c.g, c.b);
    uv.push(u, y);
  };
  for (let i = 0; i < around; i++) {
    for (let j = 0; j < rows; j++) {
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ]) {
        add(point((i + a) % around, j + b), (i + a) / around);
      }
    }

    // closed at the top
    for (const [at] of [point(i, rows), point((i + 1) % around, rows), [[0, 0.5, 0]]]) add([at, dark, 0], 0);
  }
  const g = new THREE.BufferGeometry();
  Object.entries({ position: [p, 3], color: [tint, 3], uv: [uv, 2] }).forEach(([k, [list, n]]) =>
    g.setAttribute(k, new THREE.Float32BufferAttribute(list, n)),
  );
  g.computeVertexNormals();
  return g;
}
