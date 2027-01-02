// Hatchling: hatch and raise your own little owl. This file starts the game and draws every frame.
//
// Where to find things, all in src:
//   settings.js   numbers that are safe to change: how many rounds, how long things take, colors and names
//   state.js      what the whole game shares: game (the stage, the owl's name, what is going on) and page
//   world         the stump, the egg, hats, trees, the meadow: everything that is built out of shapes
//   owl           the owl: its shape, its paint, how it moves, and the links to owls
//   input         hands, controllers, mouse and touch. input/read.js reads them all, once per frame
//   menu          the tree with signs, the bell, and the worm
//   games         the first playthrough and every game. games/update.js is what happens in each frame
//   headset       starting and leaving the headset view, and keeping it smooth
//   page          playing on the page: buttons, captions as text, and the start page
//
// Every part keeps its own state in one object: owl (owl/state.js), menu (menu/state.js), hands (input/hands.js), toy
// (world/toy-mouse.js), hunt (games/night-hunt.js), seek (games/hide-and-seek.js), copycat (games/copycat.js), nest
// (world/nest-catalog.js), cozy (games/cozy-nest.js), landing (games/first-landing.js), visitor (games/visitor.js) and
// moves (games/owl-moves.js).
// Places are in meters, seen from the nest; dt is always the time since the last frame, in seconds.
//
// The files below load in this order, except that a file waits for the ones that it needs. Many of them build a part of
// the scene while they load, so the order matters.

import './src/settings.js';
import { game, page } from './src/state.js';
import './src/helpers.js';
import './src/world/backdrop.js';
import { camera, fitPicture, onPage, renderer, scene } from './src/scene.js';
import './src/shapes.js';

// What there is to see: these files build it while they load
import './src/world/textures.js';
import './src/world/shades.js';
import './src/world/nest.js';
import './src/world/egg.js';
import './src/world/egg-cracks.js';
import './src/owl/paint.js';
import './src/owl/model.js';
import './src/owl/links.js';
import './src/owl/state.js';
import './src/world/grasshoppers.js';
import { animateSparks } from './src/world/sparks.js';
import { animateConstellation } from './src/world/constellation.js';
import './src/world/buttons.js';
import './src/world/hats.js';
import './src/world/glasses-and-bows.js';
import './src/world/branches.js';
import './src/world/toy-mouse.js';

// What the owl's nest can be made of, and its visitor
import './src/world/nest-catalog.js';
import './src/world/nest-shapes.js';
import './src/world/moss-and-maple.js';
import './src/world/nest-layers.js';
import './src/world/nest-offers.js';
import './src/world/ladybug.js';

// The state of the menu and the hands, and sounds
import './src/menu/state.js';
import { hands } from './src/input/hands.js';
import './src/sound.js';

// Hide and seek, and the night hunt
import { animateTrees } from './src/world/trees.js';
import './src/world/eyelids.js';
import './src/world/night-window.js';
import './src/world/meadow-colors.js';
import './src/world/meadow-plants.js';
import './src/world/window-frame.js';
import './src/world/meadow.js';
import './src/world/prey.js';

// The menu, the bell, and the sign with captions
import './src/menu/games.js';
import './src/menu/sign-tree.js';
import './src/menu/bell.js';
import './src/menu/worm.js';
import './src/menu/draw.js';
import './src/menu/nest-signs.js';
import './src/menu/done-sign.js';
import './src/panel.js';

// Hands, controllers, mouse and touch
import './src/input/believable.js';
import './src/input/reach.js';
import { animatePointers } from './src/input/pointers.js';
import './src/input/controllers.js';
import { pilot } from './src/input/pilot.js';
import { finger, liftMouse } from './src/input/mouse.js';
import './src/input/palm.js';
import './src/input/footing.js';
import './src/headset/try-height.js';
import { readInput } from './src/input/read.js';
import './src/input/press.js';
import './src/input/in-the-way.js';

// How things move, and what they say
import { movePanel } from './src/caption.js';
import './src/owl/attention.js';
import './src/owl/on-hand.js';
import './src/owl/sitting.js';
import { animateOwl } from './src/owl/motion.js';
import { animateShadows } from './src/owl/shadows.js';
import './src/menu/menu-words.js';
import './src/menu/menu.js';
import { animateMenu } from './src/menu/animate.js';

// The headset
import { placeNest } from './src/headset/place-nest.js';
import './src/headset/recenter.js';
import { arriveAtNest, waitWhilePaused } from './src/headset/leaving.js';
import { watchPace } from './src/headset/pace.js';
import { drawTrial, watchTrial } from './src/headset/smoothness-test.js';

// The games
import { reset } from './src/games/play.js';
import './src/games/guide.js';
import { updateGame } from './src/games/update.js';
import './src/games/first-playthrough.js';
import './src/games/first-landing.js';
import './src/games/stars.js';
import './src/games/finale.js';
import './src/games/captions.js';
import { animateHats } from './src/games/dress-up.js';
import { animateToy } from './src/games/fetch.js';
import './src/games/picking-up.js';
import { animateHighlights } from './src/games/highlight.js';
import './src/games/free-play.js';
import { animateEyelids } from './src/games/hide-and-seek.js';
import './src/games/copycat.js';
import './src/games/night-hunt.js';
import './src/games/night-hunt-phases.js';
import { animateNight } from './src/games/night-scene.js';
import { animateNest } from './src/games/cozy-nest.js';
import './src/games/cozy-nest-owl.js';
import './src/games/cozy-nest-words.js';
import { animateVisitor } from './src/games/visitor.js';
import { animateMoves } from './src/games/owl-moves.js';

// Playing on the page
import { byId } from './src/page/elements.js';
import './src/page/words.js';
import './src/page/speech.js';
import './src/page/jobs.js';
import './src/page/actions.js';
import './src/page/places.js';
import { followContrast, updatePage } from './src/page/buttons.js';
import { showSettings } from './src/page/settings.js';
import { atStart, greet } from './src/page/start-page.js';

import { findHeadset } from './src/headset/start.js';
import { openToTests } from './src/test-access.js';

addEventListener('resize', fitPicture);
reset();
placeNest();
fitPicture();

let lastTime = 0;

// Everything that happens in one frame, in this order
const stepGame = dt => {
  readInput(dt);
  if (game.trial) {
    hands.forEach(h => {
      h.active = h.down = false;
    });
  }
  if (game.paused) {
    waitWhilePaused(dt);
  } else if (game.arriving) {
    arriveAtNest(dt);
  } else {
    updateGame(dt);
  }

  animateVisitor(dt);
  animateMoves(dt);
  animateOwl(dt);
  animateNest(dt);
  animateShadows(dt);
  animateTrees(dt);
  animateHats(dt);
  animateMenu(dt);
  animateToy(dt);
  animateNight(dt);
  animateEyelids(dt);
  animateHighlights(dt);
  animatePointers(dt);
  animateSparks(dt);
  animateConstellation(dt);

  // a press lasts for one frame
  hands.forEach(h => {
    h.down = false;
  });
  if (finger.tap) {
    finger.tap = null;
    if (finger.id === null && !pilot.now) liftMouse();
  }
};

renderer.setAnimationLoop((t, frame) => {
  const began = performance.now();
  const gone = (t - lastTime) / 1000;
  const dt = Math.min(0.05, gone || 0.016);
  lastTime = t;

  // paused with the button
  if (page.halted && onPage()) {
    renderer.render(scene, camera);
    return;
  }
  stepGame(dt);
  movePanel(dt);
  if (onPage()) updatePage(gone);
  if (atStart !== (game.stage === 'ready' || !!game.paused)) greet();
  if (game.trial) {
    drawTrial(frame);
  } else {
    renderer.render(scene, camera);
  }
  const busy = (performance.now() - began) / 1000;
  if (game.trial) {
    watchTrial(gone, busy);
  } else if (renderer.xr.isPresenting) {
    watchPace(gone, busy);
  }
});

greet();

showSettings();
followContrast();

if (typeof ResizeObserver !== 'undefined') {
  // a new size empties the picture, so it is drawn again at once
  new ResizeObserver(() => {
    fitPicture();
    if (onPage()) renderer.render(scene, camera);
  }).observe(byId('stage'));
}

findHeadset();

byId('wait').remove(); // everything is there

openToTests(stepGame);
