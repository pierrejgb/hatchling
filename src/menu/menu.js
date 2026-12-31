// Opening, closing and using the menu.

import { game } from '../state.js';
import { vec } from '../helpers.js';
import { onPage, renderer, root } from '../scene.js';
import { FONT } from '../shapes.js';
import { firstName } from '../owl/links.js';
import { burst, GOLD } from '../world/sparks.js';
import { earnHat, hats } from '../world/hats.js';
import { bellCall, menu, stamps } from './state.js';
import { gaze, hands, headPos, turnedFrom } from '../input/hands.js';
import { sfx } from '../sound.js';
import { ADVISED, gameOf, GAMES, INK, STAMPED } from './games.js';
import { keepSign, menuSign, menuTree, signs, sureSign } from './sign-tree.js';
import { wormBubble } from './worm.js';
import { drawSigns } from './draw.js';
import { showPointer } from '../input/pointers.js';
import { buttonPushed } from '../input/press.js';
import { noticePlayer } from '../owl/attention.js';
import { greetInMenu, sayMenu, stopsHere } from './menu-words.js';
import { playGame, putThingsBack, stopGame } from '../games/play.js';
import { leadWithSparkles } from '../games/guide.js';
import { focusKey } from '../page/speech.js';

// what the worm suggests: a hat that is new, or else the first game without a stamp
const suggestedGame = () =>
  hats.some(x => x.isNew) && game.activity !== 'dress'
    ? gameOf('dress')
    : (gameOf(ADVISED.find(id => !stamps.has(id) && id !== game.activity)) ?? null);

// one rule for the painted sign and the button: until the egg hatches
export const canSkip = () => !game.grown && (game.stage === 'ready' || game.stage === 'warm');

const NEWS_SECONDS = 1.6; // how long a new stamp is talked about after it came down on its sign

export function openMenu() {
  putThingsBack();
  game.idle = bellCall.t = 0;
  Object.assign(menu, { open: true, later: 0, pick: suggestedGame(), trail: null, news: null });
  greetInMenu();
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
  Object.assign(menu, { page, t: 0, over: null, next: null, steady: 0, rest: 0, hush: 0, parked: 0.4 });
  keepSign.title = 'Keep ' + firstName();
  [...signs, sureSign, keepSign, menuSign].forEach(b => {
    b.wait = 0.55;
    b.going = 0;
    b.ahead.clear();
  });
  drawSigns();
}

export function closeMenu() {
  Object.assign(menu, { open: false, over: null, tell: null, news: null });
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

export function addStamp(id) {
  stamps.add(id);
  if (STAMPED.every(x => stamps.has(x.id))) earnHat('crown');
}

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
  const { hit, aimed } = watchSigns(dt, hs, sureNow);
  if (!menuSign.hot && !hs.some(h => h.done)) menu.parked = Math.max(0, menu.parked - dt);
  lookIntoSign(aimed === menuSign && menu.parked ? null : aimed, dt);
  if (hs.some(h => h.down)) menu.rest = 0;
  tellNews(dt);
  sayMenu({ away, hs, touch });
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

// hit: the sign that was pressed. aimed: the one that somebody points at
function watchSigns(dt, hs, sureNow) {
  let hit = null;
  let aimed = null;
  for (const b of sureNow ? [sureSign, keepSign] : [...signs, menuSign]) {
    if (buttonPushed(b, dt, hs, true)) hit = b;
    if (b.hot) aimed = b;
  }
  return { hit, aimed };
}

// the sign that belongs to a button on the page, if it is out
const signOfKey = key =>
  menu.page === 'sure'
    ? { keep: keepSign, sure: sureSign }[key]
    : key === 'close'
      ? menuSign
      : signs.find(b => 'game-' + b.game.id === key);

// Which sign the player looks into (menu.over): it lights up at once, but the caption, the owl and the worm only follow
// when the hand stays there for a moment, and stay with it when the hand slips off for a moment. aimed: the one that a
// hand points at. Without one, the button that has the focus counts
function lookIntoSign(aimed, dt) {
  const now = aimed ?? signOfKey(focusKey()) ?? null;
  const was = menu.over;
  menu.steady = now === menu.next ? menu.steady + dt : 0;
  menu.next = now;
  if (now !== was && menu.steady >= (now && !aimed ? 0 : now ? 0.08 : 0.3)) {
    menu.over = now;
    if (aimed) sfx.tick();
  }
  menu.rest = menu.over || menu.u < 1 ? 0 : menu.rest + dt;

  // The worm lets the player look at other signs in peace. The focus is always on some button, so there only moving it
  // counts
  const other = menu.over && menu.over.game !== menu.pick;
  if (other && aimed) menu.hush = 1.2;
  else if (other && was && was !== menu.over) menu.hush = 2.5;
  else menu.hush = Math.max(0, menu.hush - dt);
  if (menu.over) lookAtSign(menu.over);
}

// a new stamp gets a moment of its own
function tellNews(dt) {
  if (!menu.news) return;
  menu.news.t += dt;
  if (menu.news.t > (menu.news.seconds ?? NEWS_SECONDS)) menu.news = null;
}

// The worm waits until the player has seen a first menu, and until new stamps have been talked about
export const wormWaits = () => !!(menu.tell || menu.news) || menu.t < (menu.knows ? 0 : 2);

// a little in front of the sign, or the owl would have to turn its head too far
function lookAtSign(b) {
  menu.look.copy(
    root.worldToLocal(menuTree.localToWorld(menuTree.worldToLocal(b.g.getWorldPosition(vec())).add(vec(0, 0, 0.12)))),
  );
}

function pressStamp(fresh) {
  menu.inked.add(fresh);
  menu.inkAt = game.clock + 0.45;
  if (menu.tell) menu.news = { ...menu.tell, t: 0 };
  menu.tell = null;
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
    const stop = stopsHere(hit.game);
    menu.knows = true;
    closeMenu();
    if (stop) {
      stopGame();
    } else {
      playGame(hit.game.id); // nothing changes if that is out already
    }
  }
}
