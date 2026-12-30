// What the sign says during Cozy Nest.

import { game } from '../state.js';
import { firstName } from '../owl/links.js';
import { layerOf, nest, NEST_LAYERS, nestInWords, nestIsPlain, NONE, nowIn } from '../world/nest-catalog.js';
import { heldOffer } from '../world/nest-offers.js';
import { SIGN_AT } from '../menu/state.js';
import { hands } from '../input/hands.js';
import { helpSign, noneSign, plainSign } from '../menu/nest-signs.js';
import { doneButton } from '../menu/done-sign.js';
import { caption } from '../caption.js';
import { guide } from './guide.js';
import { cozy, helpIsOffered, nestSignsOut, owlHelps } from './cozy-nest.js';

const lower = s => s[0].toLowerCase() + s.slice(1);

// 'Curled vines added to the rim.', and what the owl did with it
const addedWords = first =>
  cozy.added?.made === NONE
    ? ['The nest has no ' + layerOf(cozy.added.layer).word + ' now.', NONE.adds(first)]
    : cozy.added
      ? [cozy.added.made.title + ' added ' + layerOf(cozy.added.layer).where + '.', cozy.added.made.adds(first)]
      : ['', ''];

export function settledWords() {
  const first = firstName();
  return [
    'Home sweet home',
    first + (nestIsPlain() ? ' settles into its plain little nest.' : ' settles into the nest you made together.'),
    { id: 'nest-settled', nest: nestInWords() || 'its plain little nest', added: addedWords(first).join(' ').trim() },
  ];
}

export function sayNest(frame) {
  const first = firstName();
  const done = NEST_LAYERS.filter(l => nest[l.id]).length;
  if (cozy.phase === 'settle') {
    const [title, text, step] = settledWords();
    caption(title, text, 3, 3, step);
  } else if (cozy.phase === 'edit') sayEdit(frame, first);
  else sayChoose(frame, first, cozy.editing ? -1 : done);
}

function sayEdit({ touch, ctrl }, first) {
  if (plainSign.hot && nestSignsOut().includes(plainSign)) {
    if (nestIsPlain()) caption('Put it back?', 'The nest will be as it was before.', -1, 3);
    else caption('Plain nest?', 'This takes everything out. You can still put it back.', -1, 3);
    return;
  }
  if (doneButton.hot && nestSignsOut().includes(doneButton)) {
    caption('Done?', 'The nest stays the way it is.', -1, 3);
    return;
  }
  const how =
    touch && !game.pointing
      ? 'Tap one.'
      : game.pointing
        ? 'Look at one and pinch.'
        : ctrl
          ? 'Touch one, or point and squeeze.'
          : 'Touch one, or point and pinch.';
  caption('Cozy Nest', 'What would you like to change? ' + how, -1, 3, {
    id: 'nest-edit',
    added: addedWords(first).join(' ').trim(),
  });
}

// the material that somebody points at
const pointedAt = () => hands.map(h => h.target?.t.x).find(x => x?.material);

function sayChoose({ touch, ctrl }, first, dots) {
  const layer = layerOf(cozy.layer);
  const flat = touch && !game.pointing;
  const held = heldOffer();
  const at = held ?? pointedAt();
  const names = layer.materials.map(m => lower(m.title));
  const step = {
    id: 'nest-choose',
    layer,
    step: cozy.editing ? 0 : NEST_LAYERS.indexOf(layer) + 1,
    names: names.slice(0, 2).join(', ') + ' or ' + names[2],
    added: addedWords(first).join(' ').trim() || (cozy.shown && !nest.rim ? first + ' tucks in a twig.' : ''),
    busy: cozy.demo !== null || !!at,
    tucked: tucked(first),
    now: cozy.editing ? lower(nowIn(layer.id).title) : '',
    at: at && { title: at.material.title, held: !!held, now: nest[layer.id] === at.id },
  };
  const say = (title, text) => caption(title, text, dots, 3, step);
  if (held) {
    say('Bring it to the nest', 'Move the ' + held.material.short + ' ' + layer.toward + '.');
  } else if (noneSign.hot && nestSignsOut().includes(noneSign)) {
    say(noneSign.title + '?', 'Leave the nest without ' + layer.word + '.');
  } else if (at) {
    say(at.material.title, atWords(at, { flat, ctrl, first }));
  } else if (cozy.helped) {
    say('Let the owl help', 'Choose a material. ' + first + ' will put it in place.');
  } else if (cozy.misses > 1 && helpIsOffered() && !nest.assisted) {
    guide(SIGN_AT.clone().setX(-SIGN_AT.x), 1.35);
    say(layer.title, 'Take your time. Or choose "' + helpSign.title + '", and ' + first + ' will put it in place.');
  } else if (cozy.demo !== null) {
    say('Cozy Nest', 'Make a nest with ' + first + '.');
  } else {
    say(tucked(first) ? 'Cozy Nest' : layer.title, chooseWords(layer, { flat, ctrl, first }));
  }
}

// how to take the one that stands out
function atWords(x, { flat, ctrl, first }) {
  const now = nest[x.layer] === x.id ? 'This is in the nest now. ' : '';
  if (flat) return now + 'Tap to add it, or drag it to the nest.';
  const act = ctrl ? 'Squeeze' : 'Pinch';
  return now + (owlHelps() ? act + ', and ' + first + ' will put it in place.' : act + ' and hold to pick it up.');
}

// right after its first twig
const tucked = first =>
  cozy.shown && !nest.rim && cozy.demo === null && cozy.t < 10 && !cozy.misses
    ? first + ' tucked in a twig. What would you add?'
    : '';

function chooseWords(layer, { flat, ctrl, first }) {
  const how = flat
    ? 'Tap one to add it.'
    : game.pointing
      ? 'Look at one and pinch.'
      : 'Reach for one, or point and ' + (ctrl ? 'squeeze.' : 'pinch.');
  const now = cozy.editing ? 'Now: ' + lower(nowIn(layer.id).title) + '.' : '';
  const news = flat ? tucked(first) : tucked(first).split('. ')[0] + '.';
  return (now || (tucked(first) ? news : layer.ask(first))) + ' ' + how;
}
