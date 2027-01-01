// The owl has grown up: it flies a victory loop, and from then on it lives in the nest, between games.

import { MENU_QUIET } from '../settings.js';
import { game } from '../state.js';
import { rand, vec } from '../helpers.js';
import { firstName } from '../owl/links.js';
import { owl } from '../owl/state.js';
import { burst, GOLD } from '../world/sparks.js';
import { hats } from '../world/hats.js';
import { toy } from '../world/toy-mouse.js';
import { menu, SIGN_AT } from '../menu/state.js';
import { gapTo, hands, headPos } from '../input/hands.js';
import { sfx } from '../sound.js';
import { doneButton } from '../menu/done-sign.js';
import { hatIsOut, wearingSpot } from '../input/reach.js';
import { stillOffered } from '../input/palm.js';
import { buttonPushed } from '../input/press.js';
import { caption } from '../caption.js';
import { inNest } from '../owl/attention.js';
import { sitOn } from '../owl/on-hand.js';
import { openMenu } from '../menu/menu.js';
import { beginGame, canPutAway, putAway } from './play.js';
import { guide } from './guide.js';
import { becomeGrown } from './first-playthrough.js';
import { sayWhatHappens } from './captions.js';
import { bendRoute } from './fetch.js';
import { freePlay } from './free-play.js';
import { hunt, playNightHunt } from './night-hunt.js';
import { warmUpGraphics } from './night-scene.js';
import { moves, visitorIsHere } from './owl-moves.js';
import { usingButtons } from '../page/speech.js';

export function finale(frame) {
  if (game.stageTime < 6) flyVictoryLoop(frame.dt);
  else if (hunt.phase) playNightHunt(frame);
  else betweenGames(frame);
}

// victory loop stays on the far side of the nest, never behind or into the player
function flyVictoryLoop(dt) {
  caption('Well done!', 'Watch it fly!', 5);
  if (game.stageTime > 2 && game.stageTime - dt <= 2) warmUpGraphics();
  const a = game.stageTime * 2.1;
  owl.target.set(Math.sin(a) * 0.45, 0.22 + Math.sin(game.stageTime * 1.5) * 0.1, -0.5 + Math.cos(a) * 0.35);

  // Fireworks on the opposite side from the owl. Keep them off its body: a trail from there looks like droppings.
  if (Math.floor(game.stageTime / 0.35) > Math.floor((game.stageTime - dt) / 0.35)) {
    burst(vec((owl.pos.x > 0 ? -1 : 1) * rand(0.15, 0.4), rand(0.36, 0.52), rand(-0.6, -0.3)), 26, GOLD, 0.35);
  }
}

function betweenGames(frame) {
  const { dt, hs, touch, ctrl, how } = frame;
  if (!game.grown) becomeGrown(3 * MENU_QUIET);
  if (game.nextActivity) {
    beginGame(game.nextActivity);
    return;
  }
  if (menu.open) {
    waitForMenu();
    return;
  }
  if (buttonPushed(doneButton, dt, canPutAway() ? hs : [])) putAway();
  const pal = freePlay(dt, hs);
  const now = game.cheer?.quiet ? null : game.newHats[0]; // a quiet ending comes first
  const carried = hats.find(x => x.by);
  if (carried) {
    guide(wearingSpot(carried), 0.8);
    carried.isNew = false;
  }
  const bored = game.idle > 20 && game.activity;
  showNews(now, dt);
  if (menu.later && !game.trial && !usingButtons() && waitedLongEnough(dt, pal, now)) {
    openMenu();
    return;
  }
  sayWhatHappens({ pal, now, carried, bored, hs, touch, ctrl, how, first: firstName() });
  if (!pal && !bored && !now && game.activityTime > 1.5 && !hs.some(h => h.target)) showWhatToTry();
}

// Time with the owl comes first: on a hand, being petted, with the ladybug, busy with itself, or asleep. So the menu only
// opens by itself once nothing has happened for a while.
function waitedLongEnough(dt, pal, now) {
  if (pal || !isLeftAlone()) {
    menu.later = Math.max(menu.later, MENU_QUIET);
    return false;
  }

  // a hat that was just earned is talked about first
  menu.later = Math.max(now ? 1.5 : 0, menu.later - dt);
  return !menu.later;
}

function isLeftAlone() {
  const middle = owl.pos.clone().add(vec(0, 0.09 * owl.size, 0));
  return (
    inNest() &&
    !owl.flying &&
    !owl.petTo &&
    !moves.now &&
    !moves.asleep &&
    !visitorIsHere() &&
    !hands.some(h => h.active && (h.down || (!h.flat && h.park < 3 && gapTo(h, middle) < 0.22)))
  );
}

// the owl waits, on the player's hand or in its nest
function waitForMenu() {
  if (
    game.buddy &&
    !(
      game.buddy.active &&
      stillOffered(game.buddy) &&
      game.buddy.seat.y > headPos.y - 0.66 &&
      game.buddy.pos.distanceTo(headPos) > 0.14
    )
  ) {
    game.buddy = null;
  }
  owl.petTo = 0;
  if (game.buddy) {
    sitOn(game.buddy);
  } else {
    owl.target.set(0, 0, 0);
  }
  if (owl.pos.length() > 0.7) bendRoute();
}

// a hat was earned: the sign says so for a while. So does a game that just ended.
function showNews(now, dt) {
  if (now) {
    if (!now.t) {
      burst(game.activity === 'dress' ? now.hat.home : SIGN_AT, 40, GOLD, 0.3);
      sfx.win();
      setTimeout(() => sfx.hoot(), 900);
    }
    now.t += dt;
    if (now.t > 6.5) game.newHats.shift();
  }
  if (game.cheer) {
    game.cheer.t += dt;
    if (game.cheer.t > 6) game.cheer = null;
  }
}

// point out a hat that was just earned, or the toy mouse before the first toss
function showWhatToTry() {
  const fresh = hats.find(x => x.isNew && hatIsOut(x));
  if (game.activity === 'dress' && fresh) {
    guide(fresh.g.position.clone().add(vec(0, 0.02, 0)), 1);
  } else if (game.activity === 'fetch' && !toy.fetched) {
    guide(toy.g.position, 0.9);
  }
}
