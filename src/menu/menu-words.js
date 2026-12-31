// What the menu says: in the caption, and to a screen reader.

import { game } from '../state.js';
import { firstName } from '../owl/links.js';
import { menu, stamps } from './state.js';
import { isController } from '../input/hands.js';
import { gameOf, STAMPED } from './games.js';
import { menuSign } from './sign-tree.js';
import { caption } from '../caption.js';
import { focusKey } from '../page/speech.js';

const HELP_AFTER = 7; // seconds without looking at a sign, until it says again how to choose one
export const INVITATION = 'What shall we play?';

// The signs always keep their names. What choosing the game that is being played does: it stops, or for things that stay
// out until their Done sign is pressed, the menu only closes and they come out again
export const stopsHere = x => x.id === game.activity && !x.stays;
export const stopText = (x, first) => x.stop?.(first) ?? first + ' comes back to the nest.';

// What the Menu sign does while the menu is open
export function closeText(first) {
  const x = gameOf(game.activity);
  return (
    'Close the menu and ' + (x ? 'continue ' + (x.goOn?.(first) ?? 'playing ' + x.title) : 'return to ' + first) + '.'
  );
}

// how to press something, in the words for what this player holds
export const howToPress = (hs, touch) => {
  const ctrl = hs.some(isController);
  return {
    pick:
      touch && !game.pointing
        ? 'Tap a sign.'
        : game.pointing
          ? 'Look at a sign and pinch.'
          : ctrl
            ? 'Touch a sign, or point at it and squeeze the trigger.'
            : 'Touch a sign, or point at it and pinch.',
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

// How many stamps there are. Now and then, and when only one is missing, what they are for
function stampsText() {
  const got = stamps.size;
  const of = STAMPED.length;
  if (got >= of) return 'Choose any game you like.';
  if (got === of - 1 || menu.visit % 3 === 0) return 'Collect all seven stamps to earn a crown!';
  return got ? got + ' of ' + of + ' stamps collected.' : 'Each new game earns a stamp.';
}

// What to say about stamps that nobody has seen yet, or null. The first menu has enough to say already, and those are
// from before there was one
function stampNews(first) {
  const fresh = [...stamps].filter(x => !menu.inked.has(x));
  if (!fresh.length) return null;
  const { size } = stamps;
  if (size === STAMPED.length) {
    return { title: 'Every stamp!', text: first + ' earned a crown. Try it on in Dress up!', seconds: 2.6 };
  }
  if (!menu.knows) return null;
  return {
    title: fresh.length > 1 ? fresh.length + ' new stamps!' : gameOf(fresh[0]).title + ' complete!',
    text: "You've collected " + size + ' of ' + STAMPED.length + ' stamps.',
  };
}

// The menu opens: what there is to say this time. A screen reader gets all of it at once, and then not again
export function greetInMenu() {
  if (menu.knows) menu.visit++;
  menu.tell = stampNews(firstName());
  const news = menu.tell && menu.tell.title + ' ' + menu.tell.text;
  menu.hello = news ?? (menu.knows ? stampsText() : 'Choose a game.');
}

// This caption stays while the menu is open.
const say = (title, text, step = null) => {
  menu.saying = true;
  caption(title, text, 5, 5, step);
  menu.saying = false;
};

// In the order of what matters most. away: the player has turned away from the menu. News is there from the first
// moment, before the stamp comes down on its sign, or the usual question would flash by first
export function sayMenu({ away, hs, touch }) {
  const first = firstName();
  const { hello } = menu;
  const news = menu.news ?? menu.tell;
  if (menu.page === 'sure') {
    say('Hatch another owl?', "You'll say goodbye to " + first + ' and start with a new egg.');
  } else if (away) {
    say('This way!', 'Follow the sparkles back to the nest to choose.');
  } else if (menu.over) {
    saySign(menu.over, first, focusKey() && { id: 'sign', hello });
  } else if (news) {
    say(news.title, news.text, { id: 'menu', hello });
  } else if (!menu.knows || menu.rest > HELP_AFTER) {
    say(INVITATION, howToPress(hs, touch).pick, { id: 'menu', how: true, hello });
  } else {
    say(INVITATION, stampsText(), { id: 'menu', hello });
  }
}

function saySign(b, first, step) {
  const x = b.game;
  if (b === menuSign) say('Menu', closeText(first), step);
  else if (stopsHere(x)) say('Stop playing?', stopText(x, first), step);
  else say(b.title, x.about(first), step);
}
