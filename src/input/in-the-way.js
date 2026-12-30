// Is something solid between a hand and what it points at?

import { vec } from '../helpers.js';
import { root } from '../scene.js';
import { owl } from '../owl/state.js';
import { menuSign } from '../menu/sign-tree.js';
import { doneButton } from '../menu/done-sign.js';
import { panel } from '../panel.js';

const STUMP = { r: 0.14, top: 0 }; // with the nest

// The solid things are simple shapes here: the owl is an egg, the stump a cylinder, and the signs are flat.
export const isBlocked = (from, to) =>
  behindOwl(from, to) ||
  behindStump(from, to) ||
  behindSign(panel, 0.5, 0.18, from, to) ||
  [menuSign, doneButton].some(b => b.out > 0.8 && behindSign(b.g, b.w, b.h, from, to));

// where a line enters and leaves a ball of size 1 around 0, as parts of its length, or null
function throughBall(from, way) {
  const a = way.lengthSq();
  const b = from.dot(way);
  const inside = b * b - a * (from.lengthSq() - 1);
  if (inside <= 0 || !a) return null;
  return [(-b - Math.sqrt(inside)) / a, (-b + Math.sqrt(inside)) / a];
}

// What touches the owl, such as the mouse in its beak, isn't behind it.
function behindOwl(from, to) {
  const k = owl.size;
  if (k < 0.1) return false;
  const middle = owl.pos.clone().add(vec(0, 0.092 * k, 0));
  const fit = p =>
    p
      .clone()
      .sub(middle)
      .divide(vec(0.055, 0.085, 0.055).multiplyScalar(k));
  const cut = throughBall(fit(from), fit(to).sub(fit(from)));
  return !!cut && cut[0] > 0 && cut[0] < 1 - 0.04 / from.distanceTo(to);
}

function behindStump(from, to) {
  const flat = p => vec(p.x, 0, p.z).divideScalar(STUMP.r);
  const cut = throughBall(flat(from), flat(to).sub(flat(from)));
  if (!cut || cut[1] < 0 || cut[0] > 1) return false;
  const heightAt = u => from.y + (to.y - from.y) * Math.min(1, Math.max(0, u));
  return Math.min(heightAt(cut[0]), heightAt(cut[1])) < STUMP.top;
}

function behindSign(o, w, h, from, to) {
  if (!o.visible) return false;
  const [a, b] = [from, to].map(p => o.worldToLocal(root.localToWorld(p.clone())));
  if (a.z * b.z >= 0) return false;
  const at = a.clone().lerp(b, a.z / (a.z - b.z));
  return Math.abs(at.x) < w / 2 && Math.abs(at.y) < h / 2;
}
