// The owl in its nest. It lands on its feet, on the bottom of the hollow, and when nothing is going on it sits down: its
// belly in the nest, and only its toes in front of it.

import { page } from '../state.js';
import { smooth } from '../helpers.js';
import { body, feet, tail } from './model.js';
import { owl, SIT } from './state.js';
import { NEST_BOTTOM } from '../world/nest.js';
import { nest } from '../world/nest-catalog.js';
import { inNest } from './attention.js';

// Meters: how far it goes down. Moss, leaves and feathers fill the nest, and it sinks into them a little
const PLAIN = -NEST_BOTTOM - 0.001;
const BEDDING = 0.007;
let bottom = PLAIN;

export function sitDown(dt) {
  bottom += ((nest.bedding ? BEDDING : PLAIN) - bottom) * (1 - Math.exp(-5 * dt));
  const beside = Math.hypot(owl.pos.x, owl.pos.z);
  owl.deep = bottom * (1 - smooth(beside, 0.05, 0.09)) * (1 - smooth(Math.abs(owl.pos.y), 0.005, 0.07));
  const { bow, step } = owl.cue;
  const busy = owl.flying || owl.hop > 0.05 || owl.dance || owl.mime.on || bow || step;
  const sits = inNest() && beside < 0.02 && owl.size > 0.3 && !busy;
  owl.down += ((sits ? 1 : 0) - owl.down) * (1 - Math.exp((sits ? -3.5 : -12) * dt));

  // it shuffles until it sits well
  if (sits && !page.calm) owl.cue.wiggle = Math.max(owl.cue.wiggle, 2 * owl.down * (1 - owl.down));
  body.position.y = -SIT * owl.down;
  for (const f of feet) f.position.y = 0.003 + SIT * owl.down;
  tail.rotation.x = 0.95 + 0.3 * owl.down;
}
