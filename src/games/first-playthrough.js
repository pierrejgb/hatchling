// The first time through: from the egg to an owl that is ready to fly. One function for each stage; games/update.js
// calls them. The first landing comes next, in games/first-landing.js.

import { FEED_RADIUS, HOPPERS, MENU_QUIET, WARM_SECONDS } from '../settings.js';
import { game } from '../state.js';
import { vec } from '../helpers.js';
import { gentle, root } from '../scene.js';
import { egg, eggBottom, eggTop, shellMat } from '../world/egg.js';
import { cracks, growCracks } from '../world/egg-cracks.js';
import { firstName, owlsMet, thisOwl } from '../owl/links.js';
import { headAt, mouthAt, owl } from '../owl/state.js';
import { hoppers } from '../world/grasshoppers.js';
import { burst, GOLD, GREEN } from '../world/sparks.js';
import { menu } from '../menu/state.js';
import { gapTo, hands, MOUSE } from '../input/hands.js';
import { sfx } from '../sound.js';
import { skipSign } from '../menu/sign-tree.js';
import { caption } from '../caption.js';
import { moving, placeNest, settleNest } from '../headset/place-nest.js';
import { setStage } from './play.js';
import { guide } from './guide.js';
import { howToTake } from './captions.js';
import { comeAlong, reachForThings } from './picking-up.js';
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
          ? 'Tap anywhere to begin.'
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
  growCracks(game.warmth);
  egg.rotation.z =
    Math.sin(game.clock * (gentle() ? 3 : 24)) * 0.07 * game.warmth * (Math.sin(game.clock * 2.3) > 0 ? 1 : 0.1);

  // a sign that is going down still counts
  if (game.warmth >= 1 && !skipSign.going) hatchEgg();
}

export function hatchEgg() {
  setStage('hatch');
  skipSign.going = 0;
  egg.rotation.z = 0;
  cracks.mesh.visible = false;
  owl.sizeTo = 0.8;
  owl.target.set(0, 0, 0);
  burst(vec(0, 0.09, 0), 45, GOLD);
  sfx.win();
  setTimeout(() => sfx.hoot(), 900);
}

// from here on there is a menu. later: seconds of quiet until it opens by itself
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
    becomeGrown(MENU_QUIET);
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
    touch ? 'Drag' : 'Feeding time!',
    holding
      ? (touch ? 'Bring' : ctrl ? 'Keep squeezing, and bring' : 'Keep pinching, and bring') +
          ' the grasshopper to the owl.'
      : touch
        ? 'Feeding time! Drag a grasshopper to the owl.'
        : howToTake('a grasshopper', ctrl),
    1,
    5,
    holding ? { id: 'bring' } : { id: 'feed', left: hoppers.filter(b => !b.eaten).length },
  );
  const mouth = mouthAt();
  reachForThings(dt, hs);
  for (const b of hoppers) {
    if (b.by) carryGrasshopper(b, mouth, dt);
  }
  if (!holding) {
    const b = hoppers.find(b => !b.eaten);
    if (b && !hs.some(h => h.target)) guide(b.g.position, 1);
  } else {
    guide(mouth, 0.8);
  }
  if (game.fed >= HOPPERS) {
    setStage('grow');
    setTimeout(() => sfx.hoot(), 500);
  }
}

function carryGrasshopper(b, mouth, dt) {
  if (!b.by.active || !b.by.pinch) {
    b.by = null;
    if (b.trip) return;
  } else if (comeAlong(b, dt)) {
    return;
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
