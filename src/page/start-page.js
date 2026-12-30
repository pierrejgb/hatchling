// The start page.

import { game } from '../state.js';
import { firstName, nameKnown, nameOf, owlsMet, thisOwl } from '../owl/links.js';
import { reset } from '../games/play.js';
import { enterButton, noteLine, owlList, swapButton } from './elements.js';

export let atStart = true;

// on the start screen: says who is in the egg if the player can know, and gives the addresses of the owls raised so
// far. Offers to keep playing after leaving the headset view
export function greet() {
  if (game.headsetMode) {
    enterButton.textContent = game.paused
      ? 'Keep playing' + (nameKnown() || owlsMet.has(thisOwl.code) ? ' with ' + firstName() : '')
      : game.headsetMode === 'immersive-ar'
        ? 'Start in your room'
        : 'Start in headset';
    noteLine.textContent = game.paused?.barehanded
      ? 'Closed by accident? In some browsers, pinching with your left palm toward your face goes back. ' +
        'Turn that palm away when you pinch.'
      : 'Clear some space around you, then start.';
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
    owlList.append(
      game.returning && !owlsMet.has(thisOwl.code) && !game.paused
        ? 'Welcome back! ' + nameOf(thisOwl) + ' is waiting in this egg.'
        : 'Bookmark this page to visit ' + nameOf(thisOwl) + ' again.',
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
