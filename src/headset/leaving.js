// Leaving the headset view and coming back.

import { game, page } from '../state.js';
import { vec } from '../helpers.js';
import { root } from '../scene.js';
import { egg, eggBottom, eggTop } from '../world/egg.js';
import { owl } from '../owl/state.js';
import { hoppers } from '../world/grasshoppers.js';
import { ring } from '../world/sparks.js';
import { hats } from '../world/hats.js';
import { setToyMode, toy } from '../world/toy-mouse.js';
import { bellCall, menu } from '../menu/state.js';
import { hands, headDir, releaseAllButtons } from '../input/hands.js';
import { hangPanel, NEST_SIGN, panel, panelAt, panelHome } from '../panel.js';
import { placeNest } from './place-nest.js';
import { reset, setStage, stopGame } from '../games/play.js';
import { endSeek, startHide } from '../games/hide-and-seek.js';
import { endHunt, hunt } from '../games/night-hunt.js';
import { animateNight } from '../games/night-scene.js';

// Leaving the headset view happens by accident too: in Wolvic, a pinch with the left palm toward the face is its Back
// gesture. So the owl waits in its nest for a while, with everything it has earned, and the start page offers to keep
// playing. A game that was going on is over. The first time through, the part they were in starts again.
const PAUSE_MINUTES = 10; // minutes

export function pauseGame() {
  hands.forEach(h => {
    releaseAllButtons(h);
    h.down = h.petting = h.done = false;
  });
  hoppers.forEach(b => {
    b.by = null;
  });
  hats.forEach(x => {
    x.by = null;
  });
  if (toy.mode !== 'home') setToyMode('home');
  toy.by = null;
  toy.due = toy.coming = false;
  if (hunt.phase) {
    hunt.hand = null;
    endHunt();
  } else if (game.grown) {
    stopGame();
  } else if (game.stage === 'hide') {
    endSeek();
  }
  game.stars.forEach(s => root.remove(s.m));
  game.stars = [];
  Object.assign(menu, { open: false, over: null, asked: false, later: 0 });
  game.buddy = game.nextActivity = game.cheer = null;
  game.sat = game.wow = game.idle = game.perched = game.bothRaised = 0;
  Object.assign(owl, { petTo: 0, hop: 0, dance: 0 });
  owl.pos.set(0, 0, 0);
  owl.vel.set(0, 0, 0);
  owl.target.set(0, 0, 0);
  hangPanel(NEST_SIGN, 0, 1);
  bellCall.t = 0;
  game.paused = { at: performance.now(), barehanded: game.barehanded };
}

export function resumeGame() {
  game.paused = null;
  game.arriving = 0.6;
}
// Somebody who played on the page and then starts the headset view brings their game along, in the same way: the nest
// finds its place in front of them, and they keep the owl and everything it has earned.

// is there a game to lose? On the start page a click on the picture only begins, which is nothing yet
export const gameUnderway = () =>
  page.play ? game.stage !== 'ready' : game.warmth > 0 || !['ready', 'warm'].includes(game.stage);

export function bringGameAlong() {
  pauseGame();
  hunt.size = hunt.dark = 0;
  animateNight(0);
  if (game.stage === 'hatch') {
    egg.visible = eggTop.visible = true;
    eggBottom.scale.setScalar(1);
  }

  // an egg that was hatching opens again
  resumeGame();
}

export function arriveAtNest(dt) {
  game.clock += dt;
  ring.visible = panel.visible = false;

  // looking straight up or down: wait
  if (vec().copy(headDir).setY(0).lengthSq() < 0.05) return;
  placeNest(game.arriving > 0.5 ? 1 : 1 - Math.exp(-6 * dt));
  game.arriving = Math.max(0, game.arriving - dt);
  if (game.arriving) return;
  hands.forEach(h => {
    h.wait = 0;
  });
  panel.position.copy(panelHome);
  panelAt.copy(panelHome);
  game.idle = game.activityTime = 0;
  if (game.stage === 'hide') {
    startHide();
  } else if (!game.grown) {
    setStage(game.stage);
  }
}

// nobody came back: a new egg for the next player
export const waitWhilePaused = dt => {
  game.clock += dt;
  ring.visible = panel.visible = false;
  if (performance.now() - game.paused.at > PAUSE_MINUTES * 60000) reset(true);
};
