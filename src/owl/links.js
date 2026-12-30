// Whose egg is this? Every owl has a code in the address of the page.

import { NAMES_A, NAMES_B, OWL_COLORS } from '../settings.js';
import { game } from '../state.js';

// Every owl has a code in the page's address, such as ?owl=K7RFX. It stands for the owl's color, name and favorite hat,
// so the same address always brings back the same owl. Nothing is saved anywhere. The code leaves out vowels and
// look-alikes such as 0 and O, so it can be written down.

// Hats that can be an owl's favorite, by their number in the code. Add new ones at the end (8 at most). The party hat
// is there twice, because the code K7RFX has always stood for an owl that likes it best.
export const FAVORITES = ['party hat', 'top hat', 'flower crown', 'wizard hat', "chef's hat", 'party hat', 'sun hat'];
const LETTERS = '23456789BCDFGHJKLMNPQRSTVWXZ';
const ROOM = 2 ** 24;

// mixed up, so owls with similar codes are nothing alike
const MIX = 10368889;
const UNMIX = 11764425;
const SHIFT = 7654321;
export const thisOwl = { code: '', color: 0, hat: 0, first: 0, last: 0 };

// met: the owls raised since the page was opened, as code -> name
export const owlsMet = new Map();

export const nameOf = w => NAMES_A[w.first % NAMES_A.length] + ' ' + NAMES_B[w.last % NAMES_B.length];

export function encode(w) {
  let n = ((w.color + 16 * (w.hat + 8 * (w.first + 256 * w.last))) * MIX + SHIFT) % ROOM;
  let code = '';
  for (let i = 0; i < 5; i++) {
    code = LETTERS[n % 28] + code;
    n = Math.floor(n / 28);
  }
  return code;
}

// the owl behind a code, or null if there is no such code
export function decode(code) {
  let n = 0;
  for (const c of code) {
    const d = LETTERS.indexOf(c);
    if (d < 0) return null;
    n = n * 28 + d;
  }
  if (code.length !== 5 || n >= ROOM) return null;
  n = (((n - SHIFT + ROOM) % ROOM) * UNMIX) % ROOM;
  return {
    code,
    color: n % 16,
    hat: Math.floor(n / 16) % 8,
    first: Math.floor(n / 128) % 256,
    last: Math.floor(n / 32768),
  };
}

let colorDeck = []; // shuffled, so no color repeats until all have been seen

export function newOwl() {
  // not the color of the owl before, if there was one
  if (!colorDeck.length) {
    colorDeck = OWL_COLORS.map((c, i) => [Math.random(), i])
      .sort((a, b) => a[0] - b[0])
      .map(c => c[1]);
    if (thisOwl.code && colorDeck.length > 1 && colorDeck[0] === thisOwl.color % OWL_COLORS.length)
      colorDeck.push(colorDeck.shift());
  }
  const any = a => Math.floor(Math.random() * a.length);
  const choice = [...new Set(FAVORITES)];
  const hat = FAVORITES.indexOf(choice[any(choice)]);
  Object.assign(thisOwl, { color: colorDeck.shift(), hat, first: any(NAMES_A), last: any(NAMES_B) });
  thisOwl.code = encode(thisOwl);
  game.returning = false;
  const others = location.search
    .slice(1)
    .split('&')
    .filter(x => x && !/^owl=/i.test(x)); // such as ?fps
  try {
    history.replaceState({ egg: true }, '', '?' + [...others, 'owl=' + thisOwl.code].join('&') + location.hash);
  } catch {
    /* the address stays as it is, for example inside another page */
  }
}

{
  const owl = decode((new URLSearchParams(location.search).get('owl') ?? '').trim().toUpperCase());

  // reloading the page is not coming back
  if (owl) {
    Object.assign(thisOwl, owl);
    game.returning = !history.state?.egg;
  } else {
    newOwl();
  }
}

// the first name of the owl that is here now
export const firstName = () => game.owlName.split(' ')[0];

// from the first landing on, and before that only for an owl that the player has met or skips ahead to
export const nameKnown = () => game.named || game.returning || game.skipping || game.grown;
