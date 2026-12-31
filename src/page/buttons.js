// The buttons over or under the picture.

import { game, page } from '../state.js';
import { smooth } from '../helpers.js';
import { fitPicture } from '../scene.js';
import { nest } from '../world/nest-catalog.js';
import { menu } from '../menu/state.js';
import { startAudio } from '../sound.js';
import { panel } from '../panel.js';
import { hunt } from '../games/night-hunt.js';
import { cozy } from '../games/cozy-nest.js';
import { visitor } from '../games/visitor.js';
import { buttonBox, byId, HAS_MOUSE, noteLine } from './elements.js';
import { describePicture, speech, usingButtons } from './speech.js';
import { possibleActions } from './actions.js';
import { placeButtons } from './places.js';
import { showSettings } from './settings.js';

export const buttons = new Map();

// where the focus goes when a button makes way for another. Otherwise: to the first one
const NEXT_FOCUS = {
  bell: ['hand'],
  hand: ['pet', 'home', 'bell'],
  home: ['bell'],
  close: ['menu'],
  keep: ['menu'],
  begin: ['warm'],
};

// in Cozy Nest: from a material back to the layer that was changed, and from there to what it is made of now
const nextInNest = had =>
  !/^nest-/.test(had)
    ? null
    : cozy.phase === 'edit'
      ? ['nest-change-' + cozy.layer]
      : cozy.phase === 'choose' && cozy.editing
        ? ['nest-' + cozy.layer + '-' + nest[cozy.layer]]
        : null;

export function drawButtons() {
  const list = possibleActions();
  const had = usingButtons() ? document.activeElement.dataset.key : null;
  byId('play').hidden = !!game.paused || !!game.trial;
  if (!list.length) {
    buttons.forEach(b => b.setAttribute('aria-disabled', 'true'));
    buttons.forEach(b => {
      b.act = null;
    });
    return;
  }
  const keys = new Set(list.map(a => a.key));
  for (const [key, b] of buttons) {
    if (!keys.has(key) && key !== had) {
      b.remove();
      buttons.delete(key);
    }
  }
  const old = had && !keys.has(had) ? buttons.get(had) : null;
  let before = buttonBox.firstChild;
  for (const a of list) {
    const b = buttons.get(a.key) ?? makePageButton(a.key);
    while (before && before === old) before = before.nextSibling;

    // buttons that are already in place aren't moved, or they would lose the focus
    if (b === before) {
      before = b.nextSibling;
    } else {
      buttonBox.insertBefore(b, before);
    }
    nameButton(b, a);
  }
  placeButtons();
  if (!menu.open && !menu.asked && !old) page.back = false;
  if (old) passFocusOn(old, had, keys, list[0].key);
}

function makePageButton(key) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.key = key;
  b.append(document.createElement('span'), document.createElement('small'));
  // a key that is held down chooses once, not again for every layer or for the question about a new egg
  b.onkeydown = e => {
    if (e.repeat && e.key === 'Enter' && /^(nest-|keep$|sure$)/.test(key)) e.preventDefault();
  };
  b.onclick = () => {
    if (!b.act || b.act.off || page.halted) return;
    startAudio();
    buttonsReached();
    b.act.run();
    speech.tick = 0;
  };
  buttons.set(key, b);
  return b;
}

// a: what it does, see page/actions.js
function nameButton(b, a) {
  const [label, more] = b.children;
  if (label.textContent !== a.label) label.textContent = a.label;
  if (more.textContent !== a.more) more.textContent = a.more;
  more.hidden = !a.more;
  b.act = a;
  if (a.opens !== null && b.getAttribute('aria-expanded') !== String(a.opens)) {
    b.setAttribute('aria-expanded', String(a.opens));
  }
  // what the light edge around its sign says
  if (b.hasAttribute('aria-current') !== a.now) {
    if (a.now) b.setAttribute('aria-current', 'true');
    else b.removeAttribute('aria-current');
  }
  if (b.getAttribute('aria-disabled') !== String(!!a.off)) b.setAttribute('aria-disabled', String(!!a.off));
}

// old: the button that had the focus and goes away now
function passFocusOn(old, had, keys, first) {
  const to = (page.back ? ['menu'] : (nextInNest(had) ?? NEXT_FOCUS[had] ?? [])).find(k => keys.has(k)) ?? first;
  buttons.get(to).focus({ preventScroll: false });
  old.remove();
  buttons.delete(had);
  page.back = false;
}

export function updatePage(gone) {
  panel.visible = false;
  if (!page.play) return;
  speech.tick -= gone;
  speech.look -= gone;
  speech.t += gone;
  speech.clear -= gone;
  speech.same -= gone;
  if (speech.tick <= 0) {
    speech.tick = 0.1;
    drawButtons();
    const about =
      ((page.lead === 'keys' || !menu.open) &&
        usingButtons() &&
        buttons.get(document.activeElement.dataset.key)?.act?.more) ||
      '';
    const said = byId('words').textContent;
    const more = said.includes(about) ? '' : about.startsWith(said) ? about.slice(said.length).trim() : about;
    if (byId('more').textContent !== more) byId('more').textContent = more;
  }
  placeButtons();

  // how to play: only at the start
  const begun = !['ready', 'warm'].includes(game.stage);
  if (noteLine.hidden !== begun) noteLine.hidden = begun;

  // at night the whole page gets darker with the picture
  const dim = Math.round(smooth(hunt.dark, 0, 1) * 20) / 20;
  if (dim !== speech.dim) {
    speech.dim = dim;
    document.documentElement.style.backgroundColor = dim
      ? 'rgb(' +
        [
          [39, 5],
          [48, 9],
          [79, 32],
        ]
          .map(([a, b]) => Math.round(a + (b - a) * 0.42 * dim))
          .join() +
        ')'
      : '';
  }
  if (speech.look <= 0) {
    speech.look = 1;
    const d = describePicture();
    if (byId('stage').getAttribute('aria-label') !== d) byId('stage').setAttribute('aria-label', d);
  }

  // a caption that is gone again at once isn't read out
  if (speech.waits !== speech.spoken && speech.t > 0.45) {
    speech.spoken = speech.waits;
    byId('live').textContent = speech.waits;
    speech.clear = 6;
  } else
    // the same words are on the page already
    if (speech.clear <= 0 && byId('live').textContent) {
      byId('live').textContent = '';
    } else if (speech.clear <= 0 && visitor.news) {
      // the first ladybug, when nothing else is being said
      byId('live').textContent = visitor.news;
      visitor.news = '';
      speech.clear = 6;
    }
}

// small windows, phones, magnified pages and high contrast: a list of buttons under the picture instead
const smallWindow = matchMedia('(max-width: 699px), (max-height: 479px), (forced-colors: active)');
// Players with a mouse or a finger don't need the buttons, so those stay out of sight. They are always there for a
// keyboard, a screen reader or voice control, and can be seen as soon as one of those is used.

// the buttons lie over the picture, or in a list under it
export function layOutButtons() {
  page.pic = page.play && !(page.show && (page.list || smallWindow.matches));
  document.documentElement.classList.toggle('pic', page.pic);
  document.documentElement.classList.toggle('shown', page.show);
  byId('list').hidden = smallWindow.matches || !page.show;
  for (const b of buttons.values()) {
    b.removeAttribute('style');
    b.className = '';
    delete b.dataset.at;
  }
  if (page.play) {
    noteLine.textContent =
      (!page.show
        ? HAS_MOUSE
          ? 'Playing with a keyboard? Press Tab. '
          : ''
        : page.pic
          ? 'Click the things in the picture, or use the Tab and Enter keys. '
          : 'You can also click and drag in the picture. ') + page.how;
    fitPicture();
    placeButtons();
  }
}

smallWindow.addEventListener('change', layOutButtons);

export function showButtons(on, by) {
  page.by = by;
  if (page.show === on) return;
  page.show = on;
  speech.same = 0.3;
  showSettings();
  layOutButtons();
}

// the mouse can't get to a button that is out of sight, so this is somebody who plays without one
export const buttonsReached = () => {
  if (page.play && !page.show && page.by !== 'player') showButtons(true, 'keys');
};

// high contrast: painted signs may be hard to read
const highContrast = matchMedia('(forced-colors: active)');

export const followContrast = () => {
  if (page.by !== 'player') showButtons(highContrast.matches, '');
};

highContrast.addEventListener('change', followContrast);
