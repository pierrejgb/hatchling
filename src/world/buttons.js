// Buttons in the room, and the one that ends a night hunt early.

import * as THREE from 'three';
import { vec } from '../helpers.js';
import { root } from '../scene.js';
import { FONT, mat, mesh, sheet, slab } from '../shapes.js';

// Buttons: poke one, squeeze or pinch while touching or pointing at it, or tap it on a screen.
// w, h: size; front: how far it stands out; slop: how much room around it counts too; dip: how far it moves when
// pressed; rivals: buttons right next to it
export function makeButton(g, cap, w, h, front, { slop = 0.012, dip = 0.01, deep = 0.06, glow = () => {} } = {}) {
  const b = {
    g,
    cap,
    w,
    h,
    front,
    slop,
    dip,
    deep,
    glow,
    lit: 0, // how brightly it is lit up
    hot: false, // somebody points at it or touches it
    out: 0, // how much of it has come out: 1 is all
    wait: 0, // seconds until it can be pressed
    going: 0, // seconds left of moving down after a press
    ahead: new Map(), // hands that are in front of it, ready to poke
  };
  b.rivals = [b];
  return b;
}

const LEAVE_AT = vec(-0.31, 0.315, 0.06);

// "All done" ends a night hunt early
export const leaveSign = (() => {
  const g = new THREE.Group();
  const cap = new THREE.Group();
  const face = mat(0x3d4c96, { roughness: 0.55, emissive: 0x7f97ff, emissiveIntensity: 0 });
  root.add(g);
  g.add(cap);
  g.visible = false;
  g.position.copy(LEAVE_AT);
  g.rotation.set(-0.2, 0.35, 0, 'YXZ');
  mesh(slab(0.152, 0.068, 0.008, 0.034), mat(0x2b3152), g, [0, 0, -0.004]);
  mesh(slab(0.14, 0.056, 0.016, 0.028), face, cap);
  sheet(0.14, 0.056, cap, [0, 0, 0.0166], 560).draw(x => {
    x.fillStyle = '#fff3cf';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = '700 92px ' + FONT;
    x.fillText('All done', 280, 116, 500);
  });
  return makeButton(g, cap, 0.14, 0.056, 0.016, {
    glow: k => {
      face.emissiveIntensity = k;
    },
  });
})();
