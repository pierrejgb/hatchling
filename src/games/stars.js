// Stars: the player hangs them in the room, and the owl catches them. When it was chosen from the menu, every catch is a
// note of a tune, and the stars become a constellation.

import * as THREE from 'three';
import { MENU_QUIET, STARS, STARS_AGAIN } from '../settings.js';
import { game } from '../state.js';
import { clamp, vec } from '../helpers.js';
import { root } from '../scene.js';
import { firstName } from '../owl/links.js';
import { owl } from '../owl/state.js';
import { burst, GOLD, starGeo, starMat } from '../world/sparks.js';
import { addPoint, constellation, constellationMiddle, ENDING_SECONDS } from '../world/constellation.js';
import { headPos } from '../input/hands.js';
import { sfx } from '../sound.js';
import { showPointer } from '../input/pointers.js';
import { caption } from '../caption.js';
import { menu } from '../menu/state.js';
import { addStamp } from '../menu/menu.js';
import { finishGame } from './play.js';
import { startHide } from './hide-and-seek.js';

export function playStars({ dt, hs, clicked, touch, ctrl }) {
  if (constellation.ending) {
    admireStars(dt);
    return;
  }
  const goal = game.grown ? STARS_AGAIN : STARS;
  const how = touch
    ? 'Tap open space'
    : ctrl
      ? 'Point into the room and squeeze the trigger'
      : 'Point into the room and pinch';
  caption('Point', `${how} to hang a star. ${goal - game.caught} to go!`, game.grown ? 5 : 3, 5, {
    id: 'star',
    left: goal - game.caught,
  });
  for (const h of hs) {
    if (!h.hot) showPointer(h, 0.75, starAt(h));
  }
  if (game.stageTime > 1) {
    for (const h of clicked) {
      if (!h.hot && !h.done && game.stars.length < 3 && game.caught + game.stars.length < goal) hangStar(starAt(h));
    }
  }
  for (const s of game.stars) {
    s.t += dt;
    s.m.scale.setScalar(Math.min(1, s.t * 4));
    s.m.rotation.y = game.clock * 2;
  }
  catchStars(goal);
  if (game.caught >= goal) {
    addStamp('stars');
    if (game.grown) {
      constellation.ending = dt;
    } else {
      startHide();
    }
  }
}

// The last note still sounds while all of the constellation lights up, and the owl looks at it from its nest. No fanfare:
// that would cut off the tune
function admireStars(dt) {
  constellation.ending += dt;
  const words = ['Every star!', firstName() + ' caught them all.'];
  caption(...words, 5);
  owl.target.set(0, 0, 0);
  if (!owl.flying) {
    const middle = constellationMiddle();
    owl.cue.look = middle;
    if (Math.hypot(middle.x, middle.z) > 0.3) owl.cue.face = middle;
  }
  if (constellation.ending < ENDING_SECONDS) return;
  finishGame(...words, true);
  menu.later = Math.max(3, MENU_QUIET - ENDING_SECONDS); // looking at it was quiet time too
}

// where this hand would hang one, or null
function starAt(h) {
  const p = h.flat ? h.pos.clone() : h.origin.clone().addScaledVector(h.dir, 1.15);
  p.y = clamp(p.y, 0.3 - root.position.y, 2.2 - root.position.y);
  return h.points && (h.flat || p.distanceTo(headPos) > 0.6) ? p : null;
}

function hangStar(p) {
  if (!p) return;
  const m = new THREE.Mesh(starGeo, starMat);
  m.position.copy(p);
  m.scale.setScalar(0.01);
  root.add(m);
  game.stars.push({ m, t: 0 });
  sfx.grab();
}

// the owl flies to the oldest one
function catchStars(goal) {
  if (game.stars[0]) {
    const p = game.stars[0].m.position;
    owl.target.copy(p).add(vec(0, -0.08, 0));
    if (owl.pos.distanceTo(owl.target) < 0.07 && game.stars[0].t > 0.3) {
      burst(p, 22, GOLD);
      if (game.grown) {
        sfx.twinkle(game.caught, game.caught === goal - 1);
        addPoint(p);
      } else {
        sfx.chime(game.caught);
      }
      root.remove(game.stars.shift().m);
      game.caught++;
    }
  } else {
    owl.target.set(0, 0, 0);
  }
}
