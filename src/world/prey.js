// What there is to catch in the night hunt.

import * as THREE from 'three';
import { root } from '../scene.js';
import { ball, bead, fuse, limb, mat, mesh } from '../shapes.js';
import { black } from '../owl/paint.js';
import { butter, cloth, petal } from './hats.js';
import { sfx } from '../sound.js';
import { clippedMaterial } from './night-window.js';

// What there is to catch. live: how it moves in its hiding place (seconds, position to change); call: the sound that
// gives it away
const beetleGreen = mat(0x2f8f8a, { roughness: 0.25 });
const husk = mat(0xc08a4e);
const huskDark = mat(0x8a5c36);
const luna = mat(0xc9f0cf);

export const PREY = [
  {
    thing: 'a cricket',
    title: 'Crunchy!',
    fact: 'A cricket! Owls hear so well that some can hunt in total darkness.',
    call: p => sfx.chirp(p),
    live: (t, p) => {
      p.y += 0.13 + 0.2 * Math.max(0, Math.sin(((t % 2.6) / 0.45) * Math.PI)) * (t % 2.6 < 0.45 ? 1 : 0);
      p.z += 0.14;
    },
    make: g => {
      mesh(ball, husk, g, [0, 0, -0.004], [0.0085, 0.0075, 0.02]);
      mesh(ball, huskDark, g, [0, 0.004, -0.008], [0.0078, 0.0052, 0.018]);
      mesh(ball, huskDark, g, [0, 0.001, 0.0185], [0.0078, 0.0078, 0.007]);
      [-1, 1].forEach(s => {
        mesh(bead, black, g, [s * 0.0058, 0.003, 0.0225], [0.002, 0.0024, 0.002]);
        limb(g, [s * 0.002, 0.006, 0.023], [s * 0.014, 0.02, 0.043], 0.0007, 0.0004, huskDark);
        limb(g, [s * 0.007, 0, -0.002], [s * 0.015, 0.015, -0.017], 0.0034, 0.0015, husk);
        limb(g, [s * 0.015, 0.015, -0.017], [s * 0.017, -0.01, -0.025], 0.0013, 0.0009, huskDark);
        [0.004, 0.013].forEach(z =>
          limb(g, [s * 0.006, -0.002, z], [s * 0.016, -0.01, z + 0.004], 0.0012, 0.0008, huskDark),
        );
      });
    },
  },
  {
    thing: 'a moth',
    title: 'Caught a moth!',
    fact: 'Soft feathers let owls fly almost without a sound.',
    call: p => sfx.flutter(p),
    live: (t, p) => {
      p.x += Math.sin(t * 1.7) * 0.12;
      p.y += 0.36 + Math.sin(t * 2.9) * 0.05;
      p.z += Math.cos(t * 1.3) * 0.08;
    },
    make: g => {
      mesh(ball, cloth, g, [0, 0, -0.002], [0.0058, 0.006, 0.0145]);
      mesh(ball, cloth, g, [0, 0.0015, 0.0135], [0.0052, 0.0052, 0.005]);
      [-1, 1].forEach(s => {
        mesh(bead, black, g, [s * 0.0038, 0.003, 0.0165], [0.0016, 0.0018, 0.0014]);
        limb(g, [s * 0.0015, 0.005, 0.016], [s * 0.0095, 0.011, 0.027], 0.0009, 0.0005, butter);
      });
      return [-1, 1].map(s => {
        const w = new THREE.Group();
        w.position.x = s * 0.003;
        g.add(w);
        mesh(bead, luna, w, [s * 0.021, 0, 0.0055], [0.0225, 0.0013, 0.0125], [0, -s * 0.35, 0]);
        mesh(bead, luna, w, [s * 0.0135, -0.0004, -0.0135], [0.0125, 0.0012, 0.0165], [0, s * 0.35, 0]);
        mesh(bead, petal, w, [s * 0.026, 0.0012, 0.0065], [0.0042, 0.0008, 0.0042]);
        mesh(bead, butter, w, [s * 0.014, 0.0009, -0.014], [0.0036, 0.0008, 0.0036]);
        fuse(w);
        return w;
      });
    },
  },
  {
    thing: 'a beetle',
    title: 'A shiny beetle!',
    fact: 'Small owls love beetles, crickets and moths.',
    call: p => sfx.buzz(p),
    live: (t, p) => {
      p.x += Math.sin(t * 0.9) * 0.05;
      p.y += 0.12 + Math.sin(t * 0.8) * 0.05;
      p.z += 0.15;
    },
    make: g => {
      mesh(ball, beetleGreen, g, [0, 0.002, -0.004], [0.0145, 0.0115, 0.0185]);
      mesh(bead, black, g, [0, 0.0045, -0.005], [0.0007, 0.0095, 0.0178]);
      mesh(ball, beetleGreen, g, [0, 0.001, 0.0125], [0.0105, 0.0085, 0.0075]);
      mesh(ball, black, g, [0, 0, 0.0195], [0.0065, 0.0058, 0.005]);
      [-1, 1].forEach(s => {
        limb(g, [s * 0.003, 0.002, 0.022], [s * 0.008, 0.007, 0.032], 0.0012, 0.0007, huskDark);
        [-0.012, 0, 0.011].forEach(z =>
          limb(g, [s * 0.01, -0.002, z], [s * 0.021, -0.011, z * 1.5], 0.0013, 0.0009, huskDark),
        );
      });
    },
  },
].map(p => {
  const g = new THREE.Group();
  g.visible = false;
  root.add(g);
  p.wings = p.make(g) ?? [];
  fuse(g);
  g.traverse(o => {
    if (o.isMesh) o.material = clippedMaterial(o.material);
  });
  return { ...p, g };
});
