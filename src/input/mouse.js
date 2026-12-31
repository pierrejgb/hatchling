// Mouse and touch.

import * as THREE from 'three';
import { page } from '../state.js';
import { onPage, onStartPage, renderer } from '../scene.js';
import { dropOffers } from '../world/nest-offers.js';
import { hands, MOUSE } from './hands.js';
import { startAudio } from '../sound.js';
import { pilot, pilotOff } from './pilot.js';
import { thingAt } from '../page/places.js';
import { showButtons } from '../page/buttons.js';

export const raycaster = new THREE.Raycaster();
export const mouseAt = new THREE.Vector2();
export const canvas = renderer.domElement;

// The finger or mouse button that is down on the picture
export const finger = {
  id: null, // which one, or null
  touch: false,
  // Where it went down, until a frame has seen it, so a tap that is over before the next frame still counts, once
  tap: null,
  // On the page, what it was pressed on. A short click there does the whole thing instead, for anyone who can't hold or
  // drag
  from: null,
};

const setMouse = e => {
  if (onStartPage()) return;
  const r = canvas.getBoundingClientRect();
  mouseAt.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  hands[MOUSE].active = true;
};

// forgets a press that isn't over yet, so it can't do anything later
export function dropPress() {
  const { id } = finger;
  finger.id = finger.tap = finger.from = null;
  dropOffers(hands[MOUSE]);
  if (id !== null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  if (!pilot.now) liftMouse();
}

// a mouse still points at something after a click, a finger doesn't
export function liftMouse() {
  const M = hands[MOUSE];
  M.pinch = M.down = false;
  if (finger.touch) M.active = false;
}

canvas.addEventListener('pointermove', e => {
  if (!pilot.now && (finger.id === null || finger.id === e.pointerId)) setMouse(e);
});

canvas.addEventListener('pointerdown', e => {
  if (onStartPage() || (page.halted && onPage())) return;
  pilotOff();
  setMouse(e);
  startAudio();
  canvas.setPointerCapture(e.pointerId);
  hands[MOUSE].pinch = true;
  Object.assign(finger, {
    id: e.pointerId,
    touch: e.pointerType !== 'mouse',
    tap: mouseAt.clone(),
    from: page.play ? { x: e.clientX, y: e.clientY, t: e.timeStamp, act: thingAt(e) } : null,
  });
});

canvas.addEventListener('pointerup', e => {
  if (e.pointerId !== finger.id) return;
  const { from } = finger;
  const short = from?.act && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 8 && e.timeStamp - from.t < 400;
  finger.id = finger.from = null;
  if (short) finger.tap = null;
  if (!pilot.now && !finger.tap) liftMouse();
  if (short) from.act.run();
  if (page.by === 'keys') showButtons(false, '');
});

// not 'lostpointercapture': after a pause that one can come late, during the next press
canvas.addEventListener('pointercancel', e => {
  if (e.pointerId === finger.id) dropPress();
});
