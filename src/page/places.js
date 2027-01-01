// Where each button lies in the picture.

import * as THREE from 'three';
import { game, page } from '../state.js';
import { clamp, vec } from '../helpers.js';
import { camera, root } from '../scene.js';
import { owl } from '../owl/state.js';
import { hoppers } from '../world/grasshoppers.js';
import { hats } from '../world/hats.js';
import { offerOf } from '../world/nest-offers.js';
import { BELL_AT, menu } from '../menu/state.js';
import { hands, MOUSE } from '../input/hands.js';
import { trees } from '../world/trees.js';
import { inMeadow, intoRoom, nightWindow, SPOTS, WINDOW_RADIUS } from '../world/night-window.js';
import { keepSign, menuSign, signs, skipSign, sureSign } from '../menu/sign-tree.js';
import { backSign, changeSigns, noneSign, plainSign } from '../menu/nest-signs.js';
import { doneButton } from '../menu/done-sign.js';
import { canvas } from '../input/mouse.js';
import { feedGrasshopper } from './jobs.js';
import { possibleActions } from './actions.js';
import { buttons } from './buttons.js';

// Where each button lies in the picture: { b: a sign in the game } or { at: its middle, w, h: size in meters }. The
// player sees the thing itself, and the button is an outline around it while it has the focus. Buttons for which there
// is nothing to see get a small sign of their own: { at, sign: true }.
const ON_STUMP = vec(0, -0.115, 0.1);

const SIGNS_AT = {
  begin: ON_STUMP,
  warm: ON_STUMP,
  feed: ON_STUMP,
  hand: ON_STUMP,
  home: ON_STUMP,
  fly: ON_STUMP,
  'move-left': vec(-0.3, 0.13, 0.08),
  'move-right': vec(0.3, 0.13, 0.08),
  'move-up': vec(0, 0.39, 0.08),
  'star-left': vec(-0.42, 0.24, 0.08),
  'star-middle': vec(0, 0.41, 0.08),
  'star-right': vec(0.42, 0.24, 0.08),
  'toss-left': vec(-0.44, 0.1, 0.08),
  'toss-straight ahead': vec(0, 0.41, 0.08),
  'toss-right': vec(0.44, 0.1, 0.08),
};

function placeOfButton(key) {
  if (SIGNS_AT[key]) return { at: SIGNS_AT[key], sign: true };
  const [kind, ...rest] = key.split('-');
  const id = rest.join('-');
  if (rest[0] === 'change') return { b: changeSigns[rest[1]] };
  if (kind === 'nest' && rest.length > 1)
    return {
      at: offerOf(rest[1])
        .home.clone()
        .add(vec(0, 0.02, 0)),
      w: 0.105,
      h: 0.08,
    };
  if (kind === 'game') return { b: signs.find(b => b.game.id === id) };
  if (kind === 'tree') {
    const t = trees[id];
    return { at: t.at.clone().add(vec(0, 0.12 * t.k, 0)), w: 0.46 * t.k, h: 0.52 * t.k, round: true };
  }
  if (kind === 'spot') {
    const [x, z] = SPOTS[id];
    return {
      at: intoRoom(inMeadow([x, z]).add(vec(0, 0.12, 0))),
      w: z < -2.5 ? 0.13 : 0.17,
      h: z < -2.5 ? 0.12 : 0.16,
      round: true,
      window: true,
    };
  }
  if (kind === 'hat') {
    const box = new THREE.Box3().setFromObject(hats.find(x => x.title === id).g);
    const s = box.getSize(vec());
    return { at: root.worldToLocal(box.getCenter(vec())), w: Math.max(0.05, s.x), h: Math.max(0.05, s.y) };
  }
  if (kind === 'hopper') return { at: hoppers[id].g.position, w: 0.09, h: 0.09 };
  if (key === 'bell') return { at: BELL_AT.clone().add(vec(0, 0.012, 0)), w: 0.08, h: 0.085 };
  if (key === 'egg') return { at: vec(0, 0.05, 0), w: 0.11, h: 0.14 };
  if (key === 'pet')
    return { at: owl.pos.clone().add(vec(0, 0.092 * owl.size, 0)), w: 0.125 * owl.size, h: 0.19 * owl.size };
  return {
    b: {
      menu: menuSign,
      close: menuSign,
      keep: keepSign,
      sure: sureSign,
      skip: skipSign,
      leave: doneButton,
      done: doneButton,
      'nest-back': backSign,
      'nest-none': noneSign,
      'nest-plain': plainSign,
      'nest-done': doneButton,
    }[key],
  };
}

// in pixels, from the top left of the picture: x and y of the middle, w and h
function boxOfButton(key) {
  const p = placeOfButton(key);
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  const at = p.b ? p.b.g.localToWorld(vec(0, 0, p.b.front)) : root.localToWorld(p.at.clone());
  const sizeAt = p =>
    H / 2 / Math.tan(Math.PI / 8) / Math.max(0.1, p.clone().applyMatrix4(camera.matrixWorldInverse).z * -1);
  let size = sizeAt(at);
  at.project(camera);

  // some places in the meadow lie behind the edge of the window: then where the meadow ends on that side
  if (p.window) {
    const mid = root.localToWorld(nightWindow.position.clone());
    const most = WINDOW_RADIUS * nightWindow.scale.x * 0.72;
    size = sizeAt(mid);
    mid.project(camera);
    const dx = ((at.x - mid.x) / 2) * W;
    const dy = ((at.y - mid.y) / 2) * H;
    const k = Math.min(1, (most * size) / Math.max(1, Math.hypot(dx, dy)));
    at.x = mid.x + ((dx * k) / W) * 2;
    at.y = mid.y + ((dy * k) / H) * 2;
  }
  return {
    ...p,
    x: ((at.x + 1) / 2) * W,
    y: ((1 - at.y) / 2) * H,
    w: (p.b?.w ?? p.w ?? 0) * size + 6,
    h: (p.b?.h ?? p.h ?? 0) * size + 6,
  };
}

export const thingAt = e => {
  const r = canvas.getBoundingClientRect();
  const x = e.clientX - r.left;
  const y = e.clientY - r.top;
  const on = key => {
    const q = boxOfButton(key);
    return Math.abs(q.x - x) < q.w / 2 && Math.abs(q.y - y) < q.h / 2;
  };
  const lit = hands[MOUSE].target?.t.x;
  const food =
    game.stage === 'feed' &&
    !menu.open &&
    (hoppers.find(b => b === lit) ?? hoppers.find((b, i) => !b.eaten && !b.by && on('hopper-' + i)));
  if (food) return { run: () => feedGrasshopper(food) };
  const all = possibleActions().filter(a => /^(hat-|warm|pet|nest-(rim|bedding|trim)-)/.test(a.key) && !a.off);
  return (
    all.find(a => lit?.material && a.key === 'nest-' + lit.layer + '-' + lit.id) ??
    all.find(a => a.key === 'hat-' + lit?.title) ??
    all.find(a => on(a.key === 'warm' ? 'egg' : a.key))
  );
};

// The label of the button with the focus: under its outline, or above it where the picture ends, and never past the sides
function placeLabel(b, q) {
  const label = b.firstChild;
  const half = label.offsetWidth / 2 + 6;
  const need = q.h / 2 + 12 + label.offsetHeight + 4;
  b.classList.toggle('above', !q.round && q.y + need > canvas.clientHeight && q.y > need);
  const x = half * 2 > canvas.clientWidth ? canvas.clientWidth / 2 : clamp(q.x, half, canvas.clientWidth - half);
  const shift = Math.round(x - q.x) + 'px';
  if (b.style.getPropertyValue('--shift') !== shift) b.style.setProperty('--shift', shift);
}

// over the things in the picture
export function placeButtons() {
  if (!page.pic) return;
  for (const [key, b] of buttons) {
    if (!b.act) continue;
    const q = boxOfButton(key);

    // all of it in view, below the settings and, on the stump, beside the sign that hangs there and above Done
    if (q.sign) {
      const half = b.offsetWidth / 2 + 8;
      const tall = b.offsetHeight / 2 + 4;
      const beside = q.at === ON_STUMP && ['menu', 'skip'].find(k => buttons.has(k));
      const s = beside && boxOfButton(beside);
      q.x = clamp(q.x, half, (s ? Math.min(canvas.clientWidth, s.x - s.w / 2) : canvas.clientWidth) - half);
      q.y = clamp(q.y, 52 + tall, canvas.clientHeight - tall);
      if (q.at === ON_STUMP && buttons.has('done')) {
        const done = boxOfButton('done');
        q.y = Math.min(q.y, done.y - done.h / 2 - tall);
      }
    }
    const to = [q.x, q.y, q.sign ? 0 : q.w, q.sign ? 0 : q.h].map(Math.round).join(' ');
    if (b.dataset.at !== to) {
      b.dataset.at = to;
      b.className = q.sign ? 'sign' : q.window ? 'spot' : q.round ? 'round' : q.b ? 'worded' : '';
      const [x, y, w, h] = to.split(' ');
      Object.assign(b.style, {
        left: x + 'px',
        top: y + 'px',
        width: q.sign ? '' : w + 'px',
        height: q.sign ? '' : h + 'px',
      });
    }
    if (!q.sign && !q.b && b === document.activeElement) placeLabel(b, q);
  }
}
