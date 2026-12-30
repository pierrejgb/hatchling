// Once the nest has been finished, and as long as something is in it, a ladybug comes by now and then when it is quiet, and the owl watches it. It is only
// something to look at: nothing can be done with it, and it leaves as soon as the player does something.

import { game, page } from '../state.js';
import { rand, smooth, vec } from '../helpers.js';
import { firstName } from '../owl/links.js';
import { owl } from '../owl/state.js';
import { hats } from '../world/hats.js';
import { toy } from '../world/toy-mouse.js';
import { nestIsPlain } from '../world/nest-catalog.js';
import { ladybug, ladybugPath, placeLadybug } from '../world/ladybug.js';
import { bellCall, menu, stamps } from '../menu/state.js';
import { hands } from '../input/hands.js';
import { inNest } from '../owl/attention.js';
import { hunt } from './night-hunt.js';
import { moves } from './owl-moves.js';

export const visitor = {
  here: false,
  t: 0, // seconds since it came
  time: 4, // seconds this visit takes
  rest: 1, // seconds it stands still on the way
  side: 1, // right or left
  path: null,
  calm: false, // with calm motion it only sits there
  going: 0, // it hides: from 1 down to 0
  seen: false, // it has been here before
  wait: 0, // seconds of playing until the next visit
  quiet: 0, // seconds that nothing has happened
  news: '', // the first time, a screen reader is told once, when nothing else is being said
  fresh: 0, // seconds that this is still news
};

export function clearVisitor() {
  Object.assign(visitor, {
    here: false,
    t: 0,
    going: 0,
    seen: false,
    wait: 0,
    quiet: 0,
    news: '',
    path: null,
    side: 1,
  });
  ladybug.visible = false;
}

// The owl sits in its nest and nobody is doing anything
export const isQuiet = () =>
  game.stage === 'finale' &&
  !menu.open &&
  !menu.u &&
  !hunt.phase &&
  hunt.dark < 0.05 &&
  !game.nextActivity &&
  (!game.newHats.length || game.cheer?.quiet) &&
  !game.wow &&
  !game.buddy &&
  !bellCall.t &&
  !owl.petTo &&
  !owl.flying &&
  inNest() &&
  (toy.mode === 'home' || (toy.mode === 'beak' && toy.rest > 2.5)) &&
  !hats.some(x => x.by) &&
  !hands.some(h => h.active && (h.pinch || h.petting));

// the first visit may come while the sign still says that the nest is done
const mayStart = () =>
  isQuiet() && !moves.now && !moves.asleep && (!visitor.seen || (!game.cheer && game.activityTime > 2));

export function animateVisitor(dt) {
  const v = visitor;
  v.fresh = Math.max(0, v.fresh - dt);
  if (!v.fresh) v.news = '';
  if (game.paused || game.arriving || game.trial || nestIsPlain() || !stamps.has('nest') || game.stage !== 'finale') {
    v.here = false;
    v.going = v.quiet = v.fresh = 0;
    ladybug.visible = false;
    return;
  }
  if (v.going) hide(dt);
  else if (v.here) visit(dt);
  else waitForQuiet(dt);
}

function waitForQuiet(dt) {
  const v = visitor;
  if (!menu.open) v.wait = Math.max(0, v.wait - dt);
  v.quiet = mayStart() ? v.quiet + dt : 0;
  if (v.wait || v.quiet < 0.1) return;
  const path = ladybugPath(v.side);
  if (!path || v.quiet < (v.seen ? 2 : 0.4)) return;
  Object.assign(v, { here: true, t: 0, time: rand(3.4, 4.8), rest: rand(0.5, 1.3), path, calm: page.calm });
}

function visit(dt) {
  const v = visitor;
  v.t += dt;
  if (!isQuiet()) {
    leave();
    return;
  }
  if (!v.seen && v.t > 0.8) {
    v.seen = true;
    v.fresh = 9;
    v.news = 'A ladybug crosses the rim. ' + firstName() + ' tilts its head to watch.';
  }
  const u = v.calm ? 0.5 : walked(v.t, v);
  ladybug.visible = true;
  placeLadybug(
    v.path,
    u,
    v.calm ? Math.min(smooth(v.t, 0, 0.3), 1 - smooth(v.t, v.time - 0.3, v.time)) : smooth(v.t, 0, 0.15),
  );

  // the owl follows it, and looks back at the player at the end
  if (v.t > 0.5 && v.t < v.time - 0.4) {
    owl.cue.look = ladybug.position.clone().add(vec(0, 0.01, 0));
    owl.cue.tilt = -v.side * 0.24;
  }
  if (v.t >= v.time) endVisit();
}

// how far it has walked: a few steps, a pause, and on
function walked(t, { time, rest: pause }) {
  const move = time - pause;
  const half = move * 0.5;
  const steps = t < half ? t : t < half + pause ? half : t - pause;
  return Math.min(1, steps / move);
}

function leave() {
  if (visitor.t < 0.05) endVisit();
  else visitor.going = 1;
}

function hide(dt) {
  const v = visitor;
  v.going = Math.max(0, v.going - dt / 0.3);
  ladybug.position.y -= dt * 0.08;
  ladybug.scale.setScalar(Math.max(0.001, v.going));
  if (!v.going) endVisit();
}

// One countdown to the next visit. A first visit that nobody can have seen doesn't count
function endVisit() {
  ladybug.visible = false;
  if (visitor.seen && Math.random() < 0.7) visitor.side = -visitor.side;
  Object.assign(visitor, { here: false, going: 0, quiet: 0, wait: visitor.seen ? rand(45, 90) : 0 });
}
