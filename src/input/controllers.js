// Hands and controllers of the headset, and when their buttons are pressed.

import { game } from '../state.js';
import { renderer, scene } from '../scene.js';
import { hands, hasTrackedHands, pressButton, releaseAllButtons, releaseButton } from './hands.js';

export const controllers = [0, 1, 2, 3].map(i => {
  const c = renderer.xr.getController(i);
  const g = renderer.xr.getControllerGrip(i);
  const h = renderer.xr.getHand(i);
  scene.add(c, g, h);
  const H = hands[i];
  c.addEventListener('connected', e => {
    const src = e.data;
    const screen = src.targetRayMode === 'screen';
    H.src = src;

    // no position to reach with, only a direction
    H.flat = screen || src.targetRayMode !== 'tracked-pointer' || !(src.hand || src.gripSpace);
    if (screen) {
      game.handheld = true;
    } else if (!H.flat) {
      game.handheld = false;
    }
    game.pointing = !game.handheld && !hasTrackedHands();
  });
  c.addEventListener('disconnected', () => {
    H.src = null;
    H.flat = false;
    releaseAllButtons(H);
  });

  // Beginners squeeze whichever button they find, so trigger and grip both count (A/B/X/Y are read in readInput).
  c.addEventListener('selectstart', () => {
    if (H.src?.hand) game.pinchEvents = true;
    pressButton(H, 'trigger');
  });
  c.addEventListener('selectend', () => releaseButton(H, 'trigger'));
  c.addEventListener('squeezestart', () => pressButton(H, 'grip'));
  c.addEventListener('squeezeend', () => releaseButton(H, 'grip'));
  return { c, g, h };
});
