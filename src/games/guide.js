// Showing the player the way.

import * as THREE from 'three';
import { game } from '../state.js';
import { clamp, vec, wrapAngle } from '../helpers.js';
import { gentle } from '../scene.js';
import { burst, GOLD, ring } from '../world/sparks.js';
import { menu } from '../menu/state.js';
import { headPos, headWorld } from '../input/hands.js';

// A ring around the place to reach for. The menu shows its own way. r: how large, near: how far it comes toward the
// player's eyes
export function guide(p, r = 1, near = 0) {
  if (menu.open) return;
  const pulse = gentle() ? 1 : 1 + Math.sin(game.clock * 4) * 0.12;
  ring.visible = true;
  ring.position.copy(p).addScaledVector(headPos.clone().sub(p).normalize(), near);
  ring.scale.setScalar(r * pulse);
  ring.lookAt(headWorld);
}

// around what hangs from a twig. It comes forward, or the stump and the twig hide a part of it
export const guideToTwig = (p, r) => guide(p, r, 0.06);

// a comet of sparkles that leads from where the player looks (c.from) to a place in the room
export function leadWithSparkles(c, spot, dt) {
  c.u += dt / 1.5;

  // turn level, never through the player
  if (c.u >= 1) return;
  const to = spot.clone().sub(headPos).normalize();
  const a = Math.atan2(c.from.x, -c.from.z);
  const b = Math.atan2(to.x, -to.z);
  const turn = a + wrapAngle(b - a) * c.u;
  const y = clamp(THREE.MathUtils.lerp(c.from.y, to.y, c.u), -0.6, 0.6);
  burst(headPos.clone().add(vec(Math.sin(turn), y, -Math.cos(turn))), 1, GOLD, 0.05);
}

export const pulseOf = k => (gentle() ? k : k * (1 + Math.sin(game.clock * 7) * 0.1));
