// Dress up.

import * as THREE from 'three';
import { game } from '../state.js';
import { clamp, smooth, vec } from '../helpers.js';
import { headAt, owl } from '../owl/state.js';
import { burst, GOLD, PINK } from '../world/sparks.js';
import { HAT_SCALE, hats, putOn, takeOff, upright } from '../world/hats.js';
import { branchSizes, gameBranches, growBranch } from '../world/branches.js';
import { menu } from '../menu/state.js';
import { gapTo, grabGap } from '../input/hands.js';
import { sfx } from '../sound.js';
import { hatIsOut, holdingSpot, isCarrying, wearingSpot, wornReach } from '../input/reach.js';
import { DANCE_SECONDS } from '../owl/motion.js';
import { addStamp } from '../menu/menu.js';
import { hunt } from './night-hunt.js';

export function animateHats(dt) {
  const k = 1 - Math.exp(-6 * dt);
  const free = game.stage === 'finale' && game.grown && !hunt.phase;

  // the smoothness test shows everything
  for (const id in branchSizes) {
    branchSizes[id] +=
      ((free && !menu.u && (game.activity === id || game.trial) ? 1 : 0) - branchSizes[id]) *
      (1 - Math.exp((menu.u ? -10 : -3) * dt));
  }
  gameBranches.forEach(b => growBranch(b, branchSizes[b.id]));
  hats.forEach((x, i) => {
    if (x.twig) {
      x.grown = clamp((x.grown ?? 0) + (x.got ? 1.4 : -9) * (branchSizes.dress > 0.8 ? dt : 0), 0, 1);
      const s = branchSizes.dress * x.grown;
      x.twig.visible = s > 0.02;
      x.twig.scale.setScalar(Math.max(0.001, s));
    }
    if (x.worn) {
      x.g.visible = true;
      return;
    }

    // without its branch, a hat that is taken off shrinks away
    x.g.scale.setScalar(
      THREE.MathUtils.lerp(
        x.g.scale.x,
        HAT_SCALE * (x.by ? 1 : Math.max(0.001, branchSizes.dress * (x.twig ? smooth(x.grown, 0.3, 1) : 1))),
        k,
      ),
    );
    x.g.visible = x.got && x.g.scale.x > 0.03;
    x.g.quaternion.slerp(upright, k);
    if (!x.by) x.g.position.lerp(x.home.clone().add(vec(0, Math.sin(game.clock * 1.8 + i * 1.7) * 0.004, 0)), k);
  });
}

// Returns the hat that is in somebody's hand, or null.
export function dressUp(dt, hs) {
  game.wow = Math.max(0, game.wow - dt);
  const owlAt = owl.pos.clone().add(vec(0, 0.09 * owl.size, 0));
  for (const h of hs) reachForHat(h, owlAt);
  for (const x of hats) {
    if (x.by) carryHat(x, dt);
  }
  return hats.find(x => x.by) ?? null;
}

function reachForHat(h, owlAt) {
  if (!h.pinch || h.done || isCarrying(h) || (h === game.buddy && game.sat)) return;
  const reach = x => (h.flat ? (x.worn ? 0.022 : 0.045) : x.worn ? (h.down ? wornReach(x) : 0) : h.down ? 0.11 : 0.06);
  if (h.flat && !h.down) return;
  let x = hats
    .filter(x => !x.by && hatIsOut(x) && reach(x))
    .map(x => [grabGap(h, holdingSpot(x)) / reach(x), x])
    .sort((a, b) => a[0] - b[0])[0];
  x = x && x[0] < 1 ? x[1] : null;

  // or point at one
  if (!x && h.down && !h.flat && gapTo(h, owlAt) > 0.22) {
    const aim = x => new THREE.Ray(h.origin, h.dir).distanceToPoint(holdingSpot(x));
    x = hats.filter(x => !x.by && !x.worn && hatIsOut(x)).toSorted((a, b) => aim(a) - aim(b))[0];
    if (x && aim(x) > 0.05) x = null;
  }
  if (x) {
    x.away = !x.worn;
    takeOff(x);
    x.by = h;
    h.petting = false;
    if (h === game.buddy) game.buddy = null;
    sfx.grab();
  }
}

function carryHat(x, dt) {
  const h = x.by;
  const spot = wearingSpot(x);
  const far = h.flat ? gapTo(h, spot) : x.g.position.distanceTo(spot);
  const letGo = !h.active || !h.pinch;

  // one just taken off has to leave the owl before it goes back on
  if (far > 0.13) x.away = true;
  if (!letGo) x.g.position.lerp(h.pos, 1 - Math.exp(-25 * dt));
  if (letGo ? far < (h.flat ? 0.07 : 0.15) : x.away && far < (h.flat ? 0.05 : 0.085)) {
    wearHeldHat(x, h);
  } else if (letGo) {
    x.by = null;
  }
}

function wearHeldHat(x, h) {
  putOn(x);
  game.tried = x;
  x.isNew = false;
  addStamp('dress');
  const best = x === game.favorite;
  game.wow = best ? 6 : 4.5;
  h.wait = 3;
  h.done = h.pinch;
  owl.hop = best ? 1 : 0.6;
  if (best) {
    game.found = true;
    owl.dance = DANCE_SECONDS;
    sfx.win();
    setTimeout(() => sfx.hoot(), 700);
    setTimeout(() => sfx.hoot(), 1500);
  } else {
    sfx.chime(hats.indexOf(x));
    setTimeout(() => sfx.coo(), 350);
  }
  burst(headAt().add(vec(0, 0.09 * owl.size, 0)), best ? 45 : 12, best ? [...PINK, ...GOLD] : GOLD, best ? 0.4 : 0.2);
}
