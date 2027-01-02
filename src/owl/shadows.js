// The soft shadows under the owl and the egg: in the nest, and on the player's hand.

import * as THREE from 'three';
import { clamp, smooth, vec } from '../helpers.js';
import { root } from '../scene.js';
import { darkenBumps, NEST_WIDE, softShade } from '../world/shades.js';
import { NEST_BOTTOM, stump } from '../world/nest.js';
import { egg } from '../world/egg.js';
import { owlModel } from './model.js';
import { owl } from './state.js';
import { nest } from '../world/nest-catalog.js';
import { isController } from '../input/hands.js';
import { aboard } from './on-hand.js';

const inNest = softShade(stump, 0);
inNest.position.y = NEST_BOTTOM + 0.0007;
const onHand = softShade(root, 0);
export const shades = { inNest, onHand };

// how close to its place something has to be: from nothing at 20 cm to all of it at 2
const near = (p, to) => 1 - smooth(p.distanceTo(to), 0.02, 0.2);

export function animateShadows(dt) {
  shadeNest();
  shadeHand(dt);
}

function shadeNest() {
  const forEgg = egg.visible ? near(egg.position, vec(0, 0.045, 0)) : 0;
  const forOwl = owlModel.visible ? near(owl.pos, vec()) : 0;
  const dark = 0.62 * Math.max(forEgg, forOwl);
  const wide = forEgg > forOwl ? 0.85 : clamp(owl.size / 1.35, 0.55, 1.08);
  inNest.material.opacity = dark;
  inNest.visible = dark > 0.01 && !nest.bedding;
  inNest.scale.set(NEST_WIDE * wide, 1, NEST_WIDE * wide);
  darkenBumps(nest.bedding ? dark : 0, wide);
}

// Only as wide as a hand: next to it there is nothing that a shadow could fall on
const SIZES = { palm: [0.044, 0.05], fist: [0.034, 0.04] };
const spot = vec();
let hand = null;

function shadeHand(dt) {
  const h = aboard.h && !aboard.h.flat ? aboard.h : null;
  hand = h ?? hand;
  if (!hand) return;
  const gap = owl.pos.distanceTo(aboard.at);
  const dark = h && owlModel.visible ? 0.5 * (1 - smooth(gap, 0.01, 0.22)) : 0;
  const m = onHand.material;
  m.opacity = h ? dark : Math.max(0, m.opacity - 3 * dt);
  onHand.visible = m.opacity > 0.01;
  if (!onHand.visible) return;
  const [across, along] = SIZES[isController(hand) ? 'fist' : 'palm'];
  const wide = THREE.MathUtils.lerp(1.25, 1, smooth(dark, 0.1, 0.5));
  onHand.position.copy(spot.copy(hand.top));
  onHand.position.y += isController(hand) ? -0.003 : 0.0005;
  onHand.scale.set(across * wide, 1, along * wide);
  onHand.rotation.y = owl.yaw;
}
