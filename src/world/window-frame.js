// The frame: a wooden ring with a few leaves and flowers, and a twig for the owl to wait on

import * as THREE from 'three';
import { fuse, limb, mat, mesh, tinyBead } from '../shapes.js';
import { butter, cloth, leafGreen, mint, petal } from './hats.js';
import { WINDOW_RADIUS, windowFrame } from './night-window.js';

export function buildFrame() {
  const wood = mat(0x7a553f);
  const pale = mat(0x94694c);
  mesh(new THREE.TorusGeometry(WINDOW_RADIUS + 0.022, 0.03, 10, 60), wood, windowFrame);
  mesh(new THREE.TorusGeometry(WINDOW_RADIUS + 0.004, 0.011, 8, 60), pale, windowFrame, [0, 0, 0.022]);
  limb(windowFrame, [0.4, -0.35, 0.01], [0.5, -0.315, 0.06], 0.014, 0.012, wood);
  limb(windowFrame, [0.5, -0.315, 0.06], [0.62, -0.31, 0.075], 0.012, 0.007, wood);
  for (let i = 0; i < 22; i++) {
    const a = 2.1 + (i < 13 ? i * 0.085 : 2.9 + (i - 13) * 0.09);
    const r = WINDOW_RADIUS + 0.024 + (i % 2 ? 0.03 : -0.004);
    mesh(
      tinyBead,
      i % 3 ? leafGreen : mint,
      windowFrame,
      [Math.cos(a) * r, Math.sin(a) * r, 0.03 + (i % 3) * 0.006],
      [0.03, 0.013, 0.006],
      [0.3, 0.2, a + (i % 2 ? 0.7 : 2.2)],
    );
  }
  [
    [2.3, petal],
    [2.62, cloth],
    [2.95, petal],
    [5.2, cloth],
    [5.55, petal],
  ].forEach(([a, m]) => {
    const x = Math.cos(a) * (WINDOW_RADIUS + 0.022);
    const y = Math.sin(a) * (WINDOW_RADIUS + 0.022);
    for (let k = 0; k < 5; k++) {
      mesh(
        tinyBead,
        m,
        windowFrame,
        [x + Math.cos(k * 1.257) * 0.014, y + Math.sin(k * 1.257) * 0.014, 0.043],
        [0.011, 0.011, 0.005],
      );
    }
    mesh(tinyBead, butter, windowFrame, [x, y, 0.047], [0.009, 0.009, 0.006]);
  });
  fuse(windowFrame);
}
