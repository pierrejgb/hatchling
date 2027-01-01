// The constellation that the player makes in Stars: every star that the owl catches leaves a small glowing point behind,
// with a line of stardust from the one before it. When the last one is caught all of it lights up, and then it fades.

import * as THREE from 'three';
import { game, page } from '../state.js';
import { clamp, fixedDice, smooth, vec } from '../helpers.js';
import { root } from '../scene.js';
import { headPos } from '../input/hands.js';

const MOST = 12; // points
const DUST = 36; // the most specks in one line
const GAP = 0.02; // meters between them, in a short line
const LINE_SECONDS = 0.7; // until the line has reached its point

export const constellation = {
  points: [], // { at, t: seconds since it was caught, dust: the line that leads to it: [{ at, u: how far along, size }] }
  ending: 0, // seconds since the last star was caught, or 0
};

// what the ending takes: it lights up, stays, and fades
const BRIGHT = 0.6;
const FADING = 2.6;
export const ENDING_SECONDS = 4.6;

const glowTexture = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();

const many = (geometry, options, count) => {
  const m = new THREE.InstancedMesh(
    geometry,
    new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, ...options }),
    count,
  );
  m.frustumCulled = m.visible = false;
  root.add(m);
  return m;
};
const specks = many(new THREE.OctahedronGeometry(1, 1), { color: 0xfff3c4 }, MOST * (DUST + 1));
const halos = many(new THREE.PlaneGeometry(2, 2), { color: 0xffd25e, map: glowTexture }, MOST);

export function addPoint(p) {
  const { points } = constellation;
  if (points.length >= MOST) return;
  const from = points.at(-1)?.at;
  points.push({ at: p.clone(), t: 0, dust: from ? stardust(from, p, points.length) : [] });
}

// not quite on the line, and of different sizes
function stardust(from, to, seed) {
  const dice = fixedDice(seed * 131 + 7);
  const n = clamp(Math.round(from.distanceTo(to) / GAP), 2, DUST);
  return Array.from({ length: n }, (_, i) => {
    const u = (i + dice(0.2, 0.8)) / n;
    const off = vec(dice(-1, 1), dice(-1, 1), dice(-1, 1)).multiplyScalar(0.005);
    return { at: from.clone().lerp(to, u).add(off), u, size: dice(0.0013, 0.0027) };
  });
}

// the stars that still hang in the room, and everything that the caught ones left
export function clearStars() {
  game.stars.forEach(s => root.remove(s.m));
  game.stars = [];
  constellation.points = [];
  constellation.ending = 0;
  specks.visible = halos.visible = false;
}

// the middle of it, for the owl to look at
export const constellationMiddle = () => {
  const { points } = constellation;
  return points.reduce((sum, x) => sum.add(x.at), vec()).divideScalar(points.length || 1);
};

const spot = new THREE.Object3D();
const place = (m, i, at, size) => {
  spot.position.copy(at);
  spot.scale.setScalar(Math.max(1e-5, size));
  spot.updateMatrix();
  m.setMatrixAt(i, spot.matrix);
};

export function animateConstellation(dt) {
  const { points, ending } = constellation;
  specks.visible = halos.visible = points.length > 0;
  if (!points.length) return;
  const bright = smooth(ending, 0, BRIGHT);
  const there = 1 - smooth(ending, FADING, ENDING_SECONDS);
  let n = 0;
  points.forEach((x, i) => {
    x.t += dt;
    const reached = x.dust.length ? x.t / LINE_SECONDS : 1;
    const out = smooth(x.t, 0, 0.5);
    place(specks, n++, x.at, (0.0042 + 0.0025 * bright) * out);
    for (const [k, d] of x.dust.entries()) {
      const twinkle = page.calm ? 1 : 0.8 + 0.2 * Math.sin(game.clock * 2.2 + k * 2.4 + i);
      place(specks, n++, d.at, d.size * (1 + 0.5 * bright) * twinkle * smooth(reached, d.u, d.u + 0.15));
    }

    // the glow faces the player
    spot.position.copy(x.at);
    spot.lookAt(headPos);
    place(halos, i, x.at, (0.017 + 0.02 * bright) * out);
  });
  spot.rotation.set(0, 0, 0);
  specks.count = n;
  halos.count = points.length;
  specks.material.opacity = (0.7 + 0.3 * bright) * there;
  halos.material.opacity = (0.5 + 0.4 * bright) * there;
  specks.instanceMatrix.needsUpdate = halos.instanceMatrix.needsUpdate = true;
}
