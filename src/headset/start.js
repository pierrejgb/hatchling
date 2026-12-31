// Starting the headset view.

import { game, page } from '../state.js';
import { fitPicture, NO_ROOM, renderer, scene, sharpen } from '../scene.js';
import { hands, MOUSE, releaseAllButtons } from '../input/hands.js';
import { startAudio } from '../sound.js';
import { placeNest } from './place-nest.js';
import { watchForReset } from './recenter.js';
import { bringGameAlong, gameUnderway, pauseGame, resumeGame } from './leaving.js';
import { EASY_SIZE, pace, readout, setPace } from './pace.js';
import { endTrial, startTrial } from './smoothness-test.js';
import { reset } from '../games/play.js';
import { enterButton, startPage, testButton, troubleLine } from '../page/elements.js';
import { setPagePlay } from '../page/settings.js';
import { greet } from '../page/start-page.js';

// Is this a phone or a tablet, which shows the room through its camera? Only for the picture on the start button, so a
// wrong guess does no harm. Headsets with an Android browser say their name, or that they are made for XR
async function isPhone() {
  const { userAgent, userAgentData } = navigator;
  if (!/Android/.test(userAgent) || /Quest|Oculus|Wolvic|Pico|\b[VX]R\b/.test(userAgent)) return false;
  try {
    const { formFactors } = await userAgentData.getHighEntropyValues(['formFactors']);
    return !formFactors.includes('XR');
  } catch {
    return true; // this browser doesn't say
  }
}

export async function findHeadset() {
  try {
    if (await navigator.xr?.isSessionSupported('immersive-ar')) {
      game.headsetMode = 'immersive-ar';
    } else if (await navigator.xr?.isSessionSupported('immersive-vr')) {
      game.headsetMode = 'immersive-vr';
    }
  } catch {
    /* no headset */
  }
  if (game.headsetMode) {
    enterButton.classList.toggle('phone', game.headsetMode === 'immersive-ar' && (await isPhone()));
    enterButton.hidden = false;
    testButton.hidden = !readout;
    greet();
    setPagePlay(false);
    return;
  }
  if (document.featurePolicy?.allowsFeature?.('xr-spatial-tracking') === false) {
    page.how = 'This website blocks headset mode, so the full game needs a different host.';
  } else if (
    /Android/.test(navigator.userAgent) &&
    /Firefox|SamsungBrowser|OPR\/|EdgA|DuckDuckGo/.test(navigator.userAgent)
  ) {
    page.how = 'To play in your room, open this page in Chrome.';
  } else {
    page.how = 'To play in your room, open this page in the web browser on your headset.';
  }
  setPagePlay(true);
}

const disableStart = off => {
  enterButton.disabled = testButton.disabled = off;
};

// test: the smoothness test
const enterHeadset = async test => {
  const from = document.activeElement;
  let s = null;
  let started = false;
  let over = false;
  startAudio();
  troubleLine.textContent = '';
  disableStart(true);
  try {
    s = await navigator.xr.requestSession(game.headsetMode, {
      requiredFeatures: ['local-floor'],
      optionalFeatures: ['hand-tracking'],
    });
    const phone = s.interactionMode === 'screen-space';
    const slow = !phone && !s.frameRate && !s.supportedFrameRates?.length;
    renderer.xr.setFramebufferScaleFactor(slow && !test ? EASY_SIZE : 1);
    s.addEventListener('end', () => {
      over = true;
      if (started) backToPage();
    });
    await renderer.xr.setSession(s);
    if (over) throw new Error('It closed right away.');
    started = true;
    watchForReset();
    game.handheld = phone;
    game.easyHeadset = slow;
    scene.background = game.headsetMode === 'immersive-ar' ? null : NO_ROOM;
    const going = gameUnderway();
    setPagePlay(false);
    startPage.hidden = true;
    beginInHeadset(test, going);
  } catch (e) {
    // three puts the picture back when a session ends, but not to the right size if it never really began
    if (s) {
      try {
        await s.end();
      } catch {
        /* it is over already */
      }
      await new Promise(r => setTimeout(r));
    }

    // it closed while three was still starting it
    if (over && renderer.xr.isPresenting) {
      renderer.xr.isPresenting = false;
      renderer.xr.dispatchEvent({ type: 'sessionend' });
    }
    if (!started) {
      game.handheld = game.pointing = game.pinchEvents = false;
      hands.slice(0, MOUSE).forEach(releaseAllButtons);
      sharpen();
      fitPicture();
    }
    disableStart(false);
    if (from === enterButton || from === testButton) from.focus();
    explainTrouble(e);
  }
};

function beginInHeadset(test, going) {
  if (test) {
    reset();
    startTrial();
  } else {
    if (game.paused) {
      resumeGame();
    } else if (going) {
      bringGameAlong();
    } else {
      reset();
    }
    setPace(0);
  }
}

function backToPage() {
  const kept = !game.trial && !['ready', 'warm', 'hatch'].includes(game.stage);
  if (game.trial) endTrial();
  scene.background = null;
  startPage.hidden = false;
  disableStart(false);
  game.handheld = game.pointing = game.pinchEvents = pace.on = false;
  hands.forEach(releaseAllButtons);
  if (kept) {
    pauseGame();
  } else {
    reset();
  }
  greet();
  setTimeout(() => {
    placeNest();
    fitPicture();
  }, 50);
}

function explainTrouble(e) {
  troubleLine.textContent =
    (e.name === 'NotAllowedError' || e.name === 'SecurityError'
      ? 'The game needs permission to use your room and your hands. Try again and choose Allow. If nothing asks you, ' +
        "allow it in the browser's settings for this site."
      : 'The headset view did not start. Check that your headset is on and connected, then try again.' +
        (e.message ? ' (' + e.message + ')' : '')) +
    (page.play && gameUnderway() ? ' Your owl is fine, so you can also keep playing here.' : '');
  for (const x of [enterButton, troubleLine]) x.scrollIntoView({ block: 'nearest' });
}

enterButton.onclick = () => enterHeadset(false);
testButton.onclick = () => enterHeadset(true);
