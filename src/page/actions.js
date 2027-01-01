// What can be done on the page right now. Every action has a button; page/buttons.js draws them.

import { FIRST_TREES, STARS, STARS_AGAIN } from '../settings.js';
import { game, page } from '../state.js';
import { rand, vec } from '../helpers.js';
import { firstName } from '../owl/links.js';
import { owl } from '../owl/state.js';
import { hoppers } from '../world/grasshoppers.js';
import { hats } from '../world/hats.js';
import { branchSizes } from '../world/branches.js';
import { toy } from '../world/toy-mouse.js';
import { layerOf, nest, NEST_LAYERS, nestIsPlain, NONE, nowIn } from '../world/nest-catalog.js';
import { BELL_AT, bellCall, menu, stamps } from '../menu/state.js';
import { hands, MOUSE } from '../input/hands.js';
import { sfx } from '../sound.js';
import { rustle, trees } from '../world/trees.js';
import { inMeadow, intoRoom, SPOTS } from '../world/night-window.js';
import { keepSign, signs, skipSign, sureSign } from '../menu/sign-tree.js';
import { bell } from '../menu/bell.js';
import { doneButton, doneText } from '../menu/done-sign.js';
import { hatIsOut } from '../input/reach.js';
import { pilot, pilotOff } from '../input/pilot.js';
import { closeText, stopsHere, stopText } from '../menu/menu-words.js';
import { canSkip } from '../menu/menu.js';
import { canPutAway, putAway } from '../games/play.js';
import { HAND_AT, handIsDone, landing, letFly, petOnHand } from '../games/first-landing.js';
import { seek } from '../games/hide-and-seek.js';
import { copycat } from '../games/copycat.js';
import { canLeaveHunt, hunt } from '../games/night-hunt.js';
import { sendOwl } from '../games/night-hunt-phases.js';
import {
  backToEditor,
  changeLayer,
  cozy,
  emptyNest,
  finishEditing,
  noneIsOffered,
  placeMaterial,
  plainIsOffered,
} from '../games/cozy-nest.js';
import { hidingTree, rustlingSpot, SPOT_NAMES, TREE_NAMES } from './words.js';
import { addJob, feedGrasshopper, holdHand, MOVES_AT, pressSign, tossToyTo, wearHat } from './jobs.js';

// Returns [{ key, label, run, off: not at this moment, more: a few words about it, opens: for the Menu button, whether
// the menu is open, now: this game is being played }]. Nothing at all: the last buttons stay, switched off, until there
// is something new.
export function possibleActions() {
  const list = [];
  const add = (key, label, run, off = false, more = '', opens = null, now = false) =>
    list.push({ key, label, run, off, more, opens, now });
  if (game.trial || game.paused) return list;
  if (menu.open) menuActions(add);
  else STAGE_ACTIONS[game.stage]?.(add);
  return list;
}

const STAGE_ACTIONS = {
  ready: eggActions,
  warm: eggActions,
  feed: feedActions,
  perch: landingActions,
  stars: starActions,
  hide: seekActions,
  copy: copyActions,
  nest: nestActions,
  finale: add => {
    if (hunt.phase) huntActions(add);
    else if (game.grown) freeActions(add);
  },
};

const askForMenu = () => {
  menu.asked = true;
};

function addMenu(add) {
  if (game.grown) {
    add('menu', 'Menu', askForMenu, false, 'Open the menu to choose a game.', false);
  }
}

function addHand(add, at, until) {
  add('hand', 'Hold out your hand', () => holdHand(at, until), pilot.now?.id === 'hand');
}

function addBell(add, label, off = false) {
  add('bell', label, () => addJob('bell', { at: () => BELL_AT, ready: () => bell.out > 0.95 }), off);
}

function menuActions(add) {
  const first = firstName();
  if (menu.page === 'sure') {
    add('keep', 'Keep ' + first, () => pressSign(keepSign), false, 'Go back to ' + first + '. Nothing changes.');
    add(
      'sure',
      'New egg',
      () => {
        pilotOff();
        pressSign(sureSign);
      },
      sureSign.wait > 0,
      'Say goodbye to ' + first + ' and start over.',
    );
    return;
  }
  for (const b of signs) {
    const { id, title, about } = b.game;
    add(
      'game-' + id,
      title,
      () => {
        pilotOff();
        pressSign(b);
      },
      false,
      stopsHere(b.game)
        ? 'Stop playing. ' + stopText(b.game, first)
        : about(first) + (stamps.has(id) ? ' You have this stamp.' : ''),
      null,
      id === game.activity,
    );
  }
  add('close', 'Menu', askForMenu, false, closeText(first), true);
}

function eggActions(add) {
  if (game.stage === 'ready') {
    add(
      'begin',
      'Begin',
      () => addJob('begin', { at: () => vec(0, 0.3, 0.08), ready: () => game.stageTime > 1.05 }),
      pilot.now?.id === 'begin',
    );
  } else {
    add(
      'warm',
      'Warm the egg',
      () => addJob('warm', { at: () => vec(0, 0.05, 0), hold: () => game.stage !== 'warm' }),
      pilot.now?.id === 'warm',
    );
  }
  if (canSkip()) {
    add('skip', 'Played before? Skip ahead', () => {
      pilotOff();
      pressSign(skipSign);
    });
  }
}

function feedActions(add) {
  add(
    'feed',
    'Feed a grasshopper',
    () => feedGrasshopper(),
    hoppers.filter(b => !b.eaten).length <= pilot.queue.length + (pilot.now ? 1 : 0),
  );
}

function landingActions(add) {
  const first = firstName();
  if (!bellCall.rang) {
    addBell(add, 'Ring the bell');
  } else if (landing.phase === 'home') {
    // nothing to do for a moment
  } else if (landing.phase === 'meet') {
    add('pet', 'Pet ' + first, petOnHand, landing.stroke > 0);
    add('fly', 'Let ' + first + ' fly', letFly);
  } else {
    addHand(add, HAND_AT, handIsDone);
  }
}

function starActions(add) {
  const full =
    game.stars.length + pilot.queue.length + (pilot.now ? 1 : 0) >=
    Math.min(3, (game.grown ? STARS_AGAIN : STARS) - game.caught);
  [
    ['left', -0.23, 0.1],
    ['middle', 0, 0.09],
    ['right', 0.23, 0.1],
  ].forEach(([where, x, wide]) =>
    add(
      'star-' + where,
      x ? 'Hang a star on the ' + where : 'Hang a star in the middle',
      () => {
        // high and low in turns, or the constellation would only be a line between three places. In the middle always
        // high, because the nest is there
        const low = x && (game.caught + game.stars.length + pilot.queue.length) % 2;
        const p = vec(x + rand(-wide, wide), low ? rand(0.13, 0.2) : rand(0.27, 0.36), 0.08);
        addJob('star', { at: () => p, ready: () => game.stageTime > 1.05 && game.stars.length < 3 });
      },
      full,
    ),
  );
  addMenu(add);
}

function seekActions(add) {
  if (seek.phase === 'found') {
    const n = seek.round;
    addHand(add, vec(0.05, 0.1, 0.08), () => game.stage !== 'hide' || seek.round !== n || seek.phase !== 'found');
  } else {
    const busy = seek.phase !== 'seek' || pilot.now?.id === 'tree';
    [3, 0, 2, 1, 4]
      .filter(i => game.grown || i < FIRST_TREES)
      .forEach(i => add('tree-' + i, 'Look in the tree ' + TREE_NAMES[i], () => lookInTree(i), busy));
  }
  addMenu(add);
}

function lookInTree(i) {
  if (i !== hidingTree()) {
    page.asked = 'hide' + seek.round;
    rustle(trees[i]);
    return;
  }
  page.asked = '';
  addJob('tree', {
    at: () => trees[i].at.clone().add(vec(0, 0.13 * trees[0].k, 0)),
    ready: () => seek.phase === 'seek' && seek.t > 1.05,
  });
}

function copyActions(add) {
  if (copycat.phase === 'perch') {
    addHand(add, vec(0.05, 0.1, 0.08), () => game.stage !== 'copy');
  } else {
    [
      ['left', 'Tilt left'],
      ['right', 'Tilt right'],
      ['up', 'Look up'],
    ].forEach(([m, label]) =>
      add(
        'move-' + m,
        label,
        () => {
          copycat.flip ??= false;
          addJob('move', {
            at: () => MOVES_AT[m],
            hold: 0.35,
            ready: () => ['intro', 'turn', 'together'].includes(copycat.phase),
          });
        },
        !['intro', 'turn', 'together'].includes(copycat.phase),
      ),
    );
  }
  addMenu(add);
}

// The same list as the bundles and the signs in the room. One press does it all, and one that was meant for the buttons
// before these does nothing.
function nestActions(add) {
  if (cozy.phase === 'choose') {
    const layer = layerOf(cozy.layer);
    layer.materials.forEach(m =>
      add(
        'nest-' + layer.id + '-' + m.id,
        'Use ' + m.title.toLowerCase(),
        () => cozy.t > 0.35 && placeMaterial(layer.id, m.id),
        false,
        nest[layer.id] === m.id ? 'In the nest now.' : '',
      ),
    );
    if (noneIsOffered()) {
      add('nest-none', 'No ' + layer.word, () => cozy.t > 0.35 && placeMaterial(layer.id, NONE.id));
    }
    if (cozy.editing) add('nest-back', 'Back', () => backToEditor(), false, 'Keep the nest the way it is.');
  } else if (cozy.phase === 'edit') {
    NEST_LAYERS.forEach(l =>
      add(
        'nest-change-' + l.id,
        l.change,
        () => changeLayer(l.id),
        false,
        'Now: ' + nowIn(l.id).title.toLowerCase() + '.',
      ),
    );
    if (plainIsOffered()) {
      add(
        'nest-plain',
        nestIsPlain() ? 'Put it back' : 'Plain nest',
        () => emptyNest(),
        false,
        nestIsPlain() ? 'The nest will be as it was before.' : 'Take everything out. You can still put it back.',
      );
    }
    add('nest-done', 'Done', () => finishEditing(), false, doneText());
  }
  addMenu(add);
}

function huntActions(add) {
  const wait = hunt.phase !== 'listen' || hunt.t < 0.6;
  [3, 0, 2, 1, 4].forEach(i =>
    add('spot-' + i, 'Send ' + firstName() + ' ' + SPOT_NAMES[i].replace(',', ''), () => sendToSpot(i), wait),
  );
  add('leave', 'Done', () => pressSign(doneButton), !canLeaveHunt() || doneButton.out < 0.9, doneText());
  addMenu(add);
}

function sendToSpot(i) {
  if (i === rustlingSpot()) {
    page.asked = '';
    sendOwl();
    return;
  }
  page.asked = 'hunt' + hunt.round;
  hunt.miss = 2.6;
  hunt.clue = Math.min(hunt.clue, 0.5);
  sfx.rustle(intoRoom(inMeadow(SPOTS[i])), 0.1);
}

function freeActions(add) {
  const first = firstName();
  const M = hands[MOUSE];
  const away = ['air', 'down'].includes(toy.mode);
  if (game.activity === 'dress') hatActions(add);
  if (game.activity === 'fetch') tossActions(add);
  if (game.buddy === M) {
    add('home', 'Send ' + first + ' back to the nest', () => pilotOff());
  } else if (bellCall.t > 0 || (toy.mode === 'beak' && toy.due)) {
    addHand(add, vec(0.27, 0.06, 0.08), () => !(game.buddy === M || bellCall.t > 0 || toy.mode === 'beak'));
  } else {
    addBell(add, 'Ring the bell to call ' + first, away);
  }
  add(
    'pet',
    'Pet ' + first,
    () =>
      addJob('pet', {
        at: () => owl.pos.clone().add(vec(-0.02, 0.09 * owl.size, 0)),
        hold: 2.2,
        ready: () => owl.pos.length() < 0.1,
      }),
    away || pilot.now?.id === 'pet',
  );
  if (canPutAway()) add('done', 'Done', donePlaying, false, doneText());
  addMenu(add);
}

function donePlaying() {
  pilotOff();
  putAway();
}

function hatActions(add) {
  hats
    .filter(x => x.got)
    .forEach(x =>
      add(
        'hat-' + x.title,
        (x.worn ? 'Take off the ' : 'Put on the ') + x.title,
        wearHat.bind(null, x, !x.worn),
        !hatIsOut(x) || !!x.by,
        x.isNew ? 'New!' : '',
      ),
    );
}

function tossActions(add) {
  const off =
    !['home', 'beak'].includes(toy.mode) ||
    (toy.mode === 'beak' && toy.coming) ||
    branchSizes.fetch < 0.6 ||
    pilot.now?.id === 'toss';
  [
    ['left', -0.36, 0.12],
    ['straight ahead', 0, 0.26],
    ['right', 0.36, 0.12],
  ].forEach(([where, x, y]) =>
    add('toss-' + where, 'Toss the mouse ' + (x ? 'to the ' : '') + where, () => tossToyTo(x, y), off),
  );
}
