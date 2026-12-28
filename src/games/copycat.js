// Copycat: first the owl copies the player, then the player repeats what the owl does, one more move every round.

import * as THREE from 'three';
import { COPIES } from '../settings.js';
import { game } from '../state.js';
import { clamp, pick, shuffled, smooth, vec } from '../helpers.js';
import { camera, renderer, root } from '../scene.js';
import { firstName } from '../owl/links.js';
import { headAt, owl } from '../owl/state.js';
import { burst, GOLD } from '../world/sparks.js';
import { menu } from '../menu/state.js';
import { hands, hasBareHands, hasTrackedHands, headDir, headPos, MOUSE } from '../input/hands.js';
import { sfx } from '../sound.js';
import { nearestHand, perchOn } from '../input/palm.js';
import { caption } from '../caption.js';
import { addStamp } from '../menu/menu.js';
import { finishGame, setStage } from './play.js';
import { guide } from './guide.js';

// the moves, and the note that goes with each. left and right are the player's
const MOVE_NOTES = { left: 0, right: 2, raise: 3, up: 5 };
export const MOVE_WORDS = { left: 'left', right: 'right', up: 'up', raise: 'raise a wing' };

export const copycat = {
  // then swap, and for each round: show, turn (together after two misses), good. At the end: trick, perch
  phase: 'intro',
  t: 0, // seconds in this phase
  n: 0, // moves done so far
  round: 0,
  seq: [], // the moves
  misses: 0,
  on: {}, // seconds each move has been held
  ready: false, // the player has a level head and lowered hands, so the next move counts
  last: null, // the last move that was right
  flip: null, // true for a player who tilts to the owl's left instead of mirroring it
  side: 1, // which hand the player raised
  idle: 0, // seconds without the right move
  until: 0, // when the owl stops holding its pose
  count: 0, // moves the owl has copied in the intro
  held: 0,
};

const setCopyPhase = phase => Object.assign(copycat, { phase, t: 0, n: 0, idle: 0, held: 0, ready: false, last: null });

// no hands to raise on a phone or with a mouse
const possibleMoves = () =>
  (renderer.xr.isPresenting && !hasTrackedHands()) || !renderer.xr.isPresenting
    ? ['left', 'right', 'up']
    : ['left', 'right', 'up', 'raise'];

// the owl does it, with its note
function mimeMove(move, side = 1) {
  Object.assign(owl.mime, {
    tilt: move === 'left' ? 1 : move === 'right' ? -1 : 0,
    up: move === 'up' ? 1 : 0,
    wing: move === 'raise' ? side : 0,
  });
  if (move) {
    copycat.until = game.clock + 0.75;
    sfx.chime(MOVE_NOTES[move]);
  }
}

export function stopMime() {
  Object.assign(owl.mime, { on: false, tilt: 0, up: 0, wing: 0, spin: 0 });
}

export function startCopycat() {
  setStage('copy');
  const all = possibleMoves();
  const seq = shuffled(all).slice(0, 3);

  // never the same move twice in a row
  while (seq.length < COPIES) seq.push(pick(all.filter(m => m !== seq.at(-1))));
  Object.assign(copycat, { seq, round: 0, misses: 0, on: {}, flip: null, count: 0, shown: null });
  setCopyPhase('intro');
}

// which moves the player is making right now
function readPlayerMoves(dt, hs) {
  // easier to keep up than to start, so it doesn't flicker
  const was = m => (copycat.on[m] ? 0.75 : 1);
  const is = {};
  const M = hands[MOUSE];
  if (renderer.xr.isPresenting) {
    const right = vec(1, 0, 0).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()));
    const roll = Math.asin(clamp(right.y, -1, 1));
    const pitch = Math.asin(clamp(headDir.y, -1, 1));
    is.left = roll > 0.24 * was('left');
    is.right = roll < -0.24 * was('right');
    is.up = pitch > 0.33 * was('up');
    right.applyAxisAngle(vec(0, 1, 0), -root.rotation.y);
    const up = hs.find(h => !h.flat && h.sure > 0.2 && h.pos.y > headPos.y - 0.2 / was('raise'));
    is.raise = !!up;
    if (up) copycat.side = up.pos.clone().sub(headPos).dot(right) >= 0 ? 1 : -1;
    if (copycat.flip) [is.left, is.right] = [is.right, is.left];
  } else {
    const on = M.active && M.pinch && !M.hot && !M.done;
    is.up = on && M.pos.y > 0.27;
    is.left = on && !is.up && M.pos.x < -0.06;
    is.right = on && !is.up && M.pos.x > 0.06;
  }
  for (const m in MOVE_NOTES) copycat.on[m] = is[m] ? (copycat.on[m] ?? 0) + dt : 0;
}

// is the player making this move? s: for how many seconds at least
const does = (m, s = renderer.xr.isPresenting ? 0.12 : 0) => copycat.on[m] > s;

function miss() {
  copycat.misses++;
  mimeMove(null);
  sfx.coo();
  setCopyPhase(copycat.misses > 1 ? 'together' : 'show');
}

const COPY_PHASES = { intro, swap, show, turn, together, good, trick, perch };

export function playCopycat(frame) {
  const { dt, hs } = frame;
  const c = copycat;
  owl.mime.on = owl.still = c.phase !== 'perch';
  owl.target.set(0, 0, 0);
  if (menu.open) {
    mimeMove(null);
    if (['show', 'turn', 'together'].includes(c.phase)) setCopyPhase('show');
    return;
  }
  c.t += dt;
  readPlayerMoves(dt, hs);
  if (game.clock > c.until && c.phase !== 'intro') mimeMove(null);
  const list = c.seq.slice(0, c.round + 1); // the moves of this round
  COPY_PHASES[c.phase]({ ...frame, c, list, len: list.length, xr: renderer.xr.isPresenting });
}

// the owl copies the player, so they find out what the moves are
function intro({ c, xr }) {
  caption(
    'Copycat',
    (!xr
      ? 'Tap to the left, to the right or above. '
      : possibleMoves().length > 3
        ? 'Tilt your head, look up or raise a hand. '
        : 'Tilt your head to one side, or look up. ') +
      firstName() +
      ' copies you!',
    5,
    5,
    { id: 'copy' },
  );
  const now =
    possibleMoves()
      .filter(m => does(m))
      .sort((a, b) => c.on[a] - c.on[b])[0] ?? null; // the newest one
  if (now ? now !== c.shown : c.shown && game.clock > c.until) {
    if (now) c.count++;
    mimeMove(now, c.side);
    c.shown = now;
  }
  if ((c.count > 2 && !now && c.t > 5 && game.clock > c.until + 1.3) || c.t > 20) {
    mimeMove(null);
    sfx.hoot();
    setCopyPhase('swap');
  }
}

function swap() {
  caption('Now copy ' + firstName() + '!', 'Watch closely, then do the same.', 5);
  if (copycat.t > 2.8) setCopyPhase('show');
}

function show({ c, list, len }) {
  const round = 'Round ' + (c.round + 1) + ' of ' + COPIES;
  const i = Math.floor((c.t - 1) / 1.25);
  caption(
    c.misses ? 'Almost!' : round,
    c.misses ? 'Watch once more.' : 'Watch ' + firstName() + '.',
    clamp(i, 0, len),
    len,
    { id: 'watch', moves: list, shown: c.n },
  );
  if (i >= c.n && c.n < len) {
    mimeMove(list[c.n++]);
  } else if (i >= len) {
    setCopyPhase('turn');
  }
}

function turn({ dt, c, list, len, xr }) {
  caption('Your turn!', len > 1 ? 'Do the same ' + len + ' moves.' : 'Do the same.', c.n, len, {
    id: 'repeat',
    moves: list,
    done: c.n,
  });
  c.idle += dt;
  const want = list[c.n];
  const other = { left: 'right', right: 'left' }[want];
  if (!Object.values(c.on).some(Boolean)) c.ready = true;

  // starts from a level head and lowered hands
  if (!c.ready) {
    if (c.idle > 8 && !xr) c.idle = 0;
    if (c.idle > 8) miss();
    return;
  }

  // the first tilt decides which way is left
  if (other && c.flip === null && (does(want) || does(other))) {
    c.flip = does(other);
    if (c.flip) [c.on.left, c.on.right] = [c.on.right, c.on.left];
  }
  if (does(want)) {
    mimeMove(want, c.side);
    c.last = want;
    c.idle = 0;
    if (++c.n === len) {
      setCopyPhase('good');
      owl.hop = 0.8;
      burst(headAt(), 14 + 6 * c.round, GOLD, 0.25);
      setTimeout(() => sfx.hoot(0.8), 500);
    }
  } else if (possibleMoves().some(m => m !== want && m !== c.last && does(m, xr ? 0.6 : 0)) || (c.idle > 8 && xr)) {
    // a wrong move only counts when it is held
    miss();
  }
}

// after two misses they do it at the same time, and that counts
function together({ dt, c, list, len }) {
  caption('Together!', 'Do it along with ' + firstName() + '.', c.n, len, { id: 'together', moves: list });
  if (c.t < 1.2) return;
  const want = list[c.n];
  if (!c.held) mimeMove(want, c.side);
  c.held += dt;
  if (c.held < 2.8 && !(does(want) && c.held > 0.7)) {
    c.until = game.clock + 0.1;
  } else if (c.idle === 0) {
    c.idle = c.held;
  }
  if (c.idle && c.held > c.idle + 0.45) {
    c.held = c.idle = 0;
    if (++c.n === len) {
      setCopyPhase('good');
      owl.hop = 0.8;
      burst(headAt(), 14, GOLD, 0.25);
    }
  }
}

function good({ c, len }) {
  caption(
    ['Yes!', "That's it!", 'Well done!', 'Amazing!', 'All five!'][c.round] ?? 'Yes!',
    c.misses > 1 ? 'Good teamwork.' : c.round + 1 < COPIES ? 'One more move this time.' : 'What a memory!',
    len,
    len,
  );
  if (c.t > 1.7) {
    c.misses = 0;
    if (++c.round < COPIES) {
      setCopyPhase('show');
    } else {
      c.round = COPIES - 1;
      addStamp('copy');
      setCopyPhase('trick');
    }
  }
}

// real owls can do this
function trick({ c }) {
  caption("Don't copy this one!", 'Owls can turn their heads almost all the way around.', 5);
  owl.mime.spin = 4.5 * (smooth(c.t, 1, 2.6) - smooth(c.t, 3.4, 4.8));
  if (c.t > 5.2) {
    owl.mime.spin = 0;
    setCopyPhase('perch');
  }
}

function perch({ dt, hs, touch, c }) {
  const h = nearestHand(hs, true, 6, c.t);
  const landed = h && owl.pos.distanceTo(h.seat) < 0.1;
  caption(
    'You did it!',
    landed
      ? firstName() + ' had so much fun.'
      : touch
        ? 'Press and hold in open space. The owl will come to you.'
        : hasBareHands()
          ? 'Hold out your hand, palm up. The owl will come to you.'
          : 'Hold out your hand. The owl will come to you.',
    5,
    5,
    landed ? null : { id: 'hand' },
  );
  if (h) {
    owl.target.copy(perchOn(h));
  } else {
    guide(vec(0.16, 0.08, 0.16), 1.1);
  }
  if (landed) {
    if (!c.held) sfx.hoot();
    c.held += dt;
  }

  // 15 s: nobody gets stuck here
  if (c.held > 2 || c.t > 15) {
    finishGame('What a memory!', 'You copied every move.');
    if (landed) {
      game.buddy = h;
      game.sat = 1;
      game.satHeight = h.pos.y;
      game.armed = false;
    }
  }
}
