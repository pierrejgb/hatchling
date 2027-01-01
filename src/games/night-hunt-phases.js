// What happens in each phase of the night hunt.

import * as THREE from 'three';
import { HUNTS } from '../settings.js';
import { game, page } from '../state.js';
import { clamp, vec } from '../helpers.js';
import { onPage } from '../scene.js';
import { firstName } from '../owl/links.js';
import { headAt, mouthAt, owl } from '../owl/state.js';
import { burst, GOLD, GREEN } from '../world/sparks.js';
import { hasBareHands, headPos, headWorld } from '../input/hands.js';
import { sfx } from '../sound.js';
import { intoRoom, nightWindow, PERCH_AT, toWindowSpace, WINDOW_RADIUS, windowView } from '../world/night-window.js';
import { grassMark } from '../world/meadow.js';
import { sayDone } from '../menu/done-sign.js';
import { showPointer } from '../input/pointers.js';
import { nearestHand } from '../input/palm.js';
import { caption } from '../caption.js';
import { sitOn, sitsOn } from '../owl/on-hand.js';
import { guide, pulseOf } from './guide.js';
import { endHunt, hunt, nextPrey, setHuntPhase } from './night-hunt.js';
import { rustlingSpot } from '../page/words.js';

// frame: see games/update.js. petter: the hand that strokes the owl
export const HUNT_PHASES = { open, listen, fly, catch: catchPrey, back: bringBack, eat, dawn, close };

// the owl sits on the player's hand, or on the branch at the window
function rest() {
  if (hunt.hand) {
    sitOn(hunt.hand);
  } else {
    owl.target.copy(intoRoom(PERCH_AT.clone()));
  }
}

// Where a hand points in the grass, in window space, or null. The pointers show from the moment the window opens.
function grassAt(h) {
  const o = h.origin.clone().applyMatrix4(toWindowSpace);
  const d = h.origin.clone().add(h.dir).applyMatrix4(toWindowSpace).sub(o);
  const k = d.y < -0.02 ? (-0.8 - o.y) / d.y : 0;
  if (k <= 0 || !h.points) return null;
  o.addScaledVector(d, k);
  return o.z < -0.3 && o.z > -9 ? o : null;
}

// can the player see this place in the meadow through the window?
function seenThrough(p) {
  const e = headPos.clone().applyMatrix4(toWindowSpace);
  const k = e.z / (e.z - p.z);
  return Math.hypot(e.x + (p.x - e.x) * k, e.y + (p.y - e.y) * k) < WINDOW_RADIUS * 0.96 * hunt.big;
}

function showPointers(hs) {
  for (const h of hs) {
    if (!h.petting && !h.hot) {
      const g = grassAt(h);
      showPointer(h, g ? 0.9 : 0.4, g && seenThrough(g) ? intoRoom(g.clone()) : null);
    }
  }
}

function open({ dt, hs }) {
  if (hunt.t > 0.8) showPointers(hs);
  caption('Night hunt', 'It is getting dark. A window opens to the meadow...', 5);
  rest();
  if (hunt.t > 1.3 && hunt.t - dt <= 1.3) sfx.far(intoRoom(vec(2, 0.4, -8)));
  if (hunt.t > 2.5 && hunt.t - dt <= 2.5) sfx.hoot();
  if (hunt.t > 3.6) nextPrey();
}

function listen({ dt, hs, touch, ctrl }) {
  rest();
  const p = hunt.prey;
  const at = p.g.position;
  hunt.miss = Math.max(0, hunt.miss - dt);
  hunt.clue -= dt;
  if (hunt.clue <= 0) {
    hunt.clue = 2.6;
    windowView.rustle.value.set(hunt.home.x, hunt.home.z, 1);
    sfx.rustle(at, 0.15);
    p.call(at);
  }

  // owls hear it first: watch where it looks
  if (hunt.t > 1.4) hunt.eye = at;
  sayListen(touch, ctrl);
  let best = null; // the hand that points closest to it, and how far off that is
  showPointers(hs);
  for (const h of hs) {
    if (h.petting || h.hot || h.done) continue;
    const off = h.dir.angleTo(at.clone().sub(h.origin));
    const on = off < (h.flat ? 0.1 : 0.15);
    const ground = grassAt(h);
    const inside = !!ground;
    if ((on || inside) && (!best || off < best.off)) best = { h, off, on, spot: on ? at.clone() : intoRoom(ground) };
    if (h.down) {
      if (on) {
        sendOwl();
        return;
      }
      if (inside) {
        hunt.miss = 2.6;
        hunt.clue = Math.min(hunt.clue, 0.5);
        sfx.rustle(intoRoom(ground.clone()), 0.1);
      }
    }
  }
  if (best) markGrass(best, dt);

  // nobody gets stuck here: it goes by itself
  if (hunt.t > 40 && !onPage()) sendOwl();
}

function sayListen(touch, ctrl) {
  if (sayDone()) return;
  const squeeze = game.pointing ? 'pinch' : touch ? 'tap' : ctrl ? 'squeeze the trigger' : 'pinch';
  const step = { id: 'rustle', spot: rustlingSpot(), near: page.asked === 'hunt' + hunt.round };
  if (hunt.miss) {
    caption('Not there', 'Listen for the rustle, and watch the grass.', 5, 5, step);
  } else {
    caption(
      hunt.round ? 'Listen again' : 'Listen',
      (hunt.round ? 'Where is it now? ' : 'Something is rustling in the grass. ') +
        (game.pointing ? 'Look at it and pinch' : touch ? 'Tap it' : 'Point at it and ' + squeeze) +
        ' to send ' +
        firstName() +
        '.',
      5,
      5,
      step,
    );
  }
}

// a ring in the grass, where the player points
function markGrass(best, dt) {
  grassMark.visible = true;
  if (hunt.aimed !== null && grassMark.position.distanceTo(best.spot) > 3) grassMark.position.copy(best.spot);
  grassMark.position.lerp(best.spot, 1 - Math.exp(-14 * dt));
  grassMark.scale.setScalar((best.on ? pulseOf(1.25) : 1) * nightWindow.scale.x);
  grassMark.lookAt(headWorld);
  grassMark.material.color.set(best.on ? 0xffd95a : 0xbfd2ff);
}

function fly() {
  caption('Go, ' + firstName() + '!', 'Shhh... watch it glide.', 5);
  if (!hunt.ride) {
    const at = hunt.prey.g.position;
    burst(at, 10, GREEN, 0.25);
    burst(at, 14, GOLD, 0.3);
    sfx.rustle(at, 0.15);
    sfx.chime(hunt.round + 1);
    windowView.rustle.value.z = 1;
    hunt.eye = null;
    setHuntPhase('catch');
  }
}

function catchPrey() {
  owl.target.copy(owl.pos);
  caption('Got it!', firstName() + ' caught ' + hunt.prey.thing + '!', 5);
  if (hunt.t > 0.8) {
    const h = hunt.home;
    flyAlong([
      owl.pos.clone(),
      intoRoom(vec(h.x * 0.8, h.y + 0.75, h.z * 0.72)),
      throughWindow(-0.4, h.x),
      throughWindow(0.3),
    ]);
    setHuntPhase('back');
  }
}

function bringBack({ dt, hs, touch }) {
  const h = touch
    ? null
    : nearestHand(
        hs.filter(x => !x.hot),
        true,
        6,
        hunt.t,
      );
  hunt.hand = h;
  rest();
  if (!sayDone()) {
    caption(
      'Got it!',
      firstName() +
        ' is bringing back ' +
        hunt.prey.thing +
        '. ' +
        (touch ? '' : hasBareHands() ? 'Hold out your hand, palm up!' : 'Hold out your hand!'),
      5,
    );
  }
  if (!h && !touch) {
    guide(
      headPos
        .clone()
        .addScaledVector(vec(0, 0, -1).applyAxisAngle(vec(0, 1, 0), nightWindow.rotation.y), 0.42)
        .add(vec(0, -0.25, 0)),
      1.1,
    );
  }
  const landed = !hunt.ride && (h ? sitsOn(h) : owl.pos.distanceTo(owl.target) < (owl.flying ? 0.06 : 0.2));
  hunt.held = landed && (h || touch || hunt.t > 11) ? hunt.held + dt : 0;
  if (hunt.held > 0.5) setHuntPhase('eat');
}

function eat({ dt }) {
  rest();
  if (!sayDone()) caption(hunt.prey.title, hunt.prey.fact, 5);
  if (hunt.t > 0.7 && hunt.t - dt <= 0.7) {
    sfx.munch();
    owl.chew = 1;
    owl.hop = 0.5;
  }
  if (hunt.t > 1.5 && hunt.t - dt <= 1.5) {
    burst(mouthAt(), 10, GOLD, 0.15);
    sfx.coo();
  }
  if (hunt.t > 4.2) {
    hunt.round++;
    if (hunt.round < HUNTS) {
      nextPrey();
    } else {
      setHuntPhase('dawn');
      sfx.win();
      burst(headAt(), 25, GOLD);
    }
  }
}

function dawn({ dt, petter }) {
  caption('Good hunting!', 'The sun is coming up. ' + firstName() + ' is full and happy.', 5);

  // on a hand it stays there
  if (hunt.hand || petter || hunt.t < 2) {
    rest();
  } else {
    owl.target.set(0, 0, 0);
  }
  if (hunt.t > 2.4 && hunt.t - dt <= 2.4) sfx.hoot();
  if (hunt.t > 5.5) setHuntPhase('close');
}

function close() {
  if (hunt.hand) {
    rest();
  } else {
    owl.target.set(0, 0, 0);
  }

  // never left behind in the meadow
  if (owl.pos.clone().applyMatrix4(toWindowSpace).z < 0) {
    hunt.ride = null;
    owl.pos.set(0, 0, 0);
    owl.vel.set(0, 0, 0);
    owl.size = 0;
  }
  if (hunt.t > 0.9) endHunt();
}

export function sendOwl() {
  const at = hunt.prey.g.position.clone();
  const h = hunt.home;
  hunt.miss = 0;
  hunt.hand = null;
  hunt.eye = at;
  owl.hop = 0.6;
  sfx.whoosh(owl.pos);
  flyAlong([
    owl.pos.clone(),
    throughWindow(0.28),
    throughWindow(-0.4, h.x),
    intoRoom(vec(h.x * 0.85, h.y + 0.8, h.z * 0.75)),
    at.clone().add(vec(0, -0.02, 0)),
  ]);
  setHuntPhase('fly');
}

function flyAlong(points) {
  const c = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  hunt.ride = { c, t: 0, time: Math.max(0.9, c.getLength() / (1.55 * Math.max(0.6, nightWindow.scale.x))) };
}

// through the middle of the window
const throughWindow = (z, x = 0) => intoRoom(vec(clamp(x * 0.12, -0.15, 0.15), -0.12, z));
