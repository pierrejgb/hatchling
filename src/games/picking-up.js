// Picking things up: which thing a hand is about to take, and how that comes to the hand. The same for grasshoppers,
// everything to wear, the toy mouse, and what nests are made of.

import * as THREE from 'three';
import { AIM_SLACK, AIM_SPREAD, GRAB_FRESH, GRAB_HELD, GRAB_SECONDS } from '../settings.js';
import { game, page } from '../state.js';
import { smooth, vec } from '../helpers.js';
import { root } from '../scene.js';
import { owl, owlPoint } from '../owl/state.js';
import { hoppers } from '../world/grasshoppers.js';
import { HAT_SCALE, hats } from '../world/hats.js';
import { branchSizes } from '../world/branches.js';
import { toy, TOY_SCALE } from '../world/toy-mouse.js';
import { heldOffer, offerIsOut, offers } from '../world/nest-offers.js';
import { gapTo, grabGap, hands, palmUp } from '../input/hands.js';
import { sfx } from '../sound.js';
import { hatIsOut, holdingSpot, isCarrying } from '../input/reach.js';
import { showPointer } from '../input/pointers.js';
import { isBlocked } from '../input/in-the-way.js';
import { takeHat } from './dress-up.js';
import { takeToy } from './fetch.js';
import { cozy, takeOffer } from './cozy-nest.js';
import { mouseParked } from '../page/speech.js';

// So nothing flickers under a trembling hand: how much more room a thing has once it stands out, how much better another
// one has to be, for how many seconds, and how long it stays when there is nothing else
const STICKY = 1.3;
const BETTER = 0.12;
const SETTLE = 0.07;
const LINGER = 0.12;
// Closer than this, a hand takes what is right there. Pointing counts beyond it, and before a reach that falls short.
const AT_HAND = 0.11;

// x: the grasshopper, hat or toy, where x.by is the hand that holds it. parts: what gets the glow. scale: its size
// when it is out. The rest:
//   out    is it there to be taken?
//   at     where a hand takes hold of it
//   near   from how far a hand takes it. fresh: with a squeeze that starts now, or else one that began before
//   far    can a hand point at it from a distance?
//   take   what happens then
function makeThing(x, parts, scale, rest) {
  const box = new THREE.Box3();
  const seen = parts.filter(o => o.isMesh && !o.material.transparent);
  x.g.updateWorldMatrix(true, true);
  const inside = x.g.matrixWorld.clone().invert();
  for (const o of seen) {
    o.geometry.computeBoundingBox();
    box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inside));
  }
  const size = box.getSize(vec()).multiplyScalar(scale / 2);
  return {
    x,
    parts: seen,
    box,
    mid: box.getCenter(vec()),
    size: Math.max(size.x, size.y, size.z), // half as wide as it is
    lit: 0, // how much it stands out right now
    ...rest,
  };
}

const grasshopperThing = b =>
  makeThing(b, [...b.bug.children, ...b.legs.flatMap(l => l.children)], 1, {
    out: () => game.stage === 'feed' && !b.eaten,
    at: () => b.g.position,
    near: (h, fresh) => (h.flat ? 0.05 : fresh ? GRAB_FRESH : GRAB_HELD),
    far: () => true,
    take: h => {
      b.by = h;
      sfx.grab();
    },
  });

// what the owl wears is only taken off by hand, and only during Dress up (see hatIsOut)
const hatThing = x => {
  const t = makeThing(x, x.g.children, HAT_SCALE, {
    out: () => game.stage === 'finale' && hatIsOut(x),
    at: () => holdingSpot(x),
    near: (h, fresh) => {
      if (h.flat) return !fresh ? 0 : x.worn ? 0.022 : Math.max(0.045, t.size);
      if (x.worn) return fresh ? x.reach : 0;
      return fresh ? 0.11 : 0.06;
    },
    far: () => !x.worn,
    take: h => takeHat(x, h),
  });
  return t;
};

const toyThing = makeThing(toy, toy.g.children, TOY_SCALE, {
  out: () => game.stage === 'finale' && (toy.mode === 'beak' || (toy.mode === 'home' && branchSizes.fetch > 0.5)),
  at: () => toy.g.position,
  near: (h, fresh) => {
    if (h.flat) return fresh ? 0.045 : 0;
    if (toy.mode === 'beak') return fresh ? 0.11 : 0;
    return fresh ? 0.1 : 0.055;
  },
  far: () => true,
  take: takeToy,
});

// one bundle at a time, whichever hand has it, and only with a squeeze that starts now
const offerThing = x =>
  makeThing(x, x.g.children, 1, {
    out: () => game.stage === 'nest' && x.layer === cozy.layer && offerIsOut(x) && !heldOffer(),
    at: () => x.g.position.clone().add(vec(0, 0.015, 0)),
    near: (h, fresh) => (!fresh ? 0 : h.flat ? 0.05 : GRAB_FRESH),
    far: () => true,
    take: h => takeOffer(x, h),
  });

export const things = [...hoppers.map(grasshopperThing), ...hats.map(hatThing), ...offers.map(offerThing), toyThing];

let looked = false; // somebody asked in this frame

// Finds what every hand is about to take (h.target, or null), and takes it when the hand closes. So what is shown is
// always what a squeeze takes.
export function reachForThings(dt, hs) {
  looked = true;
  for (const h of hands) {
    h.target = hs.includes(h) ? findTarget(h, dt) : null;
    if (!h.target || h.target.given) continue;
    const { t, far } = h.target;
    if (h.pinch) {
      h.target = null;
      t.take(h, far);
      startTrip(t.x, h, far);
    } else if (far) {
      showPointer(h, 1, spotOn(h, t));
    }
  }
}

// where nobody asks, there is nothing to take
export function forgetTargets() {
  if (!looked) hands.forEach(h => (h.target = null));
  looked = false;
}

// { t: the thing, far: it is pointed at from a distance, lost: seconds since the hand moved off it }
function findTarget(h, dt) {
  const was = h.target;
  if (h.done || h.hot || isCarrying(h) || mouseParked(h)) return null;

  // a hand with the owl on it: a squeeze takes the mouse from its beak, see watchBuddy
  if (h === game.buddy && game.sat)
    return toy.mode === 'beak' && !h.flat ? { t: toyThing, given: true, lost: 0 } : null;

  // the other hand was quicker
  if (h.down && was?.t.x.by) return null;
  const free = things.filter(t => !t.x.by && t.out());
  const old = was && !h.flat && free.includes(was.t) ? was : null;
  const fresh = h.down || !h.pinch;

  // closing the hand moves it a little: it still gets what it was about to take
  if (h.down && old) return old;
  const points = fresh && canPoint(h);
  const reached = nearest(h, free, old, fresh);
  const close = old && !old.far ? AT_HAND * 1.15 : AT_HAND;
  const best = reached && (reached.gap < close || !points) ? reached : (points && aimedAt(h, free, old, dt)) || reached;
  if (best || !old || !fresh || (old.far && !points)) return best;
  old.lost += dt;
  return old.lost < LINGER ? old : null;
}

const canPoint = h => !h.flat && h.points && !palmUp(h) && !h.petting && (!h.src?.hand || h.sure > 0.2);

const lowest = list => list.reduce((a, b) => (a && a.score <= b.score ? a : b), null);

// within reach. score: 1 is as far as it goes
function nearest(h, free, old, fresh) {
  const best = lowest(
    free
      .map(t => {
        const reach = t.near(h, fresh) * (t === old?.t && !old.far ? STICKY : 1);
        const gap = grabGap(h, t.at());
        return { t, far: false, lost: 0, gap, score: reach ? gap / reach : 9 };
      })
      .filter(a => a.score < 1),
  );
  if (best || !fresh || h.flat || toy.mode !== 'beak' || !free.includes(toyThing)) return best;

  // squeezing anywhere on the owl takes the mouse from its beak
  const middle = owl.pos.clone().add(vec(0, 0.09 * owl.size, 0));
  return gapTo(h, middle) < 0.2 ? { t: toyThing, far: false, lost: 0, gap: 0, score: 1 } : null;
}

const middleOf = t => owlPoint(t.x.g, t.mid);

// How a hand points at a thing: gap is how far it misses the box around it, along how far away that is.
function missOf(h, t) {
  const { g } = t.x;
  const from = g.worldToLocal(root.localToWorld(h.origin.clone()));
  const ahead = g.worldToLocal(root.localToWorld(h.origin.clone().add(h.dir)));
  const big = 1 / ahead.distanceTo(from);
  const ray = new THREE.Ray(from, ahead.sub(from).normalize());
  const on = ray.closestPointToPoint(t.mid, vec());
  const off = on.distanceTo(t.mid) * big;
  const along = on.distanceTo(from) * big;
  if (ray.intersectBox(t.box, vec())) return { gap: 0, off, along };

  // back and forth between the line and the box, to where they come closest
  const edge = vec();
  for (let i = 0; i < 4; i++) {
    t.box.clampPoint(on, edge);
    ray.closestPointToPoint(edge, on);
  }
  return { gap: on.distanceTo(edge) * big, off, along };
}

// Pointed at from a distance. There is some room around everything, and more when it is farther away.
function aimedAt(h, free, old, dt) {
  const aims = free
    .filter(t => t.far())
    .map(t => {
      const aim = missOf(h, t);
      const room = (AIM_SLACK + AIM_SPREAD * aim.along) * (t === old?.t ? STICKY : 1);

      // between two of them, the one that it points at more
      return { t, far: true, lost: 0, ...aim, score: (aim.gap + aim.off / 5) / (room + t.size / 5) };
    })
    .filter(a => a.score < 1 && a.along > 0.02);

  // what was in plain view a moment ago still is
  const plain = a => a.t === old?.t && old.far && game.clock - old.seen < 0.25;
  const inView = a => {
    if (!plain(a) && isHidden(h, a.t, free)) return false;
    a.seen = plain(a) ? old.seen : game.clock;
    return true;
  };
  const best = aims.sort((a, b) => a.score - b.score).find(inView) ?? null;
  const same = old?.far && aims.find(a => a.t === old.t);
  if (!best || !same || best === same || !inView(same)) return best;

  // it changes its mind once something else has been clearly better for a moment
  const wait = best.score < same.score - BETTER && old.next === best.t ? old.wait + dt : 0;
  return wait > SETTLE ? best : { ...same, next: best.t, wait };
}

const caster = new THREE.Raycaster();

// Is something in between? For the other things that can be taken, their real shape counts: a crown has a hole.
function isHidden(h, t, free) {
  const mid = middleOf(t);
  if (isBlocked(h.origin, mid)) return true;
  const from = root.localToWorld(h.origin.clone());
  const way = root.localToWorld(mid).sub(from);
  caster.far = way.length() - 0.01;
  caster.set(from, way.normalize());
  return free.some(o => {
    if (o === t) return false;
    const line = caster.ray.clone().applyMatrix4(o.x.g.matrixWorld.clone().invert());
    return line.intersectsBox(o.box) && o.parts.some(part => caster.intersectObject(part, false).length);
  });
}

// where the dot goes: where the hand points, but on the thing
function spotOn(h, t) {
  const mid = middleOf(t);
  const off = new THREE.Ray(h.origin, h.dir).closestPointToPoint(mid, vec()).sub(mid);
  return mid.add(off.clampLength(0, t.size * 0.7));
}

// Something that was pointed at flies to the hand. With calm motion it is there at once.
function startTrip(x, h, far) {
  if (x.by !== h) return; // the owl took it
  x.trip = far && !page.calm ? { by: h, from: x.g.position.clone(), u: 0 } : null;
  if (far && page.calm) x.g.position.copy(h.pos);
}

// Moves a thing with the hand that holds it. Returns true while it is still on its way there: then it doesn't touch
// anything that it flies past.
export function comeAlong(x, dt) {
  const at = x.g.position;
  const { trip } = x;
  if (trip?.by !== x.by) x.trip = null;
  if (!x.trip) {
    at.lerp(x.by.pos, 1 - Math.exp(-25 * dt));
    return false;
  }
  trip.u += dt / GRAB_SECONDS;
  at.lerpVectors(trip.from, x.by.pos, smooth(trip.u, 0, 1));
  if (trip.u >= 1) x.trip = null;
  return true;
}
