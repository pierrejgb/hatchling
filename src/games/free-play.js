// Between games: the owl comes when it is called, enjoys being stroked, and can be dressed up.

import { CALL_SECONDS } from '../settings.js';
import { game } from '../state.js';
import { vec } from '../helpers.js';
import { onPage } from '../scene.js';
import { owl } from '../owl/state.js';
import { toy } from '../world/toy-mouse.js';
import { bellCall, SIGN_AT } from '../menu/state.js';
import { gapTo, hands, headPos, isController } from '../input/hands.js';
import { sfx } from '../sound.js';
import { menuSign } from '../menu/sign-tree.js';
import { aimsAtThing, isCarrying, nearThing, nearToy } from '../input/reach.js';
import { holdsOwl, mayCallOwl, noteCall, perchOn, stillOffered } from '../input/palm.js';
import { bellRung, inButtonZone, nearBell } from '../input/press.js';
import { enjoyPetting, inNest, noticePlayer } from '../owl/attention.js';
import { dressUp } from './dress-up.js';
import { bendRoute, playFetch, takeToy } from './fetch.js';
import { isStretching, wakeForBell } from './owl-moves.js';
import { reachForThings } from './picking-up.js';

// Returns what is going on, for the caption, or null.
export function freePlay(dt, hs) {
  const middle = owl.pos.clone().add(vec(0, 0.09 * owl.size, 0));
  const hadBuddy = game.buddy;
  const rings = bellRung(dt, hs);
  reachForThings(dt, hs);
  const away = playFetch(dt);
  const carried = dressUp(dt);
  if (away) game.buddy = null;
  answerBell(rings, hadBuddy, dt);
  for (const h of hands) {
    watchForPetting(h, gapTo(h, middle), dt);
    if (h.petting && !owl.petTo) noticePlayer();
  }
  const petter = hs.find(h => h.petting);
  const offering = !petter && hs.some(h => h !== game.buddy && nearToy(h) && !h.wait);
  owl.still = offering;
  if (bellCall.t && bellCall.age > 4)
    hs.forEach(h => {
      if (heldUpAnyhow(h, middle)) h.lax = true;
    });
  if (game.buddy) watchBuddy(game.buddy, dt);
  for (const h of hands) h.wait = Math.max(0, h.wait - dt);
  if (!game.buddy && !petter && !away) {
    game.buddy = hs.find(waitsForToy) ?? hs.find(h => callsOwl(h, middle)) ?? null;
    game.sat = 0;
    game.armed = false;
    if (game.buddy) noteCall(game.buddy);
  }
  if (game.buddy) {
    owl.target.copy(perchOn(game.buddy));
  } else if (!petter || hadBuddy) {
    owl.target.set(0, 0, 0);
  }
  if (toy.mode === 'down') owl.target.copy(toy.stand);
  if (toy.mode === 'down' || owl.pos.length() > 0.7) bendRoute();
  const landed = game.buddy && isAboard(game.buddy);
  owl.petTo = petter ? 1 : 0;
  game.idle = petter || game.buddy || carried || game.wow || toy.mode !== 'home' || bellCall.t ? 0 : game.idle + dt;
  enjoyPetting(petter, middle, dt);
  return whatHappens({ carried, away, petter, offering, landed });
}

function answerBell(rings, hadBuddy, dt) {
  // rung again: back to the nest
  if (rings && hadBuddy) {
    game.buddy = null;
    hadBuddy.wait = 3;
    bellCall.t = 0;
  } else if (rings) {
    bellCall.t = CALL_SECONDS;
    bellCall.age = 0;
    noticePlayer();
    const slept = wakeForBell();
    if (inNest() && !slept) owl.hop = 0.6;
    setTimeout(() => sfx.hoot(), slept ? 1200 : 350);
  } else if (!game.buddy && !isStretching()) {
    if (!onPage()) bellCall.t = Math.max(0, bellCall.t - dt);
    bellCall.age += dt;
  }
}

// Petting: a hand that reaches the owl. On a screen, a press that starts on the owl. gap: how far it is from the middle
// of the owl.
export function watchForPetting(h, gap, dt) {
  const under = holdsOwl(h, gap);
  if (!h.active || h === game.buddy || isCarrying(h) || (h.flat && !h.pinch)) {
    h.petting = false;
  } else if (h.flat) {
    h.petting = h.petting || (h.down && gap < 0.1);
  } else {
    let pets =
      !under &&
      gap < (h.petting ? 0.21 : 0.16) &&
      !owl.flying &&
      h.wait < 2 &&
      (h.petting || (!inButtonZone(menuSign, h.pos) && !h.cup));
    h.atToy = nearToy(h) ? h.atToy + dt : 0;
    h.atOwl = pets ? h.atOwl + dt : 0;

    // is this hand here for the toy, or to pet?
    if (toy.mode === 'beak') {
      pets = pets && (h.petting ? h.atToy < 0.35 || h.atToy > 3 : nearToy(h) ? h.atToy > 3 : h.atOwl > 0.5);
    }
    h.petting = pets;
  }
}

// Perching: once the bell has been rung, the owl goes to an open hand with the palm up and stays until it turns over
// or goes down, or to a controller that is held up and still, away from the nest (or it is probably reaching to pet),
// without pointing at anything.
const isOffered = h =>
  h.active &&
  !h.petting &&
  h.pos.distanceTo(headPos) > (h === game.buddy ? 0.14 : 0.22) &&
  gapTo(h, SIGN_AT) > 0.1 &&
  (h.flat ? h.pinch : h.seat.y > headPos.y - (h.cup ? 0.62 : 0.58)) &&
  stillOffered(h);

const isReading = h => h.hot && h.aims < 1.5; // pointing at the menu sign: the owl waits a moment

const callsOwl = (h, middle) =>
  bellCall.t > 0 &&
  isOffered(h) &&
  mayCallOwl(h) &&
  !isCarrying(h) &&
  !h.done &&
  !nearBell(h) &&
  (h.flat ||
    (!nearThing(h) &&
      h.seat.y > headPos.y - (h.cup ? 0.57 : 0.52) &&
      (h.cup || gapTo(h, middle) > 0.22) &&
      (h.src?.hand ? h.cup || h.lax : !isReading(h) && h.still > 0.3 && h.park < 3 && !aimsAtThing(h))));

// after a while any hand that is held up will do
const heldUpAnyhow = (h, middle) =>
  h.src?.hand &&
  h.palmed &&
  !h.cup &&
  !h.pinch &&
  !h.hot &&
  h.still > 0.5 &&
  !nearBell(h) &&
  !nearThing(h) &&
  gapTo(h, middle) > 0.22 &&
  h.seat.y > headPos.y - 0.5;

// waiting for the owl to bring the toy
const waitsForToy = h =>
  toy.mode === 'beak' &&
  toy.due &&
  isOffered(h) &&
  mayCallOwl(h) &&
  !isCarrying(h) &&
  (h.flat || (h.seat.y > headPos.y - (h.cup ? 0.57 : 0.52) && (h.src?.hand ? h.cup : !isReading(h) && h.still > 0.25)));

// it may sit a little off a hand held close to the player's face
const isAboard = b => owl.pos.distanceTo(b.seat) < (owl.flying ? 0.1 : 0.25);

// Going home: lower the hand, or squeeze anything. A seated lap can be as high as a held-out hand, so lowering is
// measured from where the owl landed.
export function watchBuddy(b, dt) {
  if (isAboard(b)) {
    if (!game.sat) game.satHeight = b.pos.y;
    game.sat += dt;
    bellCall.t = 0;
  }

  // a button held since before the landing doesn't count
  if (game.sat && !b.pinch) game.armed = true;

  // bare hands often pinch for a moment by accident, so those turn over instead
  const squeezed =
    game.armed &&
    game.sat > (toy.mode === 'beak' ? 0.15 : 0.8) &&
    b.hold > (isController(b) ? 0 : 0.4) &&
    (toy.mode === 'beak' || !b.src?.hand);
  const lowered = game.sat && b.pos.y < Math.min(game.satHeight - 0.15, headPos.y - 0.35);

  // the same squeeze takes the toy, ready for another toss
  if (!b.flat && squeezed && toy.mode === 'beak') {
    takeToy(b);
    b.wait = 3;
  } else if (!b.flat && (squeezed || lowered || b.park > 8)) {
    game.buddy = null;
    b.wait = 3;
  } else if (!stillOffered(b) && b.active && b.astray < 0.7 && (b.palmed || !b.src?.hand)) {
    // turned over: the owl goes home
    game.buddy = null;
    b.wait = 2.5;
  } else if (!stillOffered(b) || !isOffered(b) || (!game.sat && isReading(b))) {
    // e.g. hand tracking lost for a moment: it may come straight back
    game.buddy = null;
    if (!onPage()) bellCall.t = Math.max(bellCall.t, 4);
    bellCall.age = 0;
  }
}

// in the order of what matters most for the caption
function whatHappens({ carried, away, petter, offering, landed }) {
  if (carried) return 'carry';
  if (toy.by) return 'toy';
  if (away) return 'fetch';
  if (game.wow) return 'wow';
  if (petter) return 'pet';
  if (offering) return 'offer';
  if (toy.mode === 'beak') return landed ? 'gift' : toy.due ? 'back' : 'keep';
  if (landed) return 'perch';
  return game.buddy || bellCall.t ? 'call' : null;
}
