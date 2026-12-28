// What the buttons do: jobs for the mouse, one after the other.

import { game } from '../state.js';
import { clamp, vec } from '../helpers.js';
import { mouthAt } from '../owl/state.js';
import { hoppers } from '../world/grasshoppers.js';
import { takeOff } from '../world/hats.js';
import { toy } from '../world/toy-mouse.js';
import { sfx } from '../sound.js';
import { holdingSpot, wearingSpot } from '../input/reach.js';
import { pilot, pilotOff } from '../input/pilot.js';
import { takeToy } from '../games/fetch.js';

// One thing after the other. A hand that is held out goes down first.
export function addJob(id, j) {
  if (pilot.now?.id === id && (id === 'hand' || id === 'warm')) return;
  if (pilot.now?.id === 'hand') pilotOff();
  if (pilot.queue.length < 3) pilot.queue.push({ id, ...j });
}

export const pressSign = b => {
  if (b.going) return;
  b.going = 0.25;
  if (!b.quiet) sfx.grab();
};

const slideTo = (from, to, k) => from.clone().lerp(to, clamp(k, 0, 1));
export const holdHand = (at, done) => addJob('hand', { at: () => at, hold: done });
export const MOVES_AT = { left: vec(-0.2, 0.1, 0.08), right: vec(0.2, 0.1, 0.08), up: vec(0, 0.35, 0.08) };

// the mouse carries it from its branch to the owl, or away from the owl
export function wearHat(x, on) {
  let from = null;
  addJob('wear', {
    begin: M => {
      x.away = on;
      takeOff(x);
      x.by = M;
      from = x.g.position.clone();
      if (game.buddy) game.buddy = null;
      sfx.grab();
    },
    at: t => (from ? slideTo(from, on ? wearingSpot(x) : vec(-0.3, 0.2, 0.08), t / 0.5) : holdingSpot(x)),
    hold: on ? () => x.worn : 0.7,
    most: 3,
  });
}

export function tossToyTo(x, y) {
  let from = null;
  addJob('toss', {
    ready: () => ['home', 'beak'].includes(toy.mode),
    begin: M => {
      from = toy.g.position.clone();
      takeToy(M);
    },
    at: t => (from ? slideTo(from, vec(x, y, -0.45), t / 0.5) : toy.g.position),
    hold: 0.8,
  });
}

export function feedGrasshopper(b = null) {
  let from = null;
  addJob('feed', {
    ready: () => game.stage === 'feed',
    at: t => {
      b ??= hoppers.find(h => !h.eaten && !h.by);
      if (!b) return mouthAt();
      from ??= b.g.position.clone();
      return slideTo(from, mouthAt(), (t - 0.15) / 0.6);
    },
    hold: () => !b || b.eaten,
    most: 3,
  });
}
