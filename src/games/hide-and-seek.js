// Hide and seek: the owl hides in a tree and hoots, the player finds it by looking, and it flies to their hand.

import * as THREE from 'three';
import { FIRST_TREES, FOUND_PERCH_SECONDS, HIDDEN_SECONDS, HIDES, HIDES_AGAIN, HINT_SECONDS } from '../settings.js';
import { game, page } from '../state.js';
import { clamp, smooth, vec } from '../helpers.js';
import { camera, renderer } from '../scene.js';
import { firstName } from '../owl/links.js';
import { headAt, owl } from '../owl/state.js';
import { burst, GOLD } from '../world/sparks.js';
import { menu } from '../menu/state.js';
import { gaze, hasBareHands, headPos, headWorld } from '../input/hands.js';
import { sfx } from '../sound.js';
import { plantTrees, rustle, trees } from '../world/trees.js';
import { eyelids, eyelidState } from '../world/eyelids.js';
import { panel } from '../panel.js';
import { nearestHand, stayOn } from '../input/palm.js';
import { bringPanel, caption } from '../caption.js';
import { sitOn, sitsOn } from '../owl/on-hand.js';
import { addStamp } from '../menu/menu.js';
import { finishGame, setStage } from './play.js';
import { guide, leadWithSparkles } from './guide.js';
import { hidingTree } from '../page/words.js';

export const seek = { round: 0, order: [0, 1, 2], phase: 'grow', t: 0, look: 0, held: 0, hoot: 0, trail: null };

export const setSeekPhase = phase => {
  seek.phase = phase;
  seek.t = seek.look = seek.held = seek.hoot = 0;
  seek.trail = null;
};

export const endSeek = () => {
  trees.forEach(t => {
    t.sizeTo = 0;
  });
  owl.sizeTo = 1.4;
};

// three rounds the first time, more rounds and trees when it is chosen from the menu
export function startHide() {
  setStage('hide');
  page.asked = '';
  seek.round = 0;
  setSeekPhase('grow');
  plantTrees();
  owl.sizeTo = 1.4 * trees[0].k;

  // the first time every tree gets a turn, in a fixed order
  seek.order = Array.from({ length: Math.max(1, HIDES) }, (_, i) => i % FIRST_TREES);

  // never the same tree twice in a row
  if (game.grown) {
    for (seek.order = [Math.floor(Math.random() * trees.length)]; seek.order.length < HIDES_AGAIN;) {
      const t = Math.floor(Math.random() * trees.length);
      if (t !== seek.order.at(-1)) seek.order.push(t);
    }
  }
}

const SEEK_PHASES = { grow: growTrees, away: goAway, seek: search, found };

// One round. Every phase gets the frame (see games/update.js) and the round: xr (in the headset or on a phone in AR), k
// (how large the trees are), tree (where the owl hides), peek (where it peeks out), rounds, dots (for the caption)
export function playHideAndSeek(frame) {
  const k = trees[0].k;
  const tree = trees[seek.order[seek.round]];
  seek.t += frame.dt;
  const peek = tree.at.clone().addScaledVector(tree.dir, -0.02 * k);
  peek.y += tree.at.y > headPos.y ? 0.07 * k : 0;
  SEEK_PHASES[seek.phase]({
    ...frame,
    xr: renderer.xr.isPresenting,
    k,
    tree,
    peek,
    rounds: seek.order.length,
    dots: game.grown ? 5 : 4,
  });
}

function growTrees({ dots }) {
  caption('Hide and seek', firstName() + ' wants to play! Trees are growing around you.', dots);
  owl.target.set(0, 0, 0);
  if (seek.t > 2.8) setSeekPhase('away');
}

function goAway(round) {
  if (seek.round === 0 && !game.grown) {
    flyToTree(round);
  } else if (
    !menu.open &&
    (eyelidState.want || (seek.t <= round.dt && round.xr && !game.handheld && eyelidState.speed < 0.35))
  ) {
    hideUnseen(round);
  } else {
    vanish(round);
  }
}

// first time: just follow it with your eyes
function flyToTree({ tree, peek, dots }) {
  caption('Hide and seek', 'Watch ' + firstName() + '. Where is it going?', dots);
  owl.target.copy(peek);
  if (owl.pos.distanceTo(peek) < 0.08 || seek.t > 5) {
    rustle(tree);
    setSeekPhase('seek');
  }
}

// the player's eyes are closed for a moment
function hideUnseen({ k, peek, dots }) {
  eyelidState.want = seek.t < 1.7 ? 1 : 0.001;
  caption('No peeking!', 'It is hiding. Listen...', dots);

  // from above, so it doesn't give away the tree
  if (seek.t > 0.5 && owl.size) {
    owl.size = owl.sizeTo = 0;
    owl.pos.copy(peek);
    owl.pos.y -= 0.17 * k;
    owl.vel.set(0, 0, 0);
    sfx.flutter(headPos.clone().add(vec(0, 0.4, 0)));
  }
  if (seek.t > 2.1) {
    owl.sizeTo = 1.4 * k;
    owl.size = 0;
    setSeekPhase('seek');
  }
}

function vanish({ k, peek, dots }) {
  caption('Ready?', seek.round ? 'It is going to hide again...' : 'It is going to hide...', dots);
  owl.sizeTo = 1.4 * k;
  if (seek.t > 1.2) {
    burst(headAt(), 30, GOLD);
    sfx.chime(3);
    owl.size = 0;
    owl.pos.copy(peek);
    owl.pos.y -= 0.17 * k;
    owl.vel.set(0, 0, 0);
    setSeekPhase('seek');
  }
}

function search(round) {
  const { dt, clicked, xr, k, tree, peek } = round;
  // later rounds: at first it can only be heard
  const quiet = xr && !game.handheld && (seek.round || game.grown) ? HIDDEN_SECONDS : 0;
  const late = seek.t - quiet;
  const up = late < 0 ? 0 : clamp(Math.sin(late * 2 - 0.6) * 1.8 + 0.7, 0, 1);
  sayWhereToLook(round, late);
  owl.pos.copy(peek);
  owl.pos.y -= 0.17 * k * (1 - up * up * (3 - 2 * up));
  owl.target.copy(owl.pos);
  owl.vel.set(0, 0, 0);
  seek.hoot -= dt;
  if (seek.hoot <= 0) {
    seek.hoot = late < 0 ? 2.4 : 3.14;
    sfx.hoot(1.5);
    rustle(tree, late < 0 ? 0.35 : 1);
  }
  const spot = tree.at.clone().add(vec(0, 0.13 * k, 0));
  const seen = p => xr && !menu.open && gaze.angleTo(p.clone().sub(headPos)) < 0.24;
  const picked = p =>
    clicked.some(h => !h.hot && !h.done && new THREE.Ray(h.origin, h.dir).distanceToPoint(p) < 0.2 * k);
  seek.look = seen(spot) ? seek.look + dt : 0;
  trees.forEach(t => {
    if (t !== tree && t.sizeTo) {
      const p = t.at.clone().add(vec(0, 0.13 * k, 0));
      if (picked(p)) rustle(t);
    }
  });
  if (seek.t > 1 && (seek.look > (late < 0 ? 0.7 : 0.5) || picked(spot))) {
    burst(spot, 35, GOLD);
    sfx.win();
    owl.hop = 1;
    setSeekPhase('found');
    if (xr) bringPanel(tree.dir);
  } else if (xr && !menu.open && seek.t > HINT_SECONDS + (quiet ? 4 : 0) + (game.grown ? 2 : 0)) {
    // a comet of sparkles leads from where they look to the owl
    if (!seek.trail || seek.trail.u > 1.2) seek.trail = { u: 0, from: gaze.clone() };
    leadWithSparkles(seek.trail, spot, dt);
  }
}

// late: seconds since it can be seen
function sayWhereToLook({ xr, rounds, dots }, late) {
  const looking = game.grown ? 'Round ' + (seek.round + 1) + ' of ' + rounds : 'Look around';
  const where = 'Where is ' + firstName() + '? ';
  caption(
    looking,
    !xr
      ? where + 'Tap its tree.'
      : game.handheld
        ? where + 'Turn around with your phone to find it.'
        : late < 0
          ? 'Listen! Which tree is hooting?'
          : where + 'Turn your head and listen for the hoot.',
    dots,
    5,
    { id: 'hide', tree: hidingTree(), near: page.asked === 'hide' + seek.round },
  );
}

function found(round) {
  const { dt, hs, tree, k, peek, xr } = round;
  const h = nearestHand(hs, true, 6, seek.t);
  const landed = h && sitsOn(h);
  sayFound(round, landed);
  if (h && seek.t > 0.8) {
    sitOn(h);
  } else {
    owl.target
      .copy(peek)
      .addScaledVector(tree.dir, -0.12 * k)
      .add(vec(0, 0.06 * k, 0));
    if (xr) {
      guide(
        headPos
          .clone()
          .addScaledVector(tree.dir, game.handheld ? 0.7 : 0.42)
          .add(vec(0, game.handheld ? -0.1 : -0.25, 0)),
        1.1,
      );
    }
  }
  if (landed) {
    if (!seek.held) sfx.hoot();
    seek.held += dt;
  }

  // 25 s: nobody gets stuck here
  if (seek.held > FOUND_PERCH_SECONDS || seek.t > 25) {
    nextRound(round.rounds, landed ? h : null);
  }
}

function sayFound({ touch, rounds, dots }, landed) {
  const n = seek.round + 1;
  const comes = firstName() + ' will come to you.';
  if (landed || seek.held) {
    caption(
      'Found ' + n + ' of ' + rounds + '!',
      n < rounds ? 'It wants to hide again. Get ready!' : 'You found every hiding place.',
      dots,
    );
  } else {
    caption(
      'You found it!',
      touch
        ? 'Press and hold in open space. ' + comes
        : hasBareHands()
          ? 'Hold out your hand, palm up. ' + comes
          : 'Hold out your hand. ' + comes,
      dots,
      5,
      { id: 'hand' },
    );
  }
}

// h: the hand that the owl sits on, or null
function nextRound(rounds, h) {
  seek.round++;
  burst(headAt(), 20, GOLD);
  sfx.chime(seek.round + 1);
  if (seek.round < rounds) {
    setSeekPhase('away');
  } else {
    addStamp('hide');
    if (game.grown) {
      finishGame('You win!', 'You found ' + firstName() + ' ' + rounds + ' times.');
      if (h) stayOn(h);
    } else {
      endSeek();
      setStage('finale');
      sfx.win();
    }
  }
}

// The player's eyes are closed while the owl hides, unless they are walking.
export function animateEyelids(dt) {
  if (dt > 0) {
    eyelidState.speed +=
      (Math.min(3, headWorld.distanceTo(eyelidState.was) / dt) - eyelidState.speed) * (1 - Math.exp(-4 * dt));
    eyelidState.was.copy(headWorld);
  }
  const want = game.stage === 'hide' && seek.phase === 'away' && !menu.open ? eyelidState.want : 0;
  if (!want) eyelidState.want = 0;
  eyelidState.shut += clamp(want - eyelidState.shut, -dt / 0.45, dt / 0.4);
  eyelids.visible = eyelidState.shut > 0.01 && renderer.xr.isPresenting;
  panel.renderOrder = eyelids.visible ? 51 : 0;

  // the sign can still be read
  if (!eyelids.visible) return;
  eyelids.material.uniforms.shut.value = smooth(eyelidState.shut, 0, 1);
  eyelids.position.copy(headWorld);
  camera.getWorldQuaternion(eyelids.quaternion);
  eyelids.updateMatrixWorld();
}
