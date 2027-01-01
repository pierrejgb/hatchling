// The night hunt: a round window opens onto a meadow at night. Something rustles in the grass, the player points at it,
// and the owl catches it. The phases are in night-hunt-phases.js, the meadow itself is in world/meadow.js.

import { HUNTS, MENU_QUIET } from '../settings.js';
import { game, page } from '../state.js';
import { pick, shuffled, vec } from '../helpers.js';
import { renderer, root } from '../scene.js';
import { owl } from '../owl/state.js';
import { earnHat, hats } from '../world/hats.js';
import { setToyMode, toy } from '../world/toy-mouse.js';
import { menu } from '../menu/state.js';
import { gapTo, gaze, hands, headPos, yawOf } from '../input/hands.js';
import { inMeadow, intoRoom, nightWindow, SPOTS, WINDOW_RADIUS, windowView } from '../world/night-window.js';
import { grassMark } from '../world/meadow.js';
import { PREY } from '../world/prey.js';
import { doneButton } from '../menu/done-sign.js';
import { hangPanel, NEST_SIGN } from '../panel.js';
import { holdsOwl, stayOn, stillOffered } from '../input/palm.js';
import { buttonPushed } from '../input/press.js';
import { enjoyPetting } from '../owl/attention.js';
import { addStamp } from '../menu/menu.js';
import { markStand } from '../headset/place-nest.js';
import { HUNT_PHASES } from './night-hunt-phases.js';
import { warmUpCut } from './night-scene.js';

export const hunt = {
  // null (no hunt), open, listen (something rustles), fly, catch, back (to the player's hand), eat, dawn, close
  phase: null,
  t: 0, // seconds in this phase
  round: 0,
  order: [], // what there is to catch
  spots: [], // where it hides
  prey: null, // the one that is out there now
  home: vec(), // its hiding place, in window space
  eye: null, // what the owl looks at
  hand: null, // the hand it sits on
  ride: null, // the path it flies along through the window
  clue: 0, // seconds until the next rustle
  miss: 0, // seconds left of saying that a guess was wrong
  held: 0,
  size: 0, // how far the window is open
  dark: 0, // how dark the room is
  big: 0, // size, with a little spring
  aimed: false,
  done: 0, // how many hunts are over
};

export const setHuntPhase = phase => {
  hunt.phase = phase;
  hunt.t = 0;
};

// The Done sign is there from the moment the window is open until the sun comes up, and waits while the owl is out
export const huntCanEnd = () =>
  !!hunt.phase && !['dawn', 'close'].includes(hunt.phase) && hunt.size > 0.9 && !menu.open && !menu.u && !game.paused;
export const canLeaveHunt = () => ['listen', 'back', 'eat'].includes(hunt.phase);

export function startHunt() {
  game.activity = 'hunt';
  page.asked = '';
  if (toy.mode !== 'home') setToyMode('home');
  toy.by = null;
  toy.due = false;
  hats.forEach(x => {
    x.by = null;
  });
  game.buddy = null;
  game.wow = owl.petTo = 0;
  hands.forEach(h => {
    h.petting = false;
    h.wait = 0;
  });
  Object.assign(hunt, {
    round: 0,
    order: shuffled(PREY),
    spots: [...shuffled(SPOTS.slice(0, 3)).slice(0, HUNTS - 1), pick(SPOTS.slice(3))],
    eye: null,
    hand: null,
    ride: null,
    prey: null,
  });
  placeWindow();
  windowView.dawn.value = 0;
  warmUpCut();
  setHuntPhase('open');
}

// on the far side of the nest, at about eye level, with the sign over its top edge
function placeWindow() {
  if (renderer.xr.isPresenting) {
    const way = headPos.clone().negate().setY(0);
    if (way.length() < 0.25 || way.length() > 1.2) way.copy(gaze).setY(0);
    if (way.length() < 0.1) way.set(0, 0, -1);
    way.normalize();
    markStand(yawOf(way));
    nightWindow.position
      .copy(headPos)
      .addScaledVector(way, game.handheld ? 1.7 : 1.35)
      .setY(Math.max(headPos.y - 0.12, 0.65 - root.position.y));
    nightWindow.rotation.y = Math.atan2(-way.x, -way.z);
    nightWindow.scale.setScalar(1);
    nightWindow.updateMatrix();
    hangPanel(intoRoom(vec(0, WINDOW_RADIUS + 0.03, 0.08)), nightWindow.rotation.y, 1.6);
  } else {
    nightWindow.position.set(0, 0.115, -0.42);
    nightWindow.rotation.y = 0;
    nightWindow.scale.setScalar(0.52);
    nightWindow.updateMatrix();
    hangPanel(vec(0, 0.43, -0.12), 0, 0.75);
  }
}

// the hats, the toy and the buttons come back. The owl is in its nest, or still on the player's hand
export function endHunt() {
  const h = hunt.hand;
  hunt.phase = hunt.eye = hunt.hand = hunt.ride = null;
  hunt.done++;
  game.idle = 0;
  hands.forEach(x => {
    x.wait = 1.9;
  });
  hangPanel(NEST_SIGN, 0, 1);
  if (h && owl.pos.distanceTo(h.seat) < 0.25) stayOn(h);
  if (hunt.round) {
    earnHat('detective hat');
    addStamp('hunt');
  }
  game.activity = null;
  game.activityTime = 0;
  menu.later = game.nextActivity || menu.later < 0 ? 0 : MENU_QUIET;
}

export function nextPrey() {
  hunt.prey = hunt.order[hunt.round % PREY.length];
  hunt.home.copy(inMeadow(hunt.spots[hunt.round]));
  Object.assign(hunt, { clue: 0.6, miss: 0, eye: null, held: 0 });
  setHuntPhase('listen');
}

export function playNightHunt(frame) {
  const { dt, hs, touch } = frame;
  const middle = owl.pos.clone().add(vec(0, 0.09 * owl.size, 0));
  const calm = ['open', 'listen', 'eat', 'dawn', 'close'].includes(hunt.phase);
  hunt.t += dt;
  game.idle = 0;
  grassMark.visible = false;
  hands.forEach(h => {
    h.wait = Math.max(0, h.wait - dt);
  });
  if (buttonPushed(doneButton, dt, canLeaveHunt() ? hs : [])) {
    hunt.eye = hunt.hand = null;
    setHuntPhase('close');
  }

  // The hand it sits on. While something rustles, only the hand it already sits on counts, or it would fly to every
  // hand that points.
  if (
    hunt.hand &&
    !(
      hunt.hand.active &&
      stillOffered(hunt.hand) &&
      hunt.hand.seat.y > headPos.y - 0.66 &&
      hunt.hand.pos.distanceTo(headPos) > 0.14
    )
  ) {
    hunt.hand = null;
  }
  for (const h of hands) {
    const under = holdsOwl(h, gapTo(h, middle), hunt.hand);
    h.petting =
      !touch &&
      calm &&
      !menu.open &&
      h.active &&
      !under &&
      !owl.flying &&
      !h.hot &&
      gapTo(h, middle) < (h.petting ? 0.21 : 0.16);
  }
  const petter = hs.find(h => h.petting);
  owl.petTo = petter ? 1 : 0;
  enjoyPetting(petter, middle, dt);
  HUNT_PHASES[hunt.phase]?.({ ...frame, petter });
}
