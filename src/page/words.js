// What the captions say on the page.

import { nameKnown } from '../owl/links.js';
import { SPOTS } from '../world/night-window.js';
import { INVITATION } from '../menu/menu-words.js';
import { seek } from '../games/hide-and-seek.js';
import { MOVE_WORDS } from '../games/copycat.js';
import { hunt } from '../games/night-hunt.js';

// of trees and SPOTS
export const TREE_NAMES = ['on the left', 'on the right', 'in the middle', 'on the far left', 'on the far right'];

export const SPOT_NAMES = [
  'close by, on the left',
  'close by, on the right',
  'straight ahead',
  'far away, on the left',
  'far away, on the right',
];

const sideOf = i => ['on the left', 'on the right', null, 'on the left', 'on the right'][i];
export const hidingTree = () => seek.order[seek.round];
export const rustlingSpot = () => SPOTS.indexOf(hunt.spots[hunt.round]);

const listMoves = moves => moves.map(m => MOVE_WORDS[m]).join(', ');

export const PAGE_WORDS = {
  start: { buttons: 'Press Begin, or click the picture.', mouse: 'Tap anywhere to begin.' },
  skip: { buttons: 'Click here to skip ahead to a grown owl and all the games.' },
  egg: {
    title: 'A spotted egg',
    buttons: 'Something is inside. Warm the egg to find out what it is.',
    mouse: 'Something is inside. Tap the egg to warm it.',
  },
  warming: { title: 'A spotted egg', both: 'It feels you! The egg is getting warm.' },
  feed: {
    title: 'Feeding time!',
    buttons: v => 'Your owl is hungry. ' + v.left + (v.left === 1 ? ' grasshopper' : ' grasshoppers') + ' left.',
    mouse: 'Drag a grasshopper to your owl, or just tap it.',
  },
  bring: { title: 'Feeding time!', both: 'Bring the grasshopper to the owl.' },
  bell: { buttons: 'The bell calls your owl to you.' },
  hand: { buttons: (v, first) => 'Hold out your hand. ' + (nameKnown() ? first : 'The owl') + ' will come to you.' },
  named: { buttons: (v, first) => first + ' is sitting on your hand. Pet it, or let it fly when you are ready.' },
  star: {
    title: 'Hang stars',
    buttons: (v, first) => 'Hang a star for ' + first + ' to catch. ' + v.left + ' to go!',
    mouse: v => 'Tap open space to hang a star. ' + v.left + ' to go!',
  },
  hide: {
    both: v =>
      v.near
        ? 'Not that one. The hoot comes from the tree ' + TREE_NAMES[v.tree] + '.'
        : 'You hear a hoot ' + (sideOf(v.tree) ?? TREE_NAMES[v.tree]) + '. Which tree is it?',
  },
  rustle: {
    both: v =>
      'Something rustles ' +
      (v.near || !sideOf(v.spot) ? SPOT_NAMES[v.spot] + '.' : sideOf(v.spot) + '. Is it close by or far away?'),
  },
  copy: { buttons: (v, first) => 'Tilt left, tilt right or look up. ' + first + ' copies you!' },

  // all the moves in one go, or each would cut off the one before
  watch: {
    both: (v, first) => 'Watch ' + first + (v.shown ? ': ' + listMoves(v.moves.slice(0, v.shown)) : '') + '.',
    aloud: (v, first, title) => [title, 'Watch: ' + listMoves(v.moves) + '.'],
  },
  repeat: {
    both: v =>
      'Do the same' +
      (v.moves.length > 1 ? ' ' + v.moves.length + ' moves. ' + v.done + ' of ' + v.moves.length + ' done.' : '.'),
  },
  together: { both: (v, first) => 'Do it along with ' + first + ': ' + listMoves(v.moves) + '.' },
  // the sign says when it is asleep, but that isn't news to be read out
  choose: {
    buttons: (v, first) =>
      'Open the menu to choose a game. Or ring the bell to ' + (v.asleep ? 'wake ' : 'call ') + first + '.',
    aloud: (v, first) => [
      v.bored ? 'Something else?' : first + ' wants to play!',
      'Open the menu to choose a game. Or ring the bell to call ' + first + '.',
    ],
  },
  // how: it says how to choose. A screen reader hears about each visit once, whatever the caption says after that
  menu: { buttons: v => (v.how ? 'Choose a game.' : undefined), aloud: v => [INVITATION, v.hello] },

  // the button that has the focus says the rest itself
  sign: { aloud: v => [INVITATION, v.hello] },
  perched: { buttons: (v, first) => first + ' is sitting on your hand.' },
  gift: { buttons: (v, first) => first + ' is sitting on your hand with the mouse.' },
  back: { buttons: 'Hold out your hand, or toss the mouse again.' },
  fetch: { buttons: 'Where will you toss the toy mouse?' },
  toss: { buttons: 'Here it goes!' },
  again: { buttons: 'Toss the mouse again?' },

  // what was just added, what the owl did with it, and what comes next: in one go
  'nest-choose': {
    buttons: (v, first) =>
      v.busy
        ? undefined
        : v.now
          ? 'Now: ' + v.now + '. Choose a material to change it.'
          : (v.tucked || v.layer.ask(first)) + (v.tucked || v.step === 2 ? ' Choose a material to add it.' : ''),
    aloud: (v, first) => [
      v.step ? v.layer.title : v.layer.change,
      v.step
        ? (v.added ? v.added + ' ' : '') + 'Step ' + v.step + ' of 3. Choose ' + v.names + '.'
        : 'Now: ' + v.now + '. Choose ' + v.names + '.',
    ],
  },
  'nest-edit': {
    buttons: 'What would you like to change?',
    aloud: v => ['Cozy Nest', (v.added ? v.added + ' ' : '') + 'What would you like to change?'],
  },
  'nest-settled': {
    aloud: (v, first) => ['Home sweet home', (v.added ? v.added + ' ' : '') + first + ' is resting in ' + v.nest + '.'],
  },
};

// Returns [title, text, what a screen reader says]. seen: can the buttons be seen? click: is there a mouse?
export function pageWords(title, text, step, { first, seen, click }) {
  const w = PAGE_WORDS[step?.id] ?? {};
  const say = x => (typeof x === 'function' ? x(step, first, w.title ?? title) : x);
  title = w.title ?? title;
  text = say(w.both ?? (seen ? w.buttons : w.mouse)) ?? text;
  if (!seen && click) text = text.replace(/\bTap\b/g, 'Click').replace(/\btap\b/g, 'click');
  const [a, b] = say(w.aloud) ?? [title, text];
  return [title, text, a + (/[.!?]$/.test(a) ? ' ' : '. ') + b];
}
