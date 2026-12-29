// The night on the screen: the window, the light in the room, and everything that moves in the meadow.

import * as THREE from 'three';
import { HINT_SECONDS } from '../settings.js';
import { game } from '../state.js';
import { clamp, smooth, vec } from '../helpers.js';
import { camera, renderer, scene, skyLight, sunLight } from '../scene.js';
import { beakGrip, head, owlModel } from '../owl/model.js';
import { mouthAt, owl } from '../owl/state.js';
import { scratch } from '../world/sparks.js';
import { leaveSign } from '../world/buttons.js';
import { branchSizes } from '../world/branches.js';
import { menu } from '../menu/state.js';
import { headWorld } from '../input/hands.js';
import {
  cutByWindow,
  intoRoom,
  nightWindow,
  toWindowSpace,
  WINDOW_RADIUS,
  windowFrame,
  windowView,
} from '../world/night-window.js';
import { fireflies, fireflyAt, fireflyHome, grassMark, roomDusk } from '../world/meadow.js';
import { PREY } from '../world/prey.js';
import { drawSigns } from '../menu/draw.js';
import { hunt } from './night-hunt.js';

const DAYLIGHT = [skyLight.color.clone(), sunLight.color.clone()];
const MOONLIGHT = [new THREE.Color(0xa9bbf5), new THREE.Color(0xb9ccff)];

// gets the graphics card ready while the owl does its victory loop, so opening the window doesn't make the picture
// stutter
export function warmUpGraphics() {
  warmUpCut();
  drawSigns();
}

// and again at the start of a hunt, for what the owl has put on since then
export function warmUpCut() {
  cutByWindow(true);
  try {
    renderer.compileAsync(scene, camera).catch(() => {});
  } catch {
    /* it gets ready later instead */
  }
  cutByWindow(false);
}

// ends the hunt early. It hangs at the window while there is something to leave
export function animateLeaveSign() {
  leaveSign.out =
    hunt.phase === 'dawn' ? 0 : Math.min(hunt.size, 1 - Math.max(branchSizes.dress, branchSizes.fetch, menu.u));
  leaveSign.g.visible = leaveSign.out > 0.02;
  leaveSign.g.scale.setScalar(Math.max(0.001, leaveSign.out));
}

export function animateNight(dt) {
  const { phase } = hunt;
  const on = phase && phase !== 'close';
  const dark = on && phase !== 'dawn' ? 1 : 0;
  hunt.size = clamp(hunt.size + (on && (phase !== 'open' || hunt.t > 0.7) ? 0.75 : on ? 0 : -1.4) * dt, 0, 1);
  hunt.dark = clamp(hunt.dark + (dark ? 0.6 : -0.45) * dt, 0, 1);
  lightRoom(smooth(hunt.dark, 0, 1));
  nightWindow.visible = hunt.size > 0;
  if (!nightWindow.visible) {
    cutByWindow(false);
    PREY.forEach(p => {
      p.g.visible = false;
    });
    grassMark.visible = false;
    return;
  }
  openWindow();
  cutByWindow(owlBeyond());
  windowView.time.value = game.clock % 1000;
  windowView.rustle.value.z *= Math.exp(-3.2 * dt);
  if (phase === 'dawn') windowView.dawn.value = smooth(hunt.t, 0.2, 4);
  showPrey(dt);
  moveFireflies(dt);
}

// Is the owl on its way through the window, or behind it? Not on its perch, where its tail reaches behind the window
// but beside the opening
function owlBeyond() {
  if (!['fly', 'catch', 'back'].includes(hunt.phase)) return false;
  const p = owl.pos.clone().applyMatrix4(toWindowSpace);
  return p.z < 0.15 && (p.z < -0.3 || Math.hypot(p.x, p.y) < WINDOW_RADIUS * 0.85);
}

// k: 0 day, 1 night
function lightRoom(k) {
  roomDusk.visible = k > 0;
  roomDusk.position.copy(headWorld);
  roomDusk.material.opacity = 0.42 * k;
  skyLight.intensity = 2.3 - 0.6 * k;
  sunLight.intensity = 2.2 - 0.4 * k;
  skyLight.color.lerpColors(DAYLIGHT[0], MOONLIGHT[0], k);
  sunLight.color.lerpColors(DAYLIGHT[1], MOONLIGHT[1], k);
}

// opens with a little spring
function openWindow() {
  const u = hunt.size - 1;
  const big = 1 + 2.2 * u ** 3 + 1.2 * u ** 2;
  hunt.big = Math.max(0.001, big);
  windowFrame.scale.setScalar(hunt.big);
  nightWindow.updateMatrix();
  toWindowSpace.copy(nightWindow.matrix).invert();
  nightWindow.updateWorldMatrix(true, false);
  windowView.pane.value.copy(nightWindow.matrixWorld).invert();
  windowView.opening.value = WINDOW_RADIUS * hunt.big;
}

function showPrey(dt) {
  const { phase, prey } = hunt;
  PREY.forEach(x => {
    x.g.visible =
      x === prey && ['listen', 'fly', 'catch', 'back', 'eat'].includes(phase) && !(phase === 'eat' && hunt.t > 1.7);
  });
  if (!prey?.g.visible) return;
  const g = prey.g;
  prey.wings.forEach((w, i) => {
    w.rotation.z =
      (i ? 1 : -1) *
      (phase === 'listen' || phase === 'fly'
        ? 0.35 + Math.sin(game.clock * 26) * 0.65
        : -0.95 + Math.sin(game.clock * 9) * 0.15);
  });
  if (phase === 'listen' || phase === 'fly') {
    const at = hunt.home.clone();
    if (phase === 'listen') {
      prey.live(hunt.t, at);
      g.position.copy(intoRoom(at));
    }
    g.rotation.set(-0.35, nightWindow.rotation.y + 0.9 + Math.sin(hunt.t * 0.7) * 0.5, 0, 'YXZ');
    g.scale.setScalar(2.8 * nightWindow.scale.x);
  } else {
    // in the owl's beak
    const small = phase === 'eat' ? 1.1 * (1 - smooth(hunt.t, 0.8, 1.6)) : 1.1;
    g.scale.setScalar(Math.max(0.001, THREE.MathUtils.lerp(g.scale.x, small, 1 - Math.exp(-7 * dt))));
    g.rotation.set(0.25, owlModel.rotation.y + head.rotation.y + Math.PI / 2, 0.12, 'YXZ');
    g.position.copy(mouthAt(beakGrip));
  }
}

function moveFireflies(dt) {
  // after a while half of them gather over the hiding place
  const helping = hunt.phase === 'listen' && hunt.t > HINT_SECONDS + 1;
  fireflyAt.forEach((f, i) => {
    const h = fireflyHome[i];
    const t = game.clock * 0.6 + i * 2.4;
    const to = vec(h.x + Math.sin(t) * 0.22, h.y + Math.sin(t * 1.7) * 0.1, h.z + Math.cos(t * 0.8) * 0.2);
    if (helping && i % 2) {
      const a = game.clock * 1.5 + i * 0.7;
      to.set(
        hunt.home.x + Math.cos(a) * 0.17,
        hunt.home.y + 0.36 + Math.sin(a * 2 + i) * 0.07,
        hunt.home.z + 0.1 + Math.sin(a) * 0.12,
      );
    }
    if (f.lengthSq()) {
      f.lerp(to, 1 - Math.exp(-1.6 * dt));
    } else {
      f.copy(to);
    }
    scratch.position.copy(f);
    scratch.rotation.set(0, t, 0);
    scratch.scale.setScalar(
      (0.35 + 0.65 * Math.max(0, Math.sin(game.clock * 1.9 + i * 1.9))) * (1 - 0.9 * windowView.dawn.value),
    );
    scratch.updateMatrix();
    fireflies.setMatrixAt(i, scratch.matrix);
  });
  fireflies.instanceMatrix.needsUpdate = true;
}
