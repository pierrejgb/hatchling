// Cozy Nest: the player and the owl make the nest nicer together, one layer at a time. What is in the nest is kept in
// world/nest-catalog.js and stays there; this file is only about the activity.

import { MENU_QUIET } from '../settings.js';
import { game, page } from '../state.js';
import { vec } from '../helpers.js';
import { onPage } from '../scene.js';
import { owl } from '../owl/state.js';
import {
  clearNest,
  materialOf,
  nest,
  NEST_LAYERS,
  nestIsDone,
  nestIsPlain,
  nestLayers,
  nextLayer,
  NONE,
} from '../world/nest-catalog.js';
import { animateNestLayers, settleLayers, showNest, showTarget } from '../world/nest-layers.js';
import {
  animateOffers,
  clearOffers,
  dropOffers,
  foldOffers,
  GIVE_SECONDS,
  giveOffer,
  heldOffer,
  offerOf,
} from '../world/nest-offers.js';
import { menu } from '../menu/state.js';
import { gapTo, hands } from '../input/hands.js';
import { sfx } from '../sound.js';
import {
  backSign,
  changeSigns,
  forgetNestPress,
  helpSign,
  nameNestSigns,
  nestSigns,
  noneSign,
  plainSign,
} from '../menu/nest-signs.js';
import { doneButton } from '../menu/done-sign.js';
import { isCarrying, nearThing } from '../input/reach.js';
import { showPointer } from '../input/pointers.js';
import { buttonPushed } from '../input/press.js';
import { addStamp } from '../menu/menu.js';
import { putThingsBack, setStage, stopGame } from './play.js';
import { comeAlong, reachForThings } from './picking-up.js';
import { animateNestExtras, moveNestOwl, restNestOwl, skipDemo, startNestTurn, stopNestTurn } from './cozy-nest-owl.js';
import { sayNest, settledWords } from './cozy-nest-words.js';
import { clearVisitor } from './visitor.js';

export const cozy = {
  phase: null, // null (not playing), choose (a material for one layer), edit (what to change) or settle (the owl does)
  t: 0, // seconds in this phase
  layer: null, // the one that is being made, or was made last
  editing: false, // the player made something of it before, so everything can be changed
  was: null, // the nest when the activity began
  before: null, // the nest before it was emptied, to put it back
  added: null, // what was put in last: { layer, made }
  misses: 0, // times it was let go of somewhere else
  helped: 0, // seconds left of saying that the owl helps
  // What the owl is doing: its first twig (seconds, or null), and its answer to a choice: { layer, t: seconds, n:
  // seconds since it got to the right place, flies: it brings the material itself }
  demo: null,
  turn: null,
  shown: false, // it began with that twig
  arc: 0, // seconds of settling in
  landed: 0, // seconds in the finished nest
};

// The owl does the placing. Always for those who can only aim, because nothing can be carried that way
export const owlHelps = () => game.pointing || (nest.assisted && helpIsOffered());
// Only for hands that can carry something. On the page and on a phone a tap is enough
export const helpIsOffered = () => !onPage() && !game.pointing && !game.handheld;

export function startNest() {
  setStage('nest');
  putThingsBack();
  owl.petTo = 0;
  hands.forEach(h => {
    h.petting = false;
  });
  Object.assign(cozy, { was: nestLayers(), before: null, added: null, helped: 0, turn: null, arc: 0, landed: 0 });
  cozy.shown = !nest.introSeen && !nest.begun;
  cozy.demo = cozy.shown ? 0 : null;
  cozy.editing = nest.begun;
  if (cozy.editing) openEditor();
  else openLayer(nextLayer().id);
}

// Only the activity ends here. The nest stays as it is.
export function endNest() {
  stopNestTurn();
  clearOffers();
  settleLayers();
  forgetNestPress();
  showTarget(null, null);
  Object.assign(cozy, { phase: null, t: 0, layer: null, demo: null, added: null, before: null });
}

// a new egg: the plain nest, and no visitor
export function forgetNest() {
  endNest();
  clearNest();
  showNest();
  settleLayers();
  foldOffers();
  clearVisitor();
}

function setNestPhase(phase) {
  cozy.phase = phase;
  cozy.t = 0;
  forgetNestPress(0.4);
  nameNestSigns(cozy.layer);

  // what is pressed now has done its work
  hands.forEach(h => {
    h.done = h.pinch;
  });
}

function openLayer(layer) {
  cozy.layer = layer;
  cozy.misses = 0;
  setNestPhase('choose');
}

const openEditor = () => setNestPhase('edit');

// The signs that are there right now
export function nestSignsOut() {
  if (game.stage !== 'nest' || menu.open || menu.u) return [];
  if (cozy.phase === 'edit')
    return [...Object.values(changeSigns), doneButton, ...(plainIsOffered() ? [plainSign] : [])];
  if (cozy.phase !== 'choose') return [];
  return [
    ...(cozy.editing ? [backSign] : []),
    ...(noneIsOffered() ? [noneSign] : []),
    ...(helpIsOffered() ? [helpSign] : []),
  ];
}

// there is something to take out, or to put back
export const plainIsOffered = () => !nestIsPlain() || !!cozy.before;
export const noneIsOffered = () => cozy.editing && !!nest[cozy.layer];

/* What the player can do. Every way of playing comes through these, and they check whether it still makes sense: a tap
   or a button on the page can come late. */

const isPlaying = phase => game.stage === 'nest' && cozy.phase === phase && !menu.open && !(page.halted && onPage());

// The one way in which a material gets into the nest, or out of it (id 'none'). flies: from its twig, by way of the owl
export function placeMaterial(layer, id, flies = true) {
  const made = id === NONE.id ? NONE : materialOf(layer, id);
  if (!isPlaying('choose') || cozy.layer !== layer || !made) return false;
  const wasDone = nestIsDone();
  const slow = flies && !page.calm;
  nest[layer] = made === NONE ? null : id;
  nest.begun = true;
  cozy.added = { layer, made };
  skipDemo();
  stopNestTurn();
  dropOffers();
  if (made === NONE) {
    showNest();
  } else {
    giveOffer(offerOf(id), slow);
    showNest(layer, slow ? GIVE_SECONDS : 0);
    startNestTurn(layer, slow ? GIVE_SECONDS : 0);
  }
  sfx.rustle(vec(0, 0.03, 0), 0.09);
  const next = nextLayer();
  if (cozy.editing) {
    openEditor();
  } else if (next) {
    openLayer(next.id);
  } else {
    setNestPhase('settle');
  }
  if (!wasDone && nestIsDone()) addStamp('nest');
  return true;
}

// Everything out at once, and with the next press everything back in
export function emptyNest() {
  if (!isPlaying('edit') || !plainIsOffered()) return;
  stopNestTurn();
  cozy.added = null;
  if (nestIsPlain()) {
    Object.assign(nest, cozy.before);
    cozy.before = null;
  } else {
    cozy.before = nestLayers();
    Object.assign(nest, { rim: null, bedding: null, trim: null });
  }
  showNest();
  sfx.rustle(vec(0, 0.03, 0), 0.09);
  owl.hop = Math.max(owl.hop, page.calm ? 0 : 0.35);
  forgetNestPress(0.6);
  nameNestSigns();
}

export function changeLayer(layer) {
  if (!isPlaying('edit')) return;
  stopNestTurn();
  cozy.added = null;
  openLayer(layer);
}

// the nest stays as it was
export function backToEditor() {
  if (!isPlaying('choose') || !cozy.editing) return;
  dropOffers();
  openEditor();
}

export function finishEditing() {
  if (!isPlaying('edit')) return;
  stopNestTurn();
  if (NEST_LAYERS.some(l => nest[l.id] !== cozy.was[l.id])) setNestPhase('settle');
  else {
    stopGame();
    menu.later = MENU_QUIET;
  }
}

function switchHelp() {
  if (!isPlaying('choose')) return;
  nest.assisted = !nest.assisted;
  dropOffers();
  cozy.misses = 0;
  cozy.helped = nest.assisted ? 5 : 0;
  forgetNestPress(0.6);
  nameNestSigns();
}

// A quiet end: no fanfare, and a crown that was earned waits until this has been said
export function finishNest() {
  const [title, text, step] = settledWords();
  stopGame();
  game.cheer = { title, text, step, t: 0, quiet: true };
  menu.later = MENU_QUIET + 1;
}

/* A bundle in the hand */

const NEST_MIDDLE = vec(0, 0.02, 0);

// at the nest: a wide area, so nobody has to aim. Not below it, where the stump is
const atNest = (p, r, top) => Math.hypot(p.x, p.z) < r && p.y > -0.06 && p.y < top;

// what a squeeze does, see games/picking-up.js
export function takeOffer(x, h) {
  skipDemo();
  if (owlHelps()) {
    placeMaterial(x.layer, x.id);
    return;
  }
  x.by = h;
  x.aim = h.dir.clone();
  sfx.grab();
}

function carryOffer(x, dt) {
  const h = x.by;
  if (h.active && h.pinch) {
    if (comeAlong(x, dt) || h.flat || !atNest(x.g.position, 0.115, 0.13)) return;
    placeMaterial(x.layer, x.id, false);
    return;
  }

  // Let go. On a screen, a press that didn't go anywhere chooses it too, however long it took
  const onNest = h.flat ? gapTo(h, NEST_MIDDLE) < 0.1 : h.active && !x.trip && atNest(x.g.position, 0.17, 0.2);
  const pressed = h.flat && x.aim.angleTo(h.dir) < 0.03;
  dropOffers();
  if (onNest) placeMaterial(x.layer, x.id, false);
  else if (pressed) placeMaterial(x.layer, x.id);
  else if (h.active || h.flat) cozy.misses++;
}

/* Every frame */

export function playCozyNest(frame) {
  const { dt, hs } = frame;
  if (menu.open) {
    dropOffers();
    showTarget(null, null);
    forgetNestPress();
    restNestOwl();
    return;
  }
  cozy.t += dt;
  cozy.helped = Math.max(0, cozy.helped - dt);
  pressSigns(dt, hs);
  if (cozy.phase === 'choose') reachForThings(dt, hs);
  showWhereHandsPoint(hs);
  const held = heldOffer();
  if (held) carryOffer(held, dt);
  if (game.stage !== 'nest') return;
  const now = heldOffer();
  showTarget(now && cozy.layer, now?.id, game.clock);
  moveNestOwl(dt);
  if (game.stage === 'nest') sayNest(frame);
}

// a faint beam toward the nest, so pointing is there to be found
function showWhereHandsPoint(hs) {
  if (cozy.phase === 'settle') return;
  for (const h of hs) {
    const near = isCarrying(h) || nearThing(h) || h.target || h.hot;
    if (!near && h.dir.angleTo(NEST_MIDDLE.clone().sub(h.origin)) < 0.5) showPointer(h, 0.4);
  }
}

function pressSigns(dt, hs) {
  const out = nestSignsOut();
  const pushed = [...nestSigns, doneButton].filter(b => buttonPushed(b, dt, out.includes(b) ? hs : []));
  for (const b of pushed) {
    if (!out.includes(b)) continue;
    const layer = NEST_LAYERS.find(l => changeSigns[l.id] === b);
    if (layer) changeLayer(layer.id);
    else if (b === doneButton) finishEditing();
    else if (b === backSign) backToEditor();
    else if (b === noneSign) placeMaterial(cozy.layer, NONE.id);
    else if (b === plainSign) emptyNest();
    else switchHelp();
    return;
  }
}

// what is there to see, whatever the stage. Behind an open menu everything waits
export function animateNest(dt) {
  const on = game.stage === 'nest' && !game.paused;
  const waits = on && menu.open;
  const trays = on && cozy.phase === 'choose' && !menu.open && !menu.u;
  animateOffers(dt, trays ? cozy.layer : null, on && cozy.phase !== 'settle');
  if (waits) return;
  animateNestExtras(dt);
  animateNestLayers(dt);
}
