// The start page.

import { game, page } from '../state.js';
import { firstName, nameKnown, nameOf, owlsMet, thisOwl } from '../owl/links.js';
import { reset } from '../games/play.js';
import { enterButton, noteLine, owlList, swapButton } from './elements.js';

export let atStart = true;

// on the start screen: says who is in the egg if the player can know, and gives the addresses of the owls raised so
// far. Offers to keep playing after leaving the headset view
export function greet() {
  if (game.headsetMode) {
    enterButton.lastElementChild.textContent = game.paused
      ? 'Keep playing' + (nameKnown() || owlsMet.has(thisOwl.code) ? ' with ' + firstName() : '')
      : game.headsetMode === 'immersive-ar'
        ? 'Start in your room'
        : 'Start in headset';
    if (!page.play) {
      noteLine.textContent = game.paused?.barehanded
        ? 'Closed by accident? In some browsers, pinching with your left palm toward your face goes back. ' +
          'Turn that palm away when you pinch.'
        : '';
    }
  }
  atStart = game.stage === 'ready' || !!game.paused;
  const known = game.returning || owlsMet.has(thisOwl.code);
  const rest = [...owlsMet].filter(([code]) => code !== thisOwl.code);
  const link = ([code, name]) => {
    const a = document.createElement('a');
    a.href = '?owl=' + code;
    a.textContent = name;
    return a;
  };
  owlList.replaceChildren();
  owlList.hidden = !atStart || (!known && !rest.length);
  swapButton.hidden = !atStart || !(known || game.paused);
  if (known) {
    // the name stays on one line
    const name = document.createElement('b');
    name.textContent = nameOf(thisOwl);
    const waits = game.returning && !owlsMet.has(thisOwl.code) && !game.paused;
    owlList.append(
      waits ? 'Welcome back! ' : 'Bookmark this page to visit ',
      name,
      waits ? ' is waiting in this egg.' : ' again.',
    );
  }
  if (rest.length) {
    if (known) owlList.append(document.createElement('br'));
    owlList.append(known ? 'You also raised ' : 'You raised ');
    rest.forEach((r, i) => owlList.append(i ? ', ' : '', link(r)));
    owlList.append('.');
  }
}

swapButton.onclick = () => reset(true);
