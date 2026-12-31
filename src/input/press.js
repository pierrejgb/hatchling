// Pressing buttons and signs in the room, and ringing the bell.

import * as THREE from 'three';
import { game } from '../state.js';
import { vec } from '../helpers.js';
import { root } from '../scene.js';
import { owl } from '../owl/state.js';
import { toy } from '../world/toy-mouse.js';
import { BELL_AT } from '../menu/state.js';
import { gapTo, hands, palmUp } from './hands.js';
import { sfx } from '../sound.js';
import { bell, chimeBell } from '../menu/bell.js';
import { isCarrying, nearThing, nearToy, offerInFront } from './reach.js';
import { showPointer } from './pointers.js';
import { mouseParked } from '../page/speech.js';

// a hand at the bell is there to ring it, not to call the owl to that place. On a screen: pointing at it
export const nearBell = h =>
  h.flat
    ? new THREE.Ray(h.origin, h.dir).distanceToPoint(BELL_AT) < 0.06
    : Math.min(h.pos.distanceTo(BELL_AT), h.tip.distanceTo(BELL_AT)) < 0.13;

// true at the moment somebody rings it: like a sign, or by touching it in any way
export function bellRung(dt, hs) {
  const was = bell.going;
  buttonPushed(bell, dt, hs);
  let hit = !!bell.going && !was;
  for (const h of hands) {
    const on =
      h.active && !h.flat && h.sure > 0.2 && bell.out > 0.8 && h.tip.distanceTo(BELL_AT) < (h.atBell ? 0.06 : 0.038);
    if (on && !h.atBell && !hit && !bell.wait && hs.includes(h) && !isCarrying(h) && !(h === game.buddy && game.sat))
      hit = true;
    h.atBell = on;
  }
  if (hit) chimeBell();
  return hit;
}

export const inButtonZone = (b, at) => {
  const p = b.g.worldToLocal(root.localToWorld(at.clone()));
  return Math.abs(p.x) < b.w / 2 + b.slop && Math.abs(p.y) < b.h / 2 + b.slop && Math.abs(p.z) < b.deep;
};

// Closing the fingers moves a hand a little, so a pinch counts for the button the hand was at just before.
function touchesButton(b, h) {
  const was = h.down && h.speeds[0]?.[2];
  return inButtonZone(b, was && b.rivals.some(x => inButtonZone(x, was)) ? was : h.pos);
}

// a place as seen from the button, whose front is at z = b.front
const seenFrom = (b, p) => b.g.worldToLocal(root.localToWorld(p.clone()));
const isOver = (b, p, slop) => Math.abs(p.x) < b.w / 2 + slop && Math.abs(p.y) < b.h / 2 + slop;

// Returns true once this button has been pressed all the way down. mine: nothing else wants the hands right now, as
// with the open menu.
export function buttonPushed(b, dt, hs, mine = false) {
  const slide = z => {
    b.cap.position.z += (z - b.cap.position.z) * (1 - Math.exp(-30 * dt));
  };
  b.hot = false;
  if (b.going) {
    b.going -= dt;
    slide(-b.dip);
    if (b.going > 0) return false;
    b.going = 0;
    return true;
  }
  b.wait = Math.max(0, b.wait - dt);
  const middle = owl.pos.clone().add(vec(0, 0.09 * owl.size, 0));
  let push = 0;
  if (b.out > 0.8) {
    for (const h of hs) {
      if (mouseParked(h)) continue;
      const calling = !mine && h === game.buddy;

      // the hand that holds the owl can still point, unless the owl holds out the toy: then a squeeze takes that
      const perch = calling && game.sat;
      if (h.done || (!mine && isBusy(h, b, middle, calling, perch))) {
        b.ahead.delete(h);
        continue;
      }
      const { aimed, touching } = aimAt(b, h, perch);
      const depth = h.flat || perch ? null : pokeDepth(b, h);
      if (depth !== null) push = Math.max(push, depth);
      const poked = depth !== null && push > 0.008;
      if (!b.wait && (poked || (h.down && (touching || (aimed && (h.flat || h.aims >= (b.steady ?? 0))))))) {
        press(b, h, mine);
      }
    }
  }
  if (b.fresh && b.wait) b.ahead.clear();
  slide(push ? -Math.min(push, b.dip) : b.hot ? 0.004 : 0);
  b.lit += ((b.hot ? 0.45 : 0) - b.lit) * (1 - Math.exp(-12 * dt));
  b.glow(b.lit);
  return false;
}

// Hands that are busy with the owl, a hat or the toy don't count, even if they happen to point this way.
const isBusy = (h, b, middle, calling, perch) =>
  isCarrying(h) ||
  h.petting ||
  nearToy(h) ||
  (perch && toy.mode === 'beak') ||
  (!h.flat && ((!calling && gapTo(h, middle) < 0.2 && !owl.flying) || nearThing(h)) && !inButtonZone(b, h.pos));

// does this hand point at the button, or touch it?
function aimAt(b, h, perch) {
  const o = seenFrom(b, h.origin);
  const d = seenFrom(b, h.origin.clone().add(h.dir)).sub(o);
  const k = (b.front - o.z) / d.z;
  const over = d.z < 0 && k > 0 && isOver(b, o.addScaledVector(d, k), h.flat ? b.slop / 2 : b.slop);
  const aimed = over && !palmUp(h) && !offerInFront(h, k);
  const touching = !h.flat && !perch && touchesButton(b, h);
  if (aimed || touching) b.hot = h.hot = true;
  if (aimed) showPointer(h, 1, root.worldToLocal(b.g.localToWorld(o.clone())));
  return { aimed, touching };
}

// a fingertip or controller tip that comes from the front and pushes in. Returns how far it is in, or null.
function pokeDepth(b, h) {
  const t = seenFrom(b, h.tip);

  // where it was just before it touched. Sliding across, or passing by on the way down, is not a poke
  const from = b.ahead.get(h);
  if (t.z > b.front) {
    if (!from || t.z > b.front + 0.02) b.ahead.set(h, t);
  } else if (!isOver(b, t, b.slop / 2)) {
    b.ahead.delete(h);
  } else if (from && t.z > -0.05 && from.z - t.z > 0.7 * Math.hypot(from.x - t.x, from.y - t.y)) {
    return b.front - t.z;
  }
  return null;
}

function press(b, h, mine) {
  b.going = 0.25;
  h.done = true;
  if (!mine && h === game.buddy) {
    game.buddy = null;
    h.wait = 3;
  }
  b.rivals.forEach(x => x.ahead.clear());
  if (!b.quiet) sfx.grab();
}
