// The settings of the page, its keys, and switching between page and headset.

import { game, page } from '../state.js';
import { fitPicture, onPage } from '../scene.js';
import { menu } from '../menu/state.js';
import { masterVolume, startAudio } from '../sound.js';
import { pilotOff } from '../input/pilot.js';
import { dropPress } from '../input/mouse.js';
import { forgetCaption } from '../caption.js';
import { resumeGame } from '../headset/leaving.js';
import { buttonBox, byId, noteLine } from './elements.js';
import { setLead, speech, usingButtons } from './speech.js';
import { buttonsReached, drawButtons, layOutButtons, showButtons } from './buttons.js';

export function setPagePlay(on) {
  page.play = on;
  document.documentElement.style.backgroundColor = '';
  speech.dim = 0;
  page.halted = false;
  showSettings();
  pilotOff();
  dropPress();
  document.documentElement.classList.toggle('play', on);
  document.documentElement.classList.toggle('start', !on);
  byId('play').hidden = !on;
  byId('here').hidden = on || !game.headsetMode;
  noteLine.hidden = false;
  forgetCaption();
  if (on) {
    byId('live').textContent = '';
    byId('stage').setAttribute('role', 'img');
    drawButtons();
  } else {
    byId('stage').removeAttribute('role');
    byId('stage').removeAttribute('aria-label');
  }
  speech.look = 0;
  layOutButtons();
  fitPicture();
}

byId('here').onclick = () => {
  byId('trouble').textContent = '';
  if (game.paused) resumeGame();
  setPagePlay(true);
  byId('title').focus();
};

export const showSettings = () => {
  byId('sound').textContent = 'Sound: ' + (page.sound ? 'on' : 'off');
  byId('show').textContent = 'Show buttons: ' + (page.show ? 'on' : 'off');
  byId('list').textContent = 'Buttons in a list: ' + (page.list ? 'on' : 'off');
  byId('calm').textContent = 'Calm motion: ' + (page.calm ? 'on' : 'off');
  byId('pause').textContent = page.halted ? 'Resume the game' : 'Pause the game';
  buttonBox.inert = page.halted;
};

byId('sound').onclick = () => {
  page.sound = !page.sound;
  startAudio();
  if (masterVolume) masterVolume.gain.value = page.sound ? 1 : 0;
  showSettings();
};

byId('show').onclick = () => showButtons(!page.show, 'player');

byId('list').onclick = () => {
  page.list = !page.list;
  showSettings();
  layOutButtons();
};

byId('calm').onclick = () => {
  page.calm = !page.calm;
  showSettings();
};

byId('pause').onclick = () => {
  page.halted = !page.halted;
  dropPress();
  showSettings();
};

addEventListener('keydown', e => {
  if (usingButtons()) setLead('keys');

  // a key that is held down presses once
  if (onPage() && e.repeat && (e.key === 'Enter' || e.key === ' ') && buttonBox.contains(e.target)) e.preventDefault();

  // bare: without the label next to the outline, in case it covers something
  if (e.key === 'Escape' && onPage() && page.play && !page.halted) {
    if (menu.open) {
      menu.asked = page.back = true;
    } else {
      buttonBox.classList.add('bare');
    }
  }
});

// a click moves the focus too, but that isn't the keyboard
buttonBox.addEventListener('focusin', e => {
  buttonBox.classList.remove('bare');
  if (e.target.matches(':focus-visible')) setLead('keys');
  buttonsReached();
});

const mouseWas = { x: null, y: 0 }; // where the mouse was when it last counted

addEventListener(
  'pointerdown',
  e => {
    setLead('pointer');
    mouseWas.x = e.clientX;
    mouseWas.y = e.clientY;
  },
  true,
);

// more than a bump against the table
addEventListener(
  'pointermove',
  e => {
    if (page.lead === 'keys' && mouseWas.x !== null && Math.hypot(e.clientX - mouseWas.x, e.clientY - mouseWas.y) < 4) {
      return;
    }
    if (mouseWas.x !== null) setLead('pointer');
    mouseWas.x = e.clientX;
    mouseWas.y = e.clientY;
  },
  true,
);
