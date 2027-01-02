// The way in for the simulator tests.

import { NAMES_A, NAMES_B, OWL_COLORS } from './settings.js';
import { game, page } from './state.js';
import { vec } from './helpers.js';
import { camera, renderer, root, scene, skyLight, sunLight } from './scene.js';
import { egg } from './world/egg.js';
import { stump } from './world/nest.js';
import { beakGrip, body, dressOwl, feet, lids, owlModel, smiles, tufts, wings } from './owl/model.js';
import { decode, encode, FAVORITES, newOwl, owlsMet, thisOwl } from './owl/links.js';
import { headAt, mouthAt, owl } from './owl/state.js';
import { hoppers } from './world/grasshoppers.js';
import { ring } from './world/sparks.js';
import { constellation } from './world/constellation.js';
import { earnHat, hats, putOn, takeOff } from './world/hats.js';
import { branchSizes, gameBranches } from './world/branches.js';
import { TAIL, toy } from './world/toy-mouse.js';
import { nest, NEST_LAYERS, nestInWords } from './world/nest-catalog.js';
import { nestLayerRoot } from './world/nest-layers.js';
import { offers } from './world/nest-offers.js';
import { ladybug, ladybugPath } from './world/ladybug.js';
import { BELL_AT, bellCall, menu, SIGN_AT, stamps } from './menu/state.js';
import { gaze, hands, headPos } from './input/hands.js';
import { sfx } from './sound.js';
import { trees } from './world/trees.js';
import { eyelids, eyelidState } from './world/eyelids.js';
import { nightWindow, PERCH_AT, SPOTS, swappedMaterials, windowView } from './world/night-window.js';
import { fireflies, grassMark, roomDusk } from './world/meadow.js';
import { PREY } from './world/prey.js';
import { GAMES, SOLO } from './menu/games.js';
import { keepSign, menuSign, menuTree, signs, skipSign, sureSign } from './menu/sign-tree.js';
import { bell } from './menu/bell.js';
import { nestSigns } from './menu/nest-signs.js';
import { doneButton } from './menu/done-sign.js';
import { panel, panelAt, panelHome } from './panel.js';
import { oddities } from './input/believable.js';
import { hatIsOut, nearToy } from './input/reach.js';
import { beams } from './input/pointers.js';
import { finger } from './input/mouse.js';
import { lastCall } from './input/palm.js';
import { bellRung } from './input/press.js';
import { panelReading } from './caption.js';
import { wayToPlayer } from './owl/attention.js';
import { aboard, sitsOn } from './owl/on-hand.js';
import { shades } from './owl/shadows.js';
import { addStamp, closeMenu, openMenu } from './menu/menu.js';
import { resumeGame } from './headset/leaving.js';
import { pace, screenRate, setPace } from './headset/pace.js';
import { beginGame, playGame, reset, setStage, stopGame } from './games/play.js';
import { landing } from './games/first-landing.js';
import { landingSpot } from './games/fetch.js';
import { things } from './games/picking-up.js';
import { seek } from './games/hide-and-seek.js';
import { copycat } from './games/copycat.js';
import { hunt, startHunt } from './games/night-hunt.js';
import { cozy, emptyNest, placeMaterial } from './games/cozy-nest.js';
import { visitor } from './games/visitor.js';
import { beginMove, moves } from './games/owl-moves.js';
import { PAGE_WORDS, pageWords } from './page/words.js';

// The simulator tests look at the game through window.__owl. Nothing in the game itself uses it.
export function openToTests(stepGame) {
  window.__owl = {
    pageWords,
    PAGE_WORDS,
    page,
    sfx,
    bell,
    BELL_AT,
    call: bellCall,
    skip: skipSign,
    copy: copycat,
    cozy,
    nest,
    nestInWords,
    NEST_LAYERS,
    offers,
    nestSigns,
    doneButton,
    placeMaterial,
    emptyNest,
    landing,
    aboard,
    sitsOn,
    shades,
    stump,
    body,
    headAt,
    constellation,
    moves,
    beginMove,
    nestLayerRoot,
    ladybug,
    visitor,
    ladybugPath,
    SOLO,
    rung: bellRung,
    get skipping() {
      return game.skipping;
    },
    who: thisOwl,
    met: owlsMet,
    encode,
    decode,
    newOwl,
    earn: earnHat,
    reset,
    FAVORITES,
    sizes: branchSizes,
    boughs: gameBranches,
    menu,
    menuTree,
    menuSign,
    signs,
    sure: sureSign,
    keep: keepSign,
    stamps,
    stamp: addStamp,
    SIGN_AT,
    beams,
    blink: eyelidState,
    eyelids,
    oddities,
    lastCall,
    resume: resumeGame,
    get paused() {
      return game.paused;
    },
    openMenu,
    closeMenu,
    begin: beginGame,
    play: playGame,
    stopGame,
    there: hatIsOut,
    GAMES,
    get grown() {
      return game.grown;
    },
    get activity() {
      return game.activity;
    },
    get news() {
      return game.newHats;
    },
    get returning() {
      return game.returning;
    },
    step: stepGame,
    go: setStage,
    egg,
    hunt,
    night: nightWindow,
    view: windowView,
    startHunt,
    PREY,
    SPOTS,
    leave: doneButton,
    mark: grassMark,
    flies: fireflies,
    dusk: roomDusk,
    air: skyLight,
    sun: sunLight,
    PERCH_AT,
    get swapped() {
      return swappedMaterials.length;
    },
    get panelScale() {
      return panel.scale.x;
    },
    pace,
    setPace,
    get easy() {
      return game.easyHeadset;
    },
    sign: panelReading,
    panelAt,
    panelHome,
    screenRate,
    get trial() {
      return game.trial;
    },
    grip: beakGrip,
    TAIL,
    nearToy,
    facing: wayToPlayer,
    toy,
    get favorite() {
      return game.favorite;
    },
    get found() {
      return game.found;
    },
    get name() {
      return game.owlName;
    },
    NAMES_A,
    NAMES_B,
    landingSpot,
    hats,
    things,
    putOn,
    takeOff,
    owl: owlModel,
    dressOwl,
    OWL_COLORS,
    wings,
    toes: feet,
    tufts,
    lids,
    smiles,
    renderer,
    scene,
    hands,
    get state() {
      return game.stage;
    },
    get fed() {
      return game.fed;
    },
    get caught() {
      return game.caught;
    },
    O: owl,
    root,
    hoppers,
    get pointing() {
      return game.pointing;
    },
    get finger() {
      return finger;
    },
    get pinchEvents() {
      return game.pinchEvents;
    },
    get handheld() {
      return game.handheld;
    },
    get buddy() {
      return game.buddy;
    },
    get idle() {
      return game.idle;
    },
    seek,
    trees,
    ring,
    panel,
    headPos,
    gaze,
    mouthAt,
    camera,
    V: vec,
  };
}
