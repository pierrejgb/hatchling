// Opening, closing and using the menu.

import { game } from '../state.js';
import { vec } from '../helpers.js';
import { onPage, renderer, root } from '../scene.js';
import { FONT } from '../shapes.js';
import { firstName } from '../owl/links.js';
import { burst, GOLD } from '../world/sparks.js';
import { earnHat, hats } from '../world/hats.js';
import { setToyMode, toy } from '../world/toy-mouse.js';
import { bellCall, menu, stamps } from './state.js';
import { gaze, hands, headPos, isController, turnedFrom } from '../input/hands.js';
import { sfx } from '../sound.js';
import { gameOf, GAMES, INK, SOLO, STAMPED } from './games.js';
import { keepSign, menuSign, menuTree, signs, sureSign } from './sign-tree.js';
import { wormBubble } from './worm.js';
import { drawSigns } from './draw.js';
import { showPointer } from '../input/pointers.js';
import { buttonPushed } from '../input/press.js';
import { caption } from '../caption.js';
import { noticePlayer } from '../owl/attention.js';
import { playGame, stopGame } from '../games/play.js';
import { leadWithSparkles } from '../games/guide.js';
import { focusKey } from '../page/speech.js';

// what the worm suggests
const suggestedGame = () =>
  hats.some(x => x.isNew) && game.activity !== 'dress'
    ? gameOf('dress')
    : (STAMPED.find(x => !stamps.has(x.id) && x.id !== game.activity) ?? null);

// what choosing the activity that is out right now does
export const stopText = (game, first) => (game.away ?? game.stop)?.(first) ?? first + ' comes back to the nest.';

// one rule for the painted sign and the button: until the egg hatches
export const canSkip = () => !game.grown && (game.stage === 'ready' || game.stage === 'warm');

export function openMenu() {
  if (toy.mode !== 'home') setToyMode('home');
  toy.by = null;
  toy.due = toy.coming = false;
  hats.forEach(x => {
    x.by = null;
  });
  game.wow = 0;
  game.idle = bellCall.t = 0;
  Object.assign(menu, { open: true, t: 0, later: 0, page: 'main', over: null, pick: suggestedGame(), trail: null });
  game.newHats = [];
  hands.forEach(h => {
    h.done = h.pinch;
    h.petting = false;
  });
  sfx.grow();
  noticePlayer();
  const side = Math.atan2(headPos.x, headPos.z);

  // it faces the front, unless the player stands somewhere else
  menu.side = renderer.xr.isPresenting && Math.hypot(headPos.x, headPos.z) > 0.2 && Math.abs(side) > 0.6 ? side : 0;
  turnMenuTo('main');
  const s = (menu.pick ?? GAMES[0]).at[0];

  // its tail points down at the worm
  wormBubble.draw((x, w, h) => {
    const say = !menu.pick
      ? 'Pick any you like!'
      : menu.pick.id === 'dress' && hats.some(y => y.isNew)
        ? 'Try your new hat!'
        : 'Try ' + menu.pick.title + '!';
    const b = h - 44;
    const tip = w / 2 - s * 64;
    x.fillStyle = '#ffffff';
    x.strokeStyle = INK;
    x.lineWidth = 8;
    x.lineJoin = 'round';
    x.beginPath();
    x.roundRect(8, 8, w - 16, b - 8, 60);
    x.fill();
    x.stroke();
    x.beginPath();
    x.moveTo(tip - 26, b - 6);
    x.lineTo(tip, h - 6);
    x.lineTo(tip + 26, b - 6);
    x.fill();
    x.beginPath();
    x.moveTo(tip - 26, b);
    x.lineTo(tip, h - 6);
    x.lineTo(tip + 26, b);
    x.stroke();
    x.fillStyle = INK;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `700 56px ${FONT}`;
    x.fillText(say, w / 2, b / 2 + 7, w - 60);
  });
}

function turnMenuTo(page) {
  menu.page = page;
  menu.t = 0;
  [...signs, sureSign, keepSign, menuSign].forEach(b => {
    b.wait = 0.55;
    b.going = 0;
    b.ahead.clear();
  });
  drawSigns();
}

export function closeMenu() {
  menu.open = false;
  menu.over = null;
  menuSign.wait = 0.6;
  menuSign.ahead.clear();
  game.idle = game.activityTime = 0;
  hands.forEach(h => {
    h.done = h.pinch;
    h.wait = Math.max(h.wait, 1);
  });
  game.sat = game.buddy ? 1 : 0;
  game.armed = false;
  if (game.buddy) game.satHeight = game.buddy.pos.y;
  sfx.grow();
}

export const stampsText = ({ got, of }) =>
  got < of ? got + ' of ' + of + ' stamps. Collect them all for a crown!' : 'You have every stamp!';

export function addStamp(id) {
  stamps.add(id);
  if (STAMPED.every(x => stamps.has(x.id))) earnHat('crown');
}

// how to press something, in the words for what this player holds
export const howToPress = (hs, touch) => {
  const ctrl = hs.some(isController);
  return {
    pick:
      touch && !game.pointing
        ? 'Tap one.'
        : game.pointing
          ? 'Look at one and pinch.'
          : ctrl
            ? 'Touch one, or point and squeeze the trigger.'
            : 'Touch one, or point at it and pinch.',
    open:
      touch && !game.pointing
        ? 'Tap the Menu sign to choose a game.'
        : game.pointing
          ? 'Look at the Menu sign and pinch.'
          : ctrl
            ? 'Point at the Menu sign and squeeze the trigger' +
              (hs.some(h => isController(h) && h.src.gamepad?.buttons.length > 5) ? ', or press B or Y.' : '.')
            : 'Touch the Menu sign, or point at it and pinch.',
  };
};

// The open menu. Returns true when the player really wants a new egg.
export function browseMenu(dt, hs, touch) {
  if (menu.u === 1) menu.t += dt;
  game.idle = hs.some(h => h.down) ? 0 : game.idle + dt;
  const sureNow = menu.page === 'sure';
  const middle = vec(0, 0.1, 0);

  // the tree can't follow a player who has turned away, so sparkles lead back to it
  const away = renderer.xr.isPresenting && turnedFrom(vec()) > 0.7 && Math.hypot(headPos.x, headPos.z) > 0.25;

  leadBack(away, middle, dt);
  if (menu.u === 1) {
    for (const h of hs) {
      if (h.dir.angleTo(middle.clone().sub(h.origin)) < 0.8) showPointer(h, 0.45);
    }
  }
  const { hit, over } = watchSigns(dt, hs, sureNow);
  if (over && over !== menu.over) sfx.tick();
  sayMenu(over, { away, sureNow, hs, touch });
  const fresh = [...stamps].find(x => !menu.inked.has(x)); // new stamps are pressed onto the signs one by one
  if (fresh && !sureNow && !away && menu.t > 0.7 && (menu.inkAt ?? 0) < game.clock) {
    pressStamp(fresh);
  }
  if (sureNow && menu.t > 15 && !onPage()) turnMenuTo('main');
  if (!hit) return false;
  if (hit === sureSign) return true;
  chooseSign(hit);
  return false;
}

function leadBack(away, middle, dt) {
  if (away) {
    if (!menu.trail || menu.trail.u > 1.2) menu.trail = { u: 0, from: gaze.clone() };
    leadWithSparkles(menu.trail, middle, dt);
  } else {
    menu.trail = null;
  }
}

// hit: the sign that was pressed. over: the one that somebody points at
function watchSigns(dt, hs, sureNow) {
  let hit = null;
  let over = null;
  for (const b of sureNow ? [sureSign, keepSign, menuSign] : [...signs, menuSign]) {
    if (buttonPushed(b, dt, hs, true)) hit = b;
    if (b.hot) over = b;
  }
  return { hit, over };
}

// This caption stays while the menu is open.
const say = (...a) => {
  menu.saying = true;
  caption(...a);
  menu.saying = false;
};

function sayMenu(over, { away, sureNow, hs, touch }) {
  const first = firstName();
  const key = over ? null : focusKey();
  const chosen = key && (key === 'close' ? menuSign : signs.find(b => 'game-' + b.game.id === key));
  const got = { got: stamps.size, of: STAMPED.length };
  const step = chosen && { id: 'sign', ...got };

  const shown = over ?? chosen ?? null;
  menu.over = shown;
  const id = shown?.game?.id;
  if (shown) lookAtSign(shown);
  if (away) {
    say('This way!', 'Follow the sparkles back to the nest to choose.', 5);
  } else if (sureNow) {
    say('Start over?', 'This says goodbye to ' + first + ' and starts with a new egg.', 5);
  } else if (id && id === game.activity) {
    say(shown.game.away ? 'Put away?' : 'Stop playing?', stopText(shown.game, first), 5, 5, step);
  } else if (id) {
    say(shown.title, shown.game.about(first), 5, 5, step);
  } else if (chosen) {
    say('Close the menu?', 'Go back to ' + (SOLO.includes(game.activity) ? 'the game' : first) + '.', 5, 5, step);
  } else {
    say('What shall we play?', howToPress(hs, touch).pick + ' ' + stampsText(got), 5, 5, { id: 'menu', ...got });
  }
}

// a little in front of the sign, or the owl would have to turn its head too far
function lookAtSign(b) {
  menu.look.copy(
    root.worldToLocal(menuTree.localToWorld(menuTree.worldToLocal(b.g.getWorldPosition(vec())).add(vec(0, 0, 0.12)))),
  );
}

function pressStamp(fresh) {
  menu.inked.add(fresh);
  menu.inkAt = game.clock + 0.45;
  const b = signs.find(x => x.game.id === fresh);
  drawSigns();
  b.cap.position.z = -0.005;
  sfx.thump();
  burst(root.worldToLocal(b.g.localToWorld(vec(0.063, 0, 0.012))), 7, [0xe8604c, ...GOLD], 0.12);
}

function chooseSign(hit) {
  if (hit === menuSign || hit === keepSign) {
    closeMenu();
  } else if (hit.game.id === 'egg') {
    sfx.grow();
    turnMenuTo('sure');
  } else {
    const stop = hit.game.id === game.activity;
    closeMenu();
    if (stop) {
      stopGame();
    } else {
      playGame(hit.game.id);
    }
  }
}
