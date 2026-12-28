// The first time through: from the egg to an owl that lands on the player's hand. One function for each stage;
// games/update.js calls them.

import * as THREE from 'three';
import { FEED_RADIUS, GRAB_AIM, GRAB_FRESH, GRAB_HELD, HOPPERS, PERCH_SECONDS, WARM_SECONDS } from '../settings.js';
import { game } from '../state.js';
import { vec } from '../helpers.js';
import { gentle, root } from '../scene.js';
import { crackDots, crackPts, egg, eggBottom, eggTop, shellMat } from '../world/egg.js';
import { firstName, owlsMet, thisOwl } from '../owl/links.js';
import { headAt, mouthAt, owl } from '../owl/state.js';
import { hoppers } from '../world/grasshoppers.js';
import { burst, GOLD, GREEN } from '../world/sparks.js';
import { BELL_AT, bellCall, menu } from '../menu/state.js';
import { gapTo, hands, hasBareHands, MOUSE } from '../input/hands.js';
import { sfx } from '../sound.js';
import { skipSign } from '../menu/sign-tree.js';
import { bell, chimeBell } from '../menu/bell.js';
import { showPointer } from '../input/pointers.js';
import { nearestHand, PATIENCE, perchOn } from '../input/palm.js';
import { bellRung, nearBell } from '../input/press.js';
import { caption } from '../caption.js';
import { noticePlayer } from '../owl/attention.js';
import { moving, placeNest, settleNest } from '../headset/place-nest.js';
import { setStage } from './play.js';
import { guide } from './guide.js';
import { warmUpGraphics } from './night-scene.js';

// the egg waits for somebody to begin
export function ready({ dt, hs, clicked, touch, ctrl }) {
  settleNest(dt);

  // nothing to play with: hands out of view, controllers asleep, or hand tracking not allowed
  const unseen = !touch && !hs.length && game.stageTime > 5;
  caption(
    'Hatchling',
    unseen
      ? 'Hold up your hands or pick up a controller. Not working? Restart and allow hand tracking.'
      : game.pointing
        ? 'Get comfortable, then touch your thumb and finger together to begin.'
        : touch
          ? 'Tap or click anywhere to begin.'
          : ctrl
            ? 'Get comfortable, then squeeze the trigger to begin.'
            : 'Get comfortable, then touch your thumb and finger together to begin.',
    -1,
    5,
    { id: 'start' },
  );
  if (game.stageTime > 1 && clicked.some(h => !h.hot && !h.done)) {
    if (moving || placeNest(0, root.rotation.y) > 0.13) placeNest(1);
    sfx.grab();
    setStage('warm');
  }
}

// a hand close to the egg warms it, until it cracks
export function warm({ dt, hs }) {
  const c = vec(0, 0.05, 0);
  const near = hs.some(h => gapTo(h, c) < (h.flat ? 0.08 : 0.17));
  caption(
    'Reach',
    near
      ? game.handheld || game.pointing
        ? 'It feels you! Keep holding.'
        : 'It feels you! Keep your hand there.'
      : game.pointing
        ? 'Something is inside. Aim at the egg, then pinch and hold to warm it.'
        : game.handheld
          ? 'Something is inside. Press and hold on the egg to warm it.'
          : hands[MOUSE].active && hs.length === 1
            ? 'Something is inside. Hold over the egg to warm it.'
            : 'Something is inside. Hold your hand close to the egg to warm it.',
    0,
    5,
    { id: near ? 'warming' : 'egg' },
  );
  if (near) {
    const was = Math.floor(game.warmth * 5);
    game.warmth = Math.min(1, game.warmth + dt / WARM_SECONDS);
    if (Math.floor(game.warmth * 5) > was) sfx.crack();
  } else {
    guide(c, 1.9);
  }
  shellMat.emissiveIntensity = game.warmth * 0.45 + (near ? 0.08 + Math.sin(game.clock * 6) * 0.05 : 0);
  crackDots.count = Math.floor(game.warmth * crackPts.length);
  egg.rotation.z =
    Math.sin(game.clock * (gentle() ? 3 : 24)) * 0.07 * game.warmth * (Math.sin(game.clock * 2.3) > 0 ? 1 : 0.1);

  // a sign that is going down still counts
  if (game.warmth >= 1 && !skipSign.going) hatchEgg();
}

export function hatchEgg() {
  setStage('hatch');
  skipSign.going = 0;
  egg.rotation.z = 0;
  crackDots.visible = false;
  owl.sizeTo = 0.8;
  owl.target.set(0, 0, 0);
  burst(vec(0, 0.09, 0), 45, GOLD);
  sfx.win();
  setTimeout(() => sfx.hoot(), 900);
}

// from here on there is a menu. later: seconds until it opens by itself
export function becomeGrown(later) {
  setTimeout(() => sfx.hoot(), 1200);
  game.grown = true;
  game.activityTime = 0;
  menu.later = later;
  if (!game.trial) owlsMet.set(thisOwl.code, game.owlName);
}

export function hatch() {
  if (game.skipping) {
    caption(game.returning ? 'Hello again!' : 'Hello!', firstName() + ' is growing up fast.');
  } else if (game.returning) {
    caption('Hello again!', firstName() + ' is so happy that you came back.', 0);
  } else {
    caption('Hello, little one!', 'You are the first thing this owl has ever seen.', 0);
  }
  openShell(game.stageTime);
  if (game.skipping && game.stageTime > 2.2 && owl.sizeTo < 1.4) {
    owl.sizeTo = 1.4;
    owl.growTo = owl.hop = 1;
    burst(headAt(), 30, GOLD);
    sfx.win();
    warmUpGraphics();
  }
  if (game.stageTime > 3.8 && game.skipping) {
    setStage('finale');
    game.stageTime = 6;
    becomeGrown(8);
  } else if (game.stageTime > 3.8) {
    setStage('feed');
  }
}

// the top flies off, and the bottom shrinks away. t: seconds since it began
function openShell(t) {
  eggTop.position.set(-t * 0.16, 0.05 + t * 0.35 - t * t * 0.5, -t * 0.12);
  eggTop.rotation.z = t * 3;
  if (t > 1.1) eggTop.visible = false;
  if (t > 1) eggBottom.scale.setScalar(Math.max(0.001, 1 - (t - 1) * 1.6));
  if (t > 1.7) egg.visible = false;
}

// three grasshoppers make the owl grow
export function feed({ dt, hs, touch, ctrl }) {
  const holding = hoppers.some(b => b.by);
  caption(
    touch ? 'Drag' : ctrl ? 'Grab' : 'Pinch',
    holding
      ? 'Bring the grasshopper to the owl.'
      : touch
        ? 'Feeding time! Drag a grasshopper to the owl.'
        : ctrl
          ? 'Feeding time! Reach for a grasshopper, then squeeze and hold.'
          : 'Feeding time! Pinch a grasshopper and hold on.',
    1,
    5,
    holding ? { id: 'bring' } : { id: 'feed', left: hoppers.filter(b => !b.eaten).length },
  );
  const mouth = mouthAt();
  hs.forEach(grabGrasshopper);
  for (const b of hoppers) {
    if (b.by) carryGrasshopper(b, mouth, dt);
  }
  if (!holding) {
    const b = hoppers.find(b => !b.eaten);
    if (b) guide(b.g.position, 1);
  } else {
    guide(mouth, 0.8);
  }
  if (game.fed >= HOPPERS) {
    setStage('grow');
    setTimeout(() => sfx.hoot(), 500);
  }
}

// forgiving: a fresh squeeze grabs nearby or whatever is pointed at; an early squeeze grabs on touch
function grabGrasshopper(h) {
  if (!h.pinch || hoppers.some(b => b.by === h)) return;
  const aim = (h, p) => new THREE.Ray(h.origin, h.dir).distanceToPoint(p);
  const free = hoppers.filter(b => !b.eaten && !b.by);
  const nearest = by => free.toSorted((a, b) => by(h, a.g.position) - by(h, b.g.position))[0];
  let b = nearest(gapTo);
  if (b && gapTo(h, b.g.position) >= (h.flat ? 0.05 : h.down ? GRAB_FRESH : GRAB_HELD)) b = null;
  if (!b && h.down && !h.flat) {
    b = nearest(aim);
    if (b && aim(h, b.g.position) >= GRAB_AIM) b = null;
  }
  if (b) {
    b.by = h;
    sfx.grab();
  }
}

function carryGrasshopper(b, mouth, dt) {
  if (!b.by.active || !b.by.pinch) {
    b.by = null;
  } else {
    b.g.position.lerp(b.by.pos, 1 - Math.exp(-25 * dt));
  }
  if (b.g.position.distanceTo(mouth) < FEED_RADIUS || (b.by?.flat && gapTo(b.by, mouth) < 0.045)) {
    b.eaten = true;
    b.by = null;
    game.fed++;
    owl.chew = 0.7;
    owl.hop = 1;
    owl.sizeTo = 0.8 + (0.35 * game.fed) / HOPPERS;
    owl.growTo = (0.5 * game.fed) / HOPPERS;
    burst(mouth, 12, GREEN, 0.2);
    sfx.munch();
  }
}

export function grow() {
  caption('Look at those wings!', 'Your owl is ready to try flying.', 2);
  owl.hop = Math.max(owl.hop, 0.4);
  if (game.stageTime > 2.8) setStage('perch');
}

// The first landing. It teaches the bell, because that is how the owl is called from then on.
export function landForTheFirstTime(frame) {
  const { dt, hs, touch } = frame;
  if (game.stageTime <= dt) bellCall.rang = false;
  const rings = bellRung(dt, hs);
  if (!bellCall.rang) {
    ringForTheFirstTime(frame, rings);
    return;
  }
  bellCall.age += dt;
  const h = nearestHand(
    hs.filter(h => !nearBell(h)),
    true,
    PATIENCE,
    bellCall.age,
  );
  const landed = h && owl.pos.distanceTo(h.seat) < 0.1;
  caption(
    'Hold still',
    landed
      ? 'It trusts you! Keep steady.'
      : touch
        ? 'Press and hold in open space. The owl will come to you.'
        : hasBareHands()
          ? 'Hold out one hand with the palm up. The owl will come to you.'
          : 'Hold out one hand in front of you. The owl will come to you.',
    2,
    5,
    landed ? null : { id: 'hand' },
  );
  if (h) {
    owl.target.copy(perchOn(h));
  } else {
    owl.target.set(0, 0, 0);
    guide(vec(0.16, 0.08, 0.16), 1.1);
  }
  if (landed) {
    if (game.perched === 0) sfx.hoot();
    game.perched += dt;
  }
  if (game.perched > PERCH_SECONDS) {
    owl.sizeTo = 1.4;
    owl.growTo = 1;
    burst(headAt(), 30, GOLD);
    sfx.win();
    owl.target.set(0, 0, 0);
    setStage('stars');
  }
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
  if (bell.out > 0.5) guide(BELL_AT, 1);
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
