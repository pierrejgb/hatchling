// Smoothness in the headset.

import * as THREE from 'three';
import { game } from '../state.js';
import { sum } from '../helpers.js';
import { renderer, root } from '../scene.js';
import { mesh } from '../shapes.js';
import { oddities } from '../input/believable.js';
import { lastCall } from '../input/palm.js';
import { heightInWords } from './try-height.js';

// Smoothness in the headset. Browsers that offer the controls are asked for 90 pictures a second at full sharpness, and
// the game steps down if the headset can't keep up. Others, such as both versions of Wolvic, offer no such controls, so
// there the size of the picture is chosen beforehand (EASY_SIZE). Those built on Chromium get the full size, and those
// built on Firefox a smaller one, to be sure it stays smooth. Add ?fps to the page's address to see how it is doing
// while playing, and to get a smoothness test on the start page.
export const EASY_SIZE = /Firefox\//.test(navigator.userAgent) ? 0.8 : 1;

const PACES = [
  [90, 0],
  [90, 1],
  [72, 1],
]; // [pictures per second, how much the edges of the view may blur: 0 to 1]

export const pace = {
  at: 0, // which of PACES
  on: false,
  bad: 0, // how many times in a row it was too slow
  wait: 0, // seconds until measuring starts
  share: 0, // how many pictures came late
  rate: 0, // how often the screen refreshes
  gaps: [], // seconds between pictures
  busy: 0, // seconds the game worked on them
};

// how often the screen refreshes. Not every browser says, but the shortest gaps between pictures show it.
export function screenRate(gaps) {
  const told = renderer.xr.getSession()?.frameRate;
  if (told) return told;
  const short = [...gaps].sort((a, b) => a - b).slice(0, Math.ceil(gaps.length / 2));

  // the middle of the shorter half
  const typical = 1 / short[short.length >> 1];
  return [60, 72, 90, 120].reduce((a, b) => (Math.abs(b - typical) < Math.abs(a - typical) ? b : a));
}

export const rating = (gaps, rate) => ({
  speed: gaps.length / sum(gaps),
  late: gaps.filter(g => g > 1.5 / rate).length / gaps.length,
});

export function setPace(i) {
  const s = renderer.xr.getSession();
  if (!s) return;

  // give a change two seconds to settle
  Object.assign(pace, { at: i, on: true, bad: 0, wait: 2, gaps: [], busy: 0 });
  renderer.xr.setFoveation(PACES[i][1]);
  const best = Math.max(0, ...[...(s.supportedFrameRates ?? [])].filter(r => r <= PACES[i][0] + 1));
  if (best && best !== s.frameRate) s.updateTargetFrameRate?.(best)?.catch(() => {});
}

// seconds since the last picture, and how long the game worked on it
export function watchPace(gone, busy) {
  // pauses and the headset's own menu don't count
  if (!pace.on || gone > 0.5 || renderer.xr.getSession()?.visibilityState !== 'visible') return;
  if (pace.wait > 0) {
    pace.wait -= gone;
    return;
  }
  pace.gaps.push(gone);
  pace.busy += busy;
  if (sum(pace.gaps) < 2) return;
  const told = renderer.xr.getSession().frameRate;
  pace.rate = told || Math.max(pace.rate, screenRate(pace.gaps));
  const { speed, late } = rating(pace.gaps, pace.rate);
  pace.share = late;
  pace.bad = late > 0.1 || speed < pace.rate * 0.9 ? pace.bad + 1 : 0;
  if (readout) {
    drawReadout(speed, pace.busy / pace.gaps.length);

    // painting those letters takes time too, which isn't the game's
    pace.wait = 0.05;
  }
  pace.gaps = [];
  pace.busy = 0;
  if (!game.easyHeadset && pace.bad > 2 && pace.at < PACES.length - 1) setPace(pace.at + 1);
}

export const readout = /[?&](fps|height)\b/.test(location.search) ? document.createElement('canvas') : null;
let drawReadout;
let readoutSign;

if (readout) {
  readout.width = 1024;
  readout.height = 184;
  const x = readout.getContext('2d');
  const t = new THREE.CanvasTexture(readout);
  t.colorSpace = THREE.SRGBColorSpace;
  readoutSign = mesh(
    new THREE.PlaneGeometry(0.4, (0.4 * 184) / 1024),
    new THREE.MeshBasicMaterial({ map: t }),
    root,
    [0, 0.511, -0.12],
  );
  drawReadout = (speed, busy) => {
    x.fillStyle = '#181c32';
    x.fillRect(0, 0, 1024, 184);
    x.fillStyle = '#ffffff';
    x.font = '500 50px system-ui, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';

    // the newer way of drawing doesn't say, but there three smooths the edges itself
    const edges = (renderer.xr.getBaseLayer()?.antialias ?? true) ? 'smooth' : 'rough';
    x.fillText(
      [
        `${speed.toFixed(0)} of ${pace.rate.toFixed(0)} per second`,
        `${(pace.share * 100).toFixed(0)}% late`,
        `${(busy * 1000).toFixed(1)} ms`,
        game.easyHeadset ? `size ${EASY_SIZE * 100}%` : `setting ${pace.at + 1}`,
        `${edges} edges`,
      ].join(' · '),
      512,
      40,
      990,
    );
    const odd = Object.entries(oddities.list);
    x.font = '500 40px system-ui, sans-serif';
    x.fillStyle = odd.length ? '#ffd37a' : '#9aa3c7';
    x.fillText(
      odd.length
        ? 'Hands ignored: ' + odd.map(([k, n]) => `${k} ${n}×`).join(', ') + '. Last: ' + oddities.last
        : 'No strange hand readings so far',
      512,
      94,
      990,
    );
    x.fillStyle = '#9aa3c7';
    const called = lastCall.text ? 'Owl called by ' + lastCall.text : 'Nobody has called the owl yet';
    x.fillText(heightInWords() ?? called, 512, 146, 990);
    t.needsUpdate = true;
  };
}
