// What a screen reader is told, and what the picture shows for people who can't see it.

import { FIRST_TREES, OWL_COLORS } from '../settings.js';
import { game, page } from '../state.js';
import { onPage } from '../scene.js';
import { firstName, nameKnown, thisOwl } from '../owl/links.js';
import { hats } from '../world/hats.js';
import { nestInWords } from '../world/nest-catalog.js';
import { menu } from '../menu/state.js';
import { hands, MOUSE } from '../input/hands.js';
import { trees } from '../world/trees.js';
import { pilot } from '../input/pilot.js';
import { inNest } from '../owl/attention.js';
import { seek } from '../games/hide-and-seek.js';
import { hunt } from '../games/night-hunt.js';
import { visitor } from '../games/visitor.js';
import { moves } from '../games/owl-moves.js';
import { buttonBox, byId } from './elements.js';

// What a screen reader is told
export const speech = {
  spoken: '', // the caption it was told last
  waits: '', // the newest caption
  t: 0, // seconds since that came up
  clear: 0, // seconds until the words are taken away again
  tick: 0, // seconds until the buttons are looked at again
  look: 0, // seconds until the picture is described again
  same: 0, // for a moment, new words say the same thing in another way and aren't read out
};

export const usingButtons = () => page.play && buttonBox.contains(document.activeElement);

export const setLead = by => {
  if (page.lead === by) return;
  page.lead = by;
  if (menu.open) speech.same = 0.15;
};

export const focusKey = () =>
  onPage() && page.lead === 'keys' && usingButtons() ? document.activeElement.dataset.key : null;
export const mouseParked = h => h === hands[MOUSE] && page.lead === 'keys' && onPage() && !pilot.now;

// of OWL_COLORS, for the description of the picture
const COLOR_NAMES = ['blue', 'teal', 'purple', 'rose', 'brown', 'silver'];

export function showWords(title, text, aloud) {
  byId('title').textContent = title;
  byId('words').textContent = text;
  if (aloud !== speech.waits) {
    speech.waits = aloud;
    speech.t = 0;
    if (speech.same > 0) speech.spoken = aloud;
  }
}

// the picture, for people who can't see it
export function describePicture() {
  if (game.stage === 'ready' || game.stage === 'warm') return 'A spotted egg in a nest on a tree stump.';
  const wearing = hats.filter(x => x.worn).map(x => (x.plural ? '' : 'a ') + x.title);
  const who_ = game.grown
    ? game.owlName + ', a grown owl'
    : nameKnown()
      ? firstName() + ', a young owl'
      : 'A young owl';
  const look =
    who_ +
    ' with ' +
    (COLOR_NAMES[thisOwl.color % OWL_COLORS.length] ?? 'colorful') +
    ' feathers' +
    (wearing.length ? ', wearing ' + wearing.join(' and ') : '');
  const made = nestInWords();
  if (moves.asleep) return look + ', asleep in ' + (made || 'its nest') + ' on a tree stump.';
  const about = visitor.here ? ' A ladybug is on the rim.' : '';
  return (
    look +
    (game.stage === 'hide' && seek.phase !== 'found'
      ? ', playing hide and seek among ' +
        ['one tree', 'two trees', 'three trees', 'four trees', 'five trees'][
          (game.grown ? trees.length : FIRST_TREES) - 1
        ] +
        '.'
      : hunt.phase
        ? ', beside a round window onto a moonlit meadow.'
        : game.buddy === hands[MOUSE] && game.sat
          ? ', sitting on your hand.'
          : made && inNest()
            ? ', in ' + made + ', on a tree stump.' + about
            : ', at its nest on a tree stump.' + (made ? ' It is ' + made + '.' : ''))
  );
}
