// What the owl does in Cozy Nest: it shows how it is done, helps with every layer, and settles into the finished nest.
// Everything here only sets owl.target and owl.cue for this frame, so nothing is left over when it is interrupted.

import { page } from '../state.js';
import { clamp, smooth, vec } from '../helpers.js';
import { owl } from '../owl/state.js';
import { nest } from '../world/nest-catalog.js';
import { nestView, RIM_TIP, settleLayers, TRIM_AT } from '../world/nest-layers.js';
import { NEST_PERCH, offerSizes, placeDemoTwig } from '../world/nest-offers.js';
import { headPos } from '../input/hands.js';
import { sfx } from '../sound.js';
import { inNest } from '../owl/attention.js';
import { cozy, finishNest } from './cozy-nest.js';

const HOME = vec();
const BEHIND_STUMP = vec(0.3, -0.06, -0.36); // where it finds its twig
const AT_TRIM = vec(0, 0, -0.045); // where it stands to reach the front

// up and down again between two moments
const hump = (t, a, b) => smooth(t, a, a + 0.25) * (1 - smooth(t, b, b + 0.25));

// in a small arc, so it doesn't brush over the rim. Returns true once it is there
function goTo(spot) {
  const far = Math.hypot(owl.pos.x - spot.x, owl.pos.z - spot.z);
  owl.target.copy(spot);
  if (far > 0.03) owl.target.y += Math.min(page.calm ? 0.02 : 0.045, far * 0.45);
  return far < 0.03 && !owl.flying;
}

const needsPerch = () => cozy.phase === 'choose' || cozy.demo !== null;
export function restNestOwl() {
  goTo(needsPerch() ? NEST_PERCH : HOME);
}

export function moveNestOwl(dt) {
  if (cozy.demo !== null) showHow(dt);
  else if (cozy.turn) answer(dt);
  else if (cozy.phase === 'settle') settleIn(dt);
  else restNestOwl();
}

const attend = (at, bow = 0) => Object.assign(owl.cue, { face: at, look: at, bow });

/* The first twig */

function showHow(dt) {
  if (offerSizes.perch < 0.8) {
    goTo(HOME);
    return;
  }

  // 2.5 s: whatever happens, it goes on
  if (!goTo(NEST_PERCH) && !cozy.demo && cozy.t < 2.5) return;
  const was = cozy.demo;
  const t = (cozy.demo += dt);
  const at = s => was < s && t >= s;
  if (t < 0.95) attend(BEHIND_STUMP, 0.8 * hump(t, 0.05, 0.5));
  else if (t < 2.4) attend(RIM_TIP, 0.85 * hump(t, 1.2, 1.9));
  else if (t < 2.9) attend(RIM_TIP);
  if (at(0.45) || at(1.75)) sfx.rustle(owl.pos, 0.07);
  if (t > 0.45) placeDemoTwig(t < 1.75 ? 'beak' : 'nest');
  if (t < 3.6) return;
  cozy.demo = null;
  nest.introSeen = true;
}

// The player has started already. The twig only stays if it is in the nest and no rim is on its way
export function skipDemo() {
  if (cozy.demo !== null) {
    cozy.demo = null;
    nest.introSeen = true;
  }
  placeDemoTwig(null);
}

/* Its answer to a choice */

export function startNestTurn(layer, wait) {
  cozy.turn = { layer, t: -wait, n: 0 };
  nestView(layer).tilt = 1;
  if (nest[layer] === 'feathers' && !page.calm) nestView(layer).drift = 1;
}

export function stopNestTurn() {
  if (cozy.turn) settleLayers();
  cozy.turn = null;
}

const ANSWERS = { rim: tuckIn, bedding: tryOut, trim: straighten };

function answer(dt) {
  const turn = cozy.turn;
  turn.t += dt;

  // it is still on its way there, and the owl goes to where it will be needed
  if (turn.t < 0) {
    if (turn.layer === 'rim') goTo(NEST_PERCH);
    else if (turn.layer === 'trim') goTo(AT_TRIM);
    return;
  }

  // 3.5 s: whatever happens, it goes on
  if (ANSWERS[turn.layer](turn, nestView(turn.layer), dt) || turn.t > 3.5) stopNestTurn();
}

// from its perch. A vine springs back once
function tuckIn(turn, v, dt) {
  if (goTo(NEST_PERCH)) turn.n += dt;
  const { n } = turn;
  attend(RIM_TIP, 0.85 * hump(n, 0.1, 0.85));
  const back = nest.rim === 'vines' && !page.calm ? 0.75 * hump(n, 0.55, 0.62) : 0;
  v.tilt = Math.max(1 - smooth(n, 0.3, 0.55), back);
  if (n > 1.2) owl.cue.face = owl.cue.look = null;
  return n > 1.5;
}

// it hops in, wiggles once, and hops back to where it was
function tryOut(turn, v, dt) {
  if (goTo(HOME)) turn.n += dt;
  const { n } = turn;
  if (nest.bedding === 'moss') v.squash = Math.max(v.squash, smooth(n, 0, 0.2));
  v.tilt = 1 - smooth(n, 0.1, 0.4);
  owl.cue.wiggle = page.calm ? 0 : hump(n, 0.05, 0.55);
  if (n > 0.6 && n - dt <= 0.6) sfx.coo();
  return n > 0.95;
}

// it nudges one piece, looks at it, and then at the player
function straighten(turn, v, dt) {
  if (goTo(AT_TRIM)) turn.n += dt;
  const { n } = turn;
  attend(TRIM_AT, 0.8 * hump(n, 0.35, 0.75));
  v.tilt = 1 - smooth(n, 0.5, 0.8);
  if (nest.trim === 'berries' && !page.calm)
    v.tilt += 0.9 * Math.sin((n - 0.8) * 14) * Math.exp(-3 * (n - 0.8)) * (n > 0.8 ? 1 : 0);
  if (n > 1.35) owl.cue.face = owl.cue.look = null;
  return n > 1.65;
}

// moss rises again slowly, and a feather floats down, whatever the owl does
export function animateNestExtras(dt) {
  const moss = nestView('bedding');
  if (!(cozy.turn?.layer === 'bedding')) moss.squash = Math.max(0, moss.squash - dt * 0.6);
  if (!moss.wait) moss.drift = Math.max(0, moss.drift - dt / 1.7);
}

/* The finished nest */

const RISE = vec(-0.02, 0.02, -0.21);

function settleIn(dt) {
  const again = cozy.editing;

  cozy.arc += dt;

  // a little detour behind the nest, unless it sits in it already
  if (cozy.arc < 0.6 && !again && !page.calm) {
    owl.target.copy(RISE);
    return;
  }
  goTo(HOME);
  if (!inNest() && !cozy.landed && cozy.arc < 5) return;
  const was = cozy.landed;
  const t = (cozy.landed += dt);
  owl.cue.face = headPos;
  owl.cue.wiggle = page.calm ? 0 : hump(t, 0, 0.45);
  owl.cue.fluff = clamp(hump(t, 0.4, 2.2), 0, 1);
  owl.cue.doze = t > 0.9 && t < 2.3;
  if (was < 1.2 && t >= 1.2) sfx.hoot(0.5);
  if (t > (again ? 2.4 : 2.8)) finishNest();
}
