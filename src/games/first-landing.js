// The first landing. The player rings the bell, the owl comes to their hand, and they learn its name. They stay
// together until the player lowers the hand; then it flies home and grows up.

import { MEET_SECONDS, NAME_SECONDS } from '../settings.js';
import { game } from '../state.js';
import { smooth, vec } from '../helpers.js';
import { onPage } from '../scene.js';
import { firstName } from '../owl/links.js';
import { headAt, owl } from '../owl/state.js';
import { burst, GOLD } from '../world/sparks.js';
import { BELL_AT, bellCall } from '../menu/state.js';
import { gapTo, hands, hasBareHands, headPos } from '../input/hands.js';
import { sfx } from '../sound.js';
import { bell, chimeBell } from '../menu/bell.js';
import { pilot, pilotOff } from '../input/pilot.js';
import { showPointer } from '../input/pointers.js';
import { nearestHand, PATIENCE, perchOn } from '../input/palm.js';
import { bellRung, nearBell } from '../input/press.js';
import { caption } from '../caption.js';
import { enjoyPetting, inNest, noticePlayer } from '../owl/attention.js';
import { holdHand } from '../page/jobs.js';
import { setStage } from './play.js';
import { guide, guideToTwig } from './guide.js';
import { watchBuddy, watchForPetting } from './free-play.js';

export const landing = {
  phase: 'call', // call (it looks for a hand), meet (it is there, and has a name), or home (it flies back and grows)
  t: 0, // seconds in this phase
  on: 0, // seconds on a hand, before the name
  calm: 0, // seconds that nothing has happened since the name
  lost: 0, // seconds that the headset hasn't seen the hand it sits on
  atNest: false, // it couldn't find a hand, so they meet at the nest
  stroke: 0, // seconds left of being petted with a button on the page
  regrip: false, // a click on the owl, on the page: that pets it, and doesn't send it home
  grown: false,
};

const LONELY_SECONDS = 30; // until it stops looking for a hand
const LONGEST = 30; // seconds together, also while it is being petted
export const HAND_AT = vec(0.12, 0.1, 0.08); // on the page

const PHASES = { call: callOwl, meet, home: flyHome };

const setLandingPhase = phase => {
  landing.phase = phase;
  landing.t = 0;
};

export function landForTheFirstTime(frame) {
  const { dt, hs } = frame;
  if (game.stageTime <= dt) {
    bellCall.rang = false;
    game.buddy = null;
    setLandingPhase('call');
    Object.assign(landing, { on: 0, calm: 0, lost: 0, atNest: false, stroke: 0, regrip: false, grown: false });
  }
  if (landing.phase === 'call') {
    const rings = bellRung(dt, hs);
    if (!bellCall.rang) {
      ringForTheFirstTime(frame, rings);
      return;
    }
  }
  landing.t += dt;
  PHASES[landing.phase](frame);
}

function ringForTheFirstTime({ hs, touch }, rings) {
  caption(
    'Ring the bell',
    game.pointing
      ? 'Look at the bell and pinch to call your owl.'
      : touch
        ? 'Tap the bell to call your owl.'
        : 'Touch the bell to call your owl.',
    2,
    5,
    { id: 'bell' },
  );
  owl.target.set(0, 0, 0);
  if (bell.out > 0.5) guideToTwig(BELL_AT, 0.9);
  for (const h of hs) {
    if (h.dir.angleTo(BELL_AT.clone().sub(h.origin)) < 0.3) showPointer(h, 0.4);
  }
  if (!rings && game.stageTime > 25) chimeBell();

  // in the end it rings by itself, so nobody gets stuck
  if (rings || game.stageTime > 25) {
    bellCall.rang = true;
    bellCall.age = 0;
    noticePlayer();
    owl.hop = 0.7;
    setTimeout(() => sfx.hoot(), 350);
  }
}

// It keeps some distance from the player's face, so it can sit a little off a hand held very close
const hasLanded = h => {
  const gap = owl.pos.distanceTo(h.seat);
  return gap < 0.1 || (!owl.flying && gap < 0.25 && owl.pos.length() > 0.12 && owl.vel.length() < 0.05);
};

function callOwl({ dt, hs, touch }) {
  bellCall.age += dt;
  const h = nearestHand(
    hs.filter(h => !nearBell(h)),
    true,
    PATIENCE,
    bellCall.age,
  );
  const landed = h && hasLanded(h);
  if (landed) {
    caption('It trusts you!', 'Keep your hand steady.', 2);
  } else {
    caption(
      'Hold still',
      touch
        ? 'Press and hold in open space. The owl will come to you.'
        : hasBareHands()
          ? 'Hold out one hand with the palm up. The owl will come to you.'
          : 'Hold out one hand in front of you. The owl will come to you.',
      2,
      5,
      { id: 'hand' },
    );
  }
  if (h) {
    owl.target.copy(perchOn(h));
  } else {
    owl.target.set(0, 0, 0);
    guide(vec(0.16, 0.08, 0.16), 1.1);
  }
  if (landed) {
    if (!landing.on) sfx.hoot();
    landing.on += dt;
    lookAtPlayer();
    if (landing.on > NAME_SECONDS) sayName(h);
  } else if (!onPage() && bellCall.age > LONELY_SECONDS && inNest()) {
    // no hand that it can find: then they meet where it is
    landing.atNest = true;
    noticePlayer();
    sayName(null);
  }
}

const lookAtPlayer = () => {
  owl.cue.face = owl.cue.look = headPos;
};

function sayName(h) {
  Object.assign(game, { named: true, buddy: h, sat: 0, armed: false });
  setLandingPhase('meet');
  sfx.fond();
  burst(headAt().add(vec(0, 0.07 * owl.size, 0)), 14, GOLD, 0.16);
}

// Together. The player can pet it, and lowers the hand when they are ready
function meet(frame) {
  const { dt, hs, clicked } = frame;
  const { t } = landing;
  const middle = owl.pos.clone().add(vec(0, 0.09 * owl.size, 0));
  lookAtPlayer();
  owl.cue.doze = t > 0.15 && t < 1.35;
  owl.cue.tilt = 0.2 * smooth(t, 1.4, 1.8) * (1 - smooth(t, 3.2, 3.6));
  const petter = petIt(hs, middle, dt);
  landing.calm = petter ? Math.min(landing.calm, MEET_SECONDS - 4) : landing.calm + dt;
  sayMeeting(frame, petter);
  if (landing.atNest) owl.target.set(0, 0, 0);
  else stayOnHand(middle, dt, petter);
  const late = !onPage() && (landing.calm > MEET_SECONDS || t > LONGEST);
  const left = landing.atNest ? t > 2.5 && !petter && clicked.length : !game.buddy;
  if (late || left) sendHome();
}

function petIt(hs, middle, dt) {
  hands.forEach(h => {
    h.wait = Math.max(0, h.wait - dt);
    watchForPetting(h, gapTo(h, middle), dt);
  });
  landing.stroke = Math.max(0, landing.stroke - dt);
  const petter = hs.find(h => h.petting) ?? (landing.stroke ? { pos: middle.clone().add(vec(-0.05, 0.05, 0)) } : null);
  owl.petTo = petter ? 1 : 0;
  enjoyPetting(petter, middle, dt);
  return petter;
}

const handIsComing = () => pilot.now?.id === 'hand' || pilot.queue.some(j => j.id === 'hand');

// A hand that strokes the owl easily hides the one that it sits on. So it waits for that one to come back
const isHidden = h => !h.flat && (!h.active || (h.src?.hand && !h.palmed && h.unseen > 0));

// the same rules as later in the game: lower the hand, turn it over, or squeeze a controller
function stayOnHand(middle, dt, petter) {
  const h = game.buddy;
  landing.lost = isHidden(h) ? landing.lost + dt : 0;
  if (landing.lost) {
    if (landing.lost > (petter ? 6 : 1.5)) game.buddy = null;
    return;
  }
  if (h.flat && h.down && !pilot.now && gapTo(h, middle) < 0.1) {
    landing.regrip = true;
    landing.stroke = 2.2;
  }
  watchBuddy(h, dt);
  if (!game.buddy && landing.regrip && !handIsComing()) holdHand(HAND_AT, handIsDone);
  if (!game.buddy && h.flat && handIsComing()) game.buddy = h;
  if (pilot.now?.pressed) landing.regrip = false;
  if (game.buddy && !landing.regrip && (!h.flat || h.pinch)) owl.target.copy(perchOn(h));
}

export const handIsDone = () => game.stage !== 'perch' || landing.phase === 'home';

/* The two buttons on the page */

export function petOnHand() {
  landing.stroke = 2.2;
  if (!pilot.now && !hands.some(h => h.flat && h.pinch)) holdHand(HAND_AT, handIsDone);
}

export function letFly() {
  landing.regrip = false;
  pilotOff();
  if (landing.phase === 'meet') sendHome();
}

function sayMeeting({ hs, touch }, petter) {
  const first = firstName();
  if (petter && landing.t > 2.5) {
    caption(first + ' likes that!', 'Gently does it.', 2);
    return;
  }
  const two = hs.length > 1;
  const text =
    landing.t < 2.5 && !onPage()
      ? 'It already likes you.'
      : landing.atNest
        ? 'Reach out and pet it, if you like.'
        : touch
          ? 'Let go to let it fly.'
          : (two ? 'Pet ' + first + ' with your other hand. ' : '') +
            (two ? 'Lower this one' : 'Lower your hand') +
            ' to let it fly.';
  caption(nameTitle(), text, 2, 5, { id: 'named' });
}

const nameTitle = () => (game.returning ? firstName() + ' remembers you!' : 'This is ' + firstName() + '!');

function sendHome() {
  landing.met = landing.t;
  setLandingPhase('home');
  owl.petTo = bellCall.t = 0;
  game.buddy = null;
  hands.forEach(h => {
    h.petting = false;
    h.wait = 0;
  });
}

// back in the nest it grows up
function flyHome() {
  owl.target.set(0, 0, 0);

  // whoever lowers the hand at once still gets to read the name
  if (landing.met + landing.t > 2.4) caption(firstName() + ' is growing up!', 'Now it can fly all around you.', 2);
  if (!landing.grown && (inNest() || landing.t > 2.5)) {
    landing.grown = true;
    landing.t = Math.max(landing.t, 0.5);
    landing.home = landing.t;
    owl.sizeTo = 1.4;
    owl.growTo = owl.hop = 1;
    burst(headAt(), 30, GOLD);
    sfx.win();
  }
  if (landing.grown && landing.t - landing.home > 2.2) setStage('stars');
}
