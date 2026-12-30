// What the sign over the nest says between games.

import { game } from '../state.js';
import { vec } from '../helpers.js';
import { FAVORITES } from '../owl/links.js';
import { toy } from '../world/toy-mouse.js';
import { SIGN_AT } from '../menu/state.js';
import { hasBareHands } from '../input/hands.js';
import { gameOf } from '../menu/games.js';
import { doneButton } from '../menu/done-sign.js';
import { caption } from '../caption.js';
import { canPutAway } from './play.js';
import { guide } from './guide.js';
import { moves } from './owl-moves.js';

// pal is what freePlay() says is going on, now a hat that was just earned, carried the hat in somebody's hand, bored
// whether nothing has happened for a while, first the owl's first name, and the rest is the same as in games/update.js
export function sayWhatHappens(talk) {
  const { pal, now, first } = talk;
  if (pal === 'carry') sayCarry(talk);
  else if (doneButton.hot && canPutAway()) caption('Done?', gameOf(game.activity).away(first), 5);
  else if (pal === 'wow') sayWow(talk);
  else if (now && pal !== 'toy' && pal !== 'fetch') {
    caption('A new hat!', now.hat.prize.won(first) + (game.activity === 'dress' ? '' : ' Look in the menu.'), 5);
  } else if (FETCH_WORDS[pal]) FETCH_WORDS[pal](talk);
  else if (game.cheer) {
    caption(game.cheer.title, game.cheer.text, 5, 5, game.cheer.step);
  } else if (OWL_WORDS[pal]) OWL_WORDS[pal](talk);
  else sayWhatNext(talk);
}

const squeezeWord = ctrl => (ctrl ? 'Squeeze the trigger' : 'Pinch');

// for the first of its kind that a player takes
export const howToTake = (what, ctrl) =>
  'Reach for ' + what + ', or point and ' + (ctrl ? 'squeeze' : 'pinch') + ' to bring it to your hand.';

function sayCarry({ carried, first }) {
  caption(
    'Dress up',
    carried?.slot === 'neck'
      ? 'Bring the ' + carried.title + ' to ' + first + "'s neck."
      : 'Put the ' + (carried?.title ?? 'hat') + ' on ' + first + (carried?.slot === 'face' ? '.' : "'s head."),
    5,
  );
}

// what the owl thinks of the hat that it was just given
function sayWow({ first }) {
  if (game.tried.prize) {
    caption(...game.tried.prize.on(first), 5);
  } else if (game.tried === game.favorite) {
    caption('You found it!', 'The ' + game.tried.title + ' is ' + first + "'s favorite!", 5);
  } else {
    caption(
      game.tried.cheer,
      game.found
        ? first + ' likes it, but the ' + game.favorite.title + ' is still the favorite.'
        : !FAVORITES.includes(game.tried.title)
          ? 'Now, which hat is ' + first + "'s favorite?"
          : first + ' likes it, but it is not the favorite. Try another hat!',
      5,
    );
  }
}

const FETCH_WORDS = {
  toy({ touch }) {
    caption(
      'Play fetch',
      touch ? 'Drag the mouse where you like, then let go.' : 'Swing your arm and let go to toss the mouse!',
      5,
      5,
      { id: 'toss' },
    );
  },
  fetch({ first }) {
    caption('Fetch!', 'Go get it, ' + first + '!', 5);
  },
  offer({ ctrl }) {
    guide(toy.g.position, 0.8);
    caption('Take the mouse', squeezeWord(ctrl) + ' and hold to take it, then toss it.', 5);
  },
  back({ touch, first }) {
    caption(
      'Good fetch!',
      touch
        ? 'Press and hold in open space, or take the mouse from the owl.'
        : (hasBareHands() ? 'Hold out your hand, palm up. ' : 'Hold out your hand. ') +
            first +
            ' will bring it to you.',
      5,
      5,
      { id: 'back' },
    );
  },

  // no pinching with the palm up: in Wolvic, a pinch with the left palm toward the face leaves the headset view
  gift({ hs, touch, ctrl, first }) {
    caption(
      'Good fetch, ' + first + '!',
      touch
        ? 'Let go to send the owl back to the nest.'
        : !hasBareHands()
          ? squeezeWord(ctrl) + ' and hold to take the mouse, then toss it again.'
          : hs.length > 1
            ? 'Take the mouse with your other hand, or turn your hand over.'
            : 'Turn your hand over to send ' + first + ' home with it.',
      5,
      5,
      { id: 'gift' },
    );
  },
  keep({ touch, first }) {
    caption(
      'Again?',
      touch ? 'Drag the mouse to toss it again.' : 'Take the mouse from ' + first + ' to toss it again.',
      5,
      5,
      { id: 'again' },
    );
  },
};

const OWL_WORDS = {
  pet({ first }) {
    caption(first + ' likes that!', 'Gently does it.', 5);
  },
  perch({ hs, touch, ctrl, first }) {
    const squeeze = squeezeWord(ctrl);
    caption(
      first + ' likes you!',
      touch
        ? 'Let go to send it back to the nest.'
        : hs.length < 2
          ? (!game.buddy.src?.hand ? squeeze : game.buddy.lax ? 'Lower your hand' : 'Turn your hand over') +
            ' to send it home. Then reach out and pet it.'
          : game.sat < 6
            ? 'Try petting it with your other hand.'
            : (!game.buddy.src?.hand ? squeeze + ' or lower' : game.buddy.lax ? 'Lower' : 'Turn over or lower') +
              ' your hand to send it home.',
      5,
      5,
      { id: 'perched' },
    );
  },
  call({ touch, first }) {
    caption(
      first + ' heard you!',
      touch
        ? 'Press and hold in open space. The owl will come to you.'
        : hasBareHands()
          ? 'Hold out one hand with the palm up.'
          : 'Hold out one hand and keep it still.',
      5,
      5,
      { id: 'hand' },
    );
    if (!game.buddy && !game.activity) guide(vec(0.16, 0.08, 0.16), 1.1);
  },
};

function sayWhatNext({ bored, touch, ctrl, how, first }) {
  if (game.stageTime < 14 && !game.activity) {
    caption(
      game.owlName + '!',
      game.skipping
        ? 'Ready to play! Choose a game from the menu, or ring the bell to call your owl.'
        : 'All grown up, thanks to you. Now you can play games together!',
      5,
    );
  } else if (bored || !game.activity) {
    const { asleep } = moves;
    caption(
      asleep ? 'Shhh...' : bored ? 'Something else?' : first + ' wants to play!',
      (asleep ? first + ' is asleep. ' : '') +
        how.open +
        ' Or ring the bell to ' +
        (asleep ? 'wake ' : 'call ') +
        first +
        '.',
      5,
      5,
      { id: 'choose', asleep, bored },
    );
    if (!asleep) guide(SIGN_AT, 1.35);
  } else if (game.activity === 'dress') {
    caption(
      'Dress up',
      game.found
        ? 'Try on anything you like. The ' + game.favorite.title + ' is the favorite.'
        : touch || game.tried
          ? 'Put a hat on ' + first + '. Can you find the favorite?'
          : howToTake('a hat', ctrl),
      5,
    );
  } else {
    caption(
      'Fetch',
      touch
        ? 'Drag the toy mouse where you like, then let go.'
        : toy.fetched
          ? 'Grab the toy mouse, swing your arm and let go!'
          : howToTake('the toy mouse', ctrl),
      5,
      5,
      { id: 'fetch' },
    );
  }
}
