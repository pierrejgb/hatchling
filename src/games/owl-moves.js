// Little things that the grown owl does by itself when nobody is doing anything: it shakes its feathers, preens, sneezes,
// straightens its nest, and falls asleep in the end. On a hand, it greets somebody who brings it close to look at it.
// There is nothing to gain from any of this, and nothing waits for it: whatever the player does ends it at once. The open
// menu is a part of the place where the owl lives, so it goes on there too, as long as nobody is looking for a game.

import { FACE_TO_FACE, FIRST_MOVE, NEXT_MOVE, SLEEP_SECONDS, STARE_SECONDS } from '../settings.js';
import { game, page } from '../state.js';
import { pick, rand, smooth } from '../helpers.js';
import { renderer } from '../scene.js';
import { headAt, owl } from '../owl/state.js';
import { hats } from '../world/hats.js';
import { toy } from '../world/toy-mouse.js';
import { nest } from '../world/nest-catalog.js';
import { nestView, RIM_TIP, TRIM_AT } from '../world/nest-layers.js';
import { bellCall, menu } from '../menu/state.js';
import { gaze, hands, headPos } from '../input/hands.js';
import { sfx } from '../sound.js';
import { inNest } from '../owl/attention.js';
import { landing } from './first-landing.js';
import { hunt } from './night-hunt.js';
import { isQuiet, visitor } from './visitor.js';

export const moves = {
  now: null, // the name of what it is doing, of MOVES
  t: 0, // seconds since that began
  side: 1, // which wing: 1 its left, -1 its right
  where: null, // nest, menu, hand, bell or first: see whereItIs
  quiet: 0, // seconds that nothing has happened there
  first: 15, // how long it has to be quiet before the first one
  gap: 0, // seconds until the next one
  last: '',
  asleep: false,
  awake: 9, // seconds since it woke up
  shaken: false, // it has shaken its feathers on this hand
  close: 0, // seconds that it has been held close to the player's face
  greeted: false, // it has greeted them, this time
  wobble: 9, // seconds since that made its hat wobble
  layer: null, // of the nest: what it straightens
  face: 0, // which way it was turned before that
};

const since = { sneeze: 0, fix: 0, greet: 99 }; // seconds of playing

export function forgetMoves() {
  stop();
  Object.assign(moves, {
    where: null,
    quiet: 0,
    gap: 0,
    last: '',
    asleep: false,
    awake: 9,
    shaken: false,
    close: 0,
    greeted: false,
    wobble: 9,
  });
  Object.assign(since, { sneeze: 200, fix: 120, greet: 99 });
}

// up and down again between two moments
const hump = (t, a, b, soft = 0.25) => smooth(t, a, a + soft) * (1 - smooth(t, b, b + soft));
const once = (at, dt) => moves.t >= at && moves.t - dt < at;

// time: how long it takes, often: how likely it is, may: whether it makes sense now, act: called in every frame
const MOVES = {
  shake: { time: 1.9, often: 3, act: shakeFeathers },
  preen: { time: 3.6, often: 3, act: preen },
  sneeze: { time: 2, often: 1, may: () => since.sneeze > 300, act: sneeze },
  fix: { time: 3, often: 2, may: () => since.fix > 180 && !!(nest.rim || nest.trim), act: straighten },
  greet: { time: 4.2, often: 0, act: greet },
  yawn: { time: 2.3, often: 0, act: yawn },
  stretch: { time: 1.4, often: 0, act: stretch },
};

function shakeFeathers(t, dt) {
  const cue = owl.cue;
  const on = hump(t, 0.3, 1);
  cue.fluff = 2 * hump(t, 0.05, 1.2);
  cue.wings = 0.45 * hump(t, 0.2, 1);
  cue.doze = t > 0.25 && t < 1.15;
  if (!page.calm) {
    cue.wiggle = 0.8 * on;
    cue.tilt = 0.24 * on * Math.sin(t * 24);
    if (once(1.05, dt)) moves.wobble = 0;
  }
  if (once(0.35, dt)) sfx.rustle(owl.pos, 0.06);
}

// it turns its head to one wing and nibbles at it
function preen(t, dt) {
  const cue = owl.cue;
  const on = hump(t, 0.1, 2.7, 0.4);
  if (on < 0.02) return;
  cue.turn = moves.side * 1.35 * on;
  cue.nod = 0.42 * on + 0.06 * Math.sin(t * 9) * hump(t, 0.8, 2.5);
  cue.wing = moves.side;
  cue.spread = 0.3 * on;
  cue.doze = t > 0.7 && t < 2.6;
  if (t > 0.9 && t < 2.5) owl.chew = Math.max(owl.chew, 0.05);
  if (once(1, dt) || once(1.8, dt)) sfx.rustle(owl.pos, 0.03);
}

function sneeze(t, dt) {
  const cue = owl.cue;
  cue.nod = t < 0.78 ? -0.32 * smooth(t, 0.1, 0.7) : t < 1.05 ? 0.38 : null;
  cue.mouth = 0.5 * hump(t, 0.25, 0.7, 0.12);
  cue.doze = (t > 0.35 && t < 1.02) || (t > 1.2 && t < 1.3);
  cue.fluff = 1.3 * hump(t, 0.75, 0.95, 0.1);
  if (once(0.5, dt)) sfx.sneeze();
  if (once(0.78, dt)) owl.hop = Math.max(owl.hop, page.calm ? 0 : 0.3);
  if (t > 1.05) cue.tilt = 0.24 * (1 - smooth(t, 1.7, 2));
}

// It pushes a loose twig or a decoration out of place, and back
function straighten(t, dt) {
  const v = nestView(moves.layer);
  const at = moves.layer === 'rim' ? RIM_TIP : TRIM_AT;
  const cue = owl.cue;
  if (t < 2.5) cue.face = cue.look = at;
  cue.step = 0.045 * hump(t, 0.3, 2, 0.4);
  cue.bow = 0.8 * hump(t, 0.6, 1.75);
  v.tilt = 0.7 * hump(t, 1, 1.35, 0.2);
  if (once(1.05, dt)) sfx.rustle(at, 0.05);
  if (once(2.5, dt)) owl.face = moves.face;
}

// Face to face: two slow blinks, as between friends, with a soft warble and a tilt of the head
function greet(t, dt) {
  const cue = owl.cue;
  cue.look = cue.face = headPos;
  cue.doze = (t > 0.3 && t < 1.15) || (t > 2.5 && t < 3.2);
  cue.tilt = moves.side * 0.34 * hump(t, 1.2, 3.4, 0.45);
  cue.fluff = 0.5 * hump(t, 1, 3.1, 0.5);
  if (once(1.35, dt)) sfx.fond(1.7);
}

function yawn(t, dt) {
  const cue = owl.cue;
  cue.mouth = hump(t, 0.35, 1.3, 0.35);
  cue.nod = -0.26 * hump(t, 0.2, 1.4, 0.4);
  if (cue.nod > -0.01) cue.nod = null;
  cue.doze = t > 0.4 && t < 1.75;
  if (once(0.45, dt)) sfx.yawn();
}

function sleep() {
  const cue = owl.cue;
  cue.doze = cue.rest = true;
  cue.nod = 0.3;
  cue.turn = 0;
  cue.tilt = 0.15;
  cue.fluff = 0.7;
}

// one wing, as far as it goes
function stretch(t) {
  const cue = owl.cue;
  const on = hump(t, 0.1, 0.85);
  cue.wing = moves.side;
  cue.spread = on;
  cue.roll = moves.side * 0.14 * on;
  cue.doze = t < 0.6;
}

// Where the owl is while nothing is going on, or null. bell: it was asleep, and has been called. first: on a hand for the
// first time, and its name has been said
function whereItIs() {
  if (game.stage === 'perch') return landing.phase === 'meet' && landing.t > 4 && game.sat && !owl.petTo ? 'first' : null;
  if (game.stage !== 'finale' || game.paused || game.arriving || game.trial || hunt.phase || owl.flying) return null;
  if (toy.mode !== 'home' || hats.some(x => x.by) || owl.petTo) return null;
  if (menu.open) {
    if (menu.u < 1 || menu.page !== 'main' || looksForGame()) return null;
    if (game.buddy) return game.sat ? 'hand' : null;
    return inNest() ? 'menu' : null;
  }
  if (game.buddy) return game.sat ? 'hand' : null;
  if (bellCall.t) return inNest() ? 'bell' : null;
  return isQuiet() ? 'nest' : null;
}

// Is somebody using the open menu? A hand in a lap can point at the same sign forever, and on the page the focus is
// always on some button, so after a while that doesn't count anymore
const looksForGame = () => (menu.over && menu.stare < STARE_SECONDS) || hands.some(h => h.active && h.pinch);

// called when the bell rings. Returns true if the owl was asleep: then it stretches first
export function wakeForBell() {
  if (!moves.asleep && moves.awake > 1.5) return false;
  wakeUp();
  moves.awake = 9;
  beginMove('stretch');
  moves.where = 'bell';
  return true;
}

export const isStretching = () => moves.now === 'stretch';

function wakeUp() {
  moves.asleep = false;
  moves.awake = 0;
  moves.quiet = 0;
  moves.gap = rand(...NEXT_MOVE);
}

export function beginMove(name) {
  stop();
  Object.assign(moves, { now: name, t: 0, side: pick([-1, 1]), face: owl.face });
  if (name !== 'stretch' && name !== 'yawn') moves.last = name;
  if (name in since) since[name] = 0;
  if (name === 'fix') moves.layer = pick(['rim', 'trim'].filter(l => nest[l]));
}

function stop() {
  if (moves.now === 'fix') {
    nestView(moves.layer).tilt = 0;

    // it turns back, unless it has already turned to something else
    if (owl.cue.face === null) owl.face = moves.face;
  }
  moves.now = null;
}

export function animateMoves(dt) {
  for (const id in since) since[id] += dt;
  moves.gap = Math.max(0, moves.gap - dt);
  moves.awake += dt;
  wobbleHat(dt);
  const where = whereItIs();
  if (where !== moves.where) {
    moves.where = where;
    moves.quiet = 0;
    moves.first = rand(...FIRST_MOVE);
    stop();
    if (moves.asleep) wakeUp();
  }
  if (!game.buddy) moves.shaken = false;
  noticeFace(dt);
  if (!where) return;
  moves.quiet += dt;
  if (moves.now) act(dt);
  else if (moves.asleep) sleep();
  else chooseMove();
}

function act(dt) {
  const m = MOVES[moves.now];
  moves.t += dt;
  if (moves.t < m.time) {
    m.act(moves.t, dt);
    return;
  }
  const slept = moves.now === 'yawn';
  stop();
  moves.gap = rand(...NEXT_MOVE);
  if (slept) {
    moves.asleep = true;
    sleep();
  }
}

function chooseMove() {
  const { where, quiet } = moves;
  if (where === 'hand' || where === 'first') {
    if (moves.close > 0.3 && !moves.greeted && since.greet > 20) {
      moves.greeted = true;
      beginMove('greet');
    }
    if (moves.now || moves.close || moves.shaken || game.sat < 6 || where === 'first') return;
    moves.shaken = true;
    beginMove('shake');
  } else if (where !== 'bell' && quiet > SLEEP_SECONDS && !visitorIsHere()) {
    beginMove('yawn');
  } else if (where !== 'bell' && !moves.gap && quiet > moves.first && !visitorIsHere()) {
    const list = Object.keys(MOVES).filter(id => id !== moves.last && (MOVES[id].may?.() ?? true));
    const next = pick(list.flatMap(id => Array(MOVES[id].often).fill(id)));
    if (next) beginMove(next);
  }
}

// Is it held close to the player's face, and do they look at it? Only in the headset, where there is a face to come
// close to. It has to be taken away again before it can greet them once more
function noticeFace(dt) {
  const to = headAt().sub(headPos);
  const far = to.length();
  const held = renderer.xr.isPresenting && game.sat > 1 && game.buddy && !game.buddy.flat;
  if (!held || far > FACE_TO_FACE + 0.07) Object.assign(moves, { close: 0, greeted: false });
  else if (far < FACE_TO_FACE && to.angleTo(gaze) < 0.7) moves.close += dt;
}

export const visitorIsHere = () => visitor.here || visitor.going > 0;

// The two hats with a wide brim don't sit as tight: they wobble after a shake, and the owl tosses its head to set them
// right
const LOOSE = ['wizard hat', 'sun hat'];

function wobbleHat(dt) {
  if (moves.wobble > 1.5) return;
  moves.wobble += dt;
  const t = moves.wobble;
  const hat = hats.find(x => x.worn && LOOSE.includes(x.title));
  if (!hat) return;
  const on = t < 1.5 ? Math.exp(-2.2 * t) : 0;
  hat.g.rotation.set(hat.turn.x + 0.2 * on * Math.sin(t * 7), hat.turn.y, hat.turn.z + 0.3 * on * Math.sin(t * 13));
  if (moves.now === 'shake') owl.cue.nod = -0.2 * hump(t, 0.3, 0.5, 0.15);
}
