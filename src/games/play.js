// Starting and stopping games.

import { MENU_QUIET, OWL_COLORS } from '../settings.js';
import { game } from '../state.js';
import { vec } from '../helpers.js';
import { egg, eggBottom, eggTop, shellMat } from '../world/egg.js';
import { cracks, growCracks } from '../world/egg-cracks.js';
import { dressOwl } from '../owl/model.js';
import { FAVORITES, nameOf, newOwl, thisOwl } from '../owl/links.js';
import { owl } from '../owl/state.js';
import { hoppers } from '../world/grasshoppers.js';
import { burst, GOLD } from '../world/sparks.js';
import { clearStars } from '../world/constellation.js';
import { hats, takeOff } from '../world/hats.js';
import { branchSizes } from '../world/branches.js';
import { resetToy, setToyMode, toy } from '../world/toy-mouse.js';
import { bellCall, menu, stamps } from '../menu/state.js';
import { hands } from '../input/hands.js';
import { sfx } from '../sound.js';
import { trees } from '../world/trees.js';
import { gameOf } from '../menu/games.js';
import { menuTree, skipSign } from '../menu/sign-tree.js';
import { bell } from '../menu/bell.js';
import { drawSign } from '../menu/draw.js';
import { hangPanel, NEST_SIGN, panel, panelAt, panelHome } from '../panel.js';
import { endSeek, seek, setSeekPhase, startHide } from './hide-and-seek.js';
import { startCopycat, stopMime } from './copycat.js';
import { hunt, setHuntPhase, startHunt } from './night-hunt.js';
import { animateNight } from './night-scene.js';
import { endNest, forgetNest, startNest } from './cozy-nest.js';
import { forgetMoves } from './owl-moves.js';
import { greet } from '../page/start-page.js';

// Starting and stopping activities. activity: what is out right now ('dress', 'fetch', 'hunt', 'hide', 'stars',
// 'copy', 'nest'), or null

// the night window has to close first
export function playGame(id) {
  if (id === game.activity) return;
  stopGame();
  if (hunt.phase) {
    game.nextActivity = id;
  } else {
    beginGame(id);
  }
}

export function beginGame(id) {
  game.activity = id;
  game.nextActivity = game.cheer = null;
  game.activityTime = 0;
  menu.later = bellCall.t = 0;
  if (id !== 'dress' && id !== 'fetch') {
    game.buddy = null;
    owl.petTo = 0;
  }
  if (id === 'hunt') {
    startHunt();
  } else if (id === 'hide') {
    startHide();
  } else if (id === 'stars') {
    setStage('stars');
    game.caught = 0;
  } else if (id === 'copy') {
    startCopycat();
  } else if (id === 'nest') {
    startNest();
  }
}

// back to the nest
export function stopGame() {
  menu.later = 0;
  stopMime();
  if (hunt.phase) {
    // -1: whoever stops a hunt in the menu has just seen the menu
    menu.later = -1;
    if (hunt.phase !== 'close') {
      hunt.eye = hunt.hand = null;
      setHuntPhase('close');
    }
  } else if (game.stage !== 'finale') {
    clearStars();
    if (game.stage === 'hide') endSeek();
    if (game.stage === 'nest') endNest();
    setStage('finale');
    game.stageTime = 20;
  }
  game.activity = null;
}

// whatever is in a hand, in the air or in the owl's beak
export function putThingsBack() {
  if (toy.mode !== 'home') setToyMode('home');
  toy.by = null;
  toy.due = toy.coming = false;
  hats.forEach(x => {
    x.by = null;
  });
  game.wow = 0;
}

// Dress up and Fetch stay out until something else is chosen, or until their Done sign is pressed
export const canPutAway = () =>
  game.stage === 'finale' && !!gameOf(game.activity)?.stays && !menu.open && !menu.u && !game.paused && !game.trial;

export function putAway() {
  if (!canPutAway()) return;
  putThingsBack();
  stopGame();
  game.idle = game.activityTime = 0;
}

// The menu opens by itself after a while, so there is always something to do next. quiet: the game had an ending of its
// own, so there is no fanfare
export function finishGame(title, text, quiet = false) {
  stopGame();
  game.cheer = { title, text, t: 0 };
  menu.later = MENU_QUIET;
  if (quiet) return;
  sfx.win();
  burst(vec(0, 0.42, -0.1), 40, GOLD, 0.4);
}

export const setStage = s => {
  game.stage = s;
  game.stageTime = 0;
};

// back to the egg: the same one, or a new one
export function reset(fresh = false) {
  game.paused = null;
  game.arriving = skipSign.going = 0;
  game.skipping = game.named = bellCall.rang = false;
  bellCall.t = bell.out = 0;
  stopMime();
  if (fresh) {
    newOwl();
    greet();
  }
  resetMenu();
  resetGames();
  resetEgg();
  resetOwl();
  resetHats();
  hoppers.forEach(b => {
    b.eaten = false;
    b.by = null;
    b.g.position.copy(b.home);
  });
  clearStars();
  game.owlName = nameOf(thisOwl);
  dressOwl(OWL_COLORS[thisOwl.color % OWL_COLORS.length]);
  drawSign(skipSign);
}

function resetMenu() {
  game.grown = false;
  game.activity = game.nextActivity = game.cheer = null;
  game.activityTime = 0;
  stamps.clear();
  menu.inked.clear();
  Object.assign(menu, { open: false, u: 0, size: 0, left: 0, here: 1, asked: false, later: 0, over: null, rise: 0 });
  Object.assign(menu, { knows: false, visit: 0, tell: null, news: null, hush: 0, talk: 0 });
  menuTree.visible = false;
  menuTree.rotation.y = 0;
  branchSizes.dress = branchSizes.fetch = 0;
}

function resetGames() {
  Object.assign(hunt, { phase: null, eye: null, hand: null, ride: null, size: 0, dark: 0, done: 0 });
  animateNight(0);
  hangPanel(NEST_SIGN, 0, 1);
  panel.scale.setScalar(1);
  endSeek();
  forgetNest();
  forgetMoves();
  trees.forEach(t => {
    t.size = 0;
  });
  seek.round = 0;
  setSeekPhase('grow');
  panel.position.copy(panelHome);
  panelAt.copy(panelHome);
  setStage('ready');
}

function resetEgg() {
  game.warmth = game.fed = game.caught = 0;
  egg.visible = true;
  egg.position.set(0, 0.045, 0);
  egg.scale.setScalar(1);
  eggTop.visible = true;
  eggTop.position.set(0, 0, 0);
  eggTop.rotation.set(0, 0, 0);
  eggBottom.scale.setScalar(1);
  cracks.mesh.visible = true;
  growCracks(0);
  shellMat.emissiveIntensity = 0;
}

function resetOwl() {
  Object.assign(owl, {
    size: 0,
    sizeTo: 0,
    grow: 0,
    growTo: 0,
    hop: 0,
    flying: false,
    pet: 0,
    petTo: 0,
    yaw: 0,
    face: 0,
    turn: 0,
    noticed: false,
  });
  game.buddy = null;
  game.idle = 0;
  hands.forEach(h => {
    h.wait = 0;
  });
  owl.dance = 0;
  owl.pos.set(0, -0.02, 0);
  owl.vel.set(0, 0, 0);
  owl.target.copy(owl.pos);
}

function resetHats() {
  game.wow = 0;
  game.tried = null;
  game.found = false;
  game.favorite = hats.find(x => x.title === FAVORITES[thisOwl.hat % FAVORITES.length]);
  game.newHats = [];
  resetToy();
  hats.forEach(x => {
    takeOff(x);
    x.by = null;
    x.isNew = false;
    x.got = !x.prize;
    x.grown = 0;
    if (x.twig) x.twig.visible = false;
    x.g.visible = false;
    x.g.position.copy(x.home);
    x.g.scale.setScalar(0.001);
  });
}
