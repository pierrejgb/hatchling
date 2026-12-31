// What happens in every frame of the game: first what is the same everywhere, then the stage that the player is in.

import { game } from '../state.js';
import { vec } from '../helpers.js';
import { renderer } from '../scene.js';
import { shellMat } from '../world/egg.js';
import { owl } from '../owl/state.js';
import { fidget, hoppers } from '../world/grasshoppers.js';
import { ring } from '../world/sparks.js';
import { menu, SIGN_AT } from '../menu/state.js';
import { activeHands, gapTo, hands, headPos, isController } from '../input/hands.js';
import { menuSign, skipSign } from '../menu/sign-tree.js';
import { panel } from '../panel.js';
import { nearThing } from '../input/reach.js';
import { showPointer } from '../input/pointers.js';
import { buttonPushed } from '../input/press.js';
import { caption } from '../caption.js';
import { noticePlayer } from '../owl/attention.js';
import { howToPress } from '../menu/menu-words.js';
import { browseMenu, canSkip, closeMenu, openMenu } from '../menu/menu.js';
import { moving, placeNest, settleNest } from '../headset/place-nest.js';
import { reset } from './play.js';
import { feed, grow, hatch, hatchEgg, ready, warm } from './first-playthrough.js';
import { landForTheFirstTime } from './first-landing.js';
import { playStars } from './stars.js';
import { finale } from './finale.js';
import { playHideAndSeek } from './hide-and-seek.js';
import { playCopycat } from './copycat.js';
import { hunt } from './night-hunt.js';
import { playCozyNest } from './cozy-nest.js';

// What happens in each stage. A stage gets the frame: dt (seconds since the last one), hs (the hands that are there
// now, see input/hands.js), clicked (those that started to pinch or squeeze in this frame), touch (played with a mouse,
// a finger or a gaze), ctrl (there is a controller), and how (how to open the menu, and how to pick something from it)
const STAGES = {
  ready,
  warm,
  hatch,
  feed,
  grow,
  perch: landForTheFirstTime,
  stars: playStars,
  hide: playHideAndSeek,
  copy: playCopycat,
  nest: playCozyNest,
  finale,
};

export function updateGame(dt) {
  game.stageTime += dt;
  game.clock += dt;
  ring.visible = false;
  panel.visible = !(game.stage === 'finale' && game.stageTime > 1.8 && game.stageTime < 6);
  hands.forEach(h => {
    h.aims = h.hot ? h.aims + dt : 0;
    h.hot = false;
    if (!h.pinch) h.done = false;
  });
  const hs = activeHands();
  const frame = {
    dt,
    hs,
    clicked: hs.filter(h => h.down),
    touch: !renderer.xr.isPresenting || game.handheld || game.pointing,
    ctrl: hs.some(isController),
    how: null,
  };
  if (wantsRestart(dt)) {
    reset(true);
    return;
  }

  // any squeeze, pinch or tap calls the owl
  if (frame.clicked.length) noticePlayer();
  frame.how = howToPress(hs, frame.touch);
  game.activityTime += dt;
  if (game.grown && !game.trial) useMenuSign(frame);
  menu.asked = false;

  // whatever else is going on carries on by itself, but the hands belong to the menu
  if (menu.open) {
    if (browseMenu(dt, hs, frame.touch)) {
      reset(true);
      return;
    }
    frame.hs = [];
    frame.clicked = [];
  }
  showGrasshoppers(dt);
  if (!skipAhead(frame)) STAGES[game.stage]?.(frame);
}

// Restart shortcut: raise both hands to eye level and pinch (or hold both triggers) for 3 seconds to restart. The
// raised hands matter: beginners often squeeze both hands without meaning anything by it.
function wantsRestart(dt) {
  const raised = h => h.active && !h.flat && h.held.has('trigger') && h.pos.y > headPos.y - 0.05;
  game.bothRaised = hands.filter(raised).length > 1 && game.stage !== 'ready' ? game.bothRaised + dt : 0;
  return game.bothRaised > 3;
}

// The sign, the button B or Y, or a button on the page opens and closes the menu
function useMenuSign({ dt, hs }) {
  if (menu.asked) {
    if (menu.open) {
      closeMenu();
    } else {
      openMenu();
    }
  } else if (!menu.open && buttonPushed(menuSign, dt, hs)) {
    openMenu();
  }
  if (!menu.open && game.stage === 'finale' && !hunt.phase && game.stageTime > 6) {
    for (const h of hs) {
      if (h.dir.angleTo(SIGN_AT.clone().sub(h.origin)) < 0.4 && gapTo(h, owl.pos) > 0.2 && !nearThing(h)) {
        showPointer(h, 0.4);
      }
    }
  }
}

function showGrasshoppers(dt) {
  hoppers.forEach((b, i) => {
    const on = game.stage === 'feed' && !b.eaten;
    b.g.visible = on;
    if (!on) return;
    fidget(b, i);
    if (!b.by) {
      const up = Math.sin(game.clock * 2 + i * 2) * 0.006 + (b.lift ?? 0);
      b.g.position.lerp(b.home.clone().add(vec(0, up, 0)), 1 - Math.exp(-6 * dt));
    }
  });
}

// Who has played before can go straight to the grown owl and the menu. Returns true when the sign for that is what this
// frame is about.
function skipAhead(frame) {
  const { dt, hs, touch, ctrl } = frame;
  let skips = false;
  if (canSkip()) {
    skips = buttonPushed(skipSign, dt, hs);
    for (const h of hs) {
      if (h.dir.angleTo(SIGN_AT.clone().sub(h.origin)) < 0.3 && skipSign.out > 0.8) showPointer(h, 0.4);
    }
  }
  if (skips) {
    if (moving) placeNest(1);
    game.skipping = true;
    shellMat.emissiveIntensity = 0;
    hatchEgg();
    return true;
  }
  const atEgg = game.stage === 'ready' || (game.stage === 'warm' && !game.warmth);
  if (!skipSign.hot || skipSign.out <= 0.8 || menu.open || !atEgg) return false;
  if (game.stage === 'ready') settleNest(dt);
  caption(
    'Played before?',
    (touch && !game.pointing ? 'Tap here' : ctrl ? 'Squeeze here' : 'Pinch here') +
      ' to skip ahead to a grown owl and all the games.',
    -1,
    5,
    { id: 'skip' },
  );
  return true;
}
