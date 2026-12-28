// The smoothness test, only with ?fps.

import { game } from '../state.js';
import { camera, renderer, root, scene } from '../scene.js';
import { egg } from '../world/egg.js';
import { owl } from '../owl/state.js';
import { panel } from '../panel.js';
import { caption } from '../caption.js';
import { pace, rating, screenRate, setPace } from './pace.js';
import { setStage } from '../games/play.js';
import { startHunt } from '../games/night-hunt.js';

// Shows the finished owl in different ways for a few seconds each and measures every one. Tells apart "the game is too
// heavy" from "the browser is slow".

// [name, show the game?, picture size, smooth edges?, open the night window?]
const TESTS = [
  ['Sign only', false, 1, true],
  ['Whole game', true, 1, true],
  ['Whole game, rough edges', true, 1, false],
  ['Whole game, 80% size', true, 0.8, true],
  ['Whole game, 60% size', true, 0.6, true],
  ['Sign only, 60% size', false, 0.6, true],
  ['Night hunt', true, 1, true, true],
];

export function startTrial() {
  const base = renderer.xr.getBaseLayer();

  // some browsers can't change the picture size while running
  const canSwap = typeof XRWebGLLayer !== 'undefined' && base instanceof XRWebGLLayer;
  setPace(0);
  pace.on = false;
  game.trial = {
    i: -1,
    t: 0,
    gaps: [],
    busy: 0,
    list: canSwap ? TESTS : TESTS.filter(t => t[2] === 1 && t[3]),
    done: [],
    base,
    size: [base.framebufferWidth ?? base.textureWidth, base.framebufferHeight ?? base.textureHeight],
  };
}

function nextTrial() {
  game.trial.i++;
  game.trial.t = 0;
  game.trial.gaps = [];
  game.trial.busy = 0;
  const now = game.trial.list[game.trial.i];
  const s = renderer.xr.getSession();
  if (!now) {
    s.end();
    return;
  }
  if (now[4]) startHunt();
  const [title, , size, smooth] = now;
  const was = game.trial.list[game.trial.i - 1];
  game.trial.saying = true;
  caption(
    `Test ${game.trial.i + 1} of ${game.trial.list.length}`,
    title + '. Slowly look left and right until the test ends.',
  );
  game.trial.saying = false;
  if (game.trial.list === TESTS && was && (was[2] !== size || was[3] !== smooth)) {
    s.updateRenderState({
      baseLayer:
        size === 1 && smooth
          ? game.trial.base
          : new XRWebGLLayer(s, renderer.getContext(), {
              alpha: true,
              depth: true,
              stencil: false,
              antialias: smooth,
              framebufferScaleFactor: size,
            }),
    });
  }
}

export function watchTrial(gone, busy) {
  if (gone > 0.5 || renderer.xr.getSession()?.visibilityState !== 'visible') return;

  // first the nest finds its place in front of the player, then the grown owl appears in it
  if (game.trial.i < 0) {
    if (game.stage === 'ready' && game.stageTime > 0.8) {
      setStage('finale');
      egg.visible = false;
      Object.assign(owl, { size: 1.4, sizeTo: 1.4, grow: 1, growTo: 1 });
      nextTrial();
    }
    return;
  }
  game.trial.t += gone;
  if (game.trial.t < 3) return;
  game.trial.gaps.push(gone);
  game.trial.busy += busy;
  if (game.trial.t > 9) {
    game.trial.done.push({
      title: game.trial.list[game.trial.i][0],
      gaps: game.trial.gaps,
      busy: game.trial.busy / game.trial.gaps.length,
    });
    nextTrial();
  }
}

// like the normal drawing, but into the picture being tested
export function drawTrial(frame) {
  const layer = renderer.xr.getSession()?.renderState.baseLayer;
  const hidden = game.trial.list[game.trial.i]?.[1] ? [] : root.children.filter(o => o !== panel && o.visible);
  if (layer && layer !== game.trial.base) {
    const t = renderer.getRenderTarget();
    const views = frame.getViewerPose(renderer.xr.getReferenceSpace())?.views ?? [];
    const w = layer.framebufferWidth;
    const h = layer.framebufferHeight;
    t.width = w;
    t.height = h;
    t.viewport.set(0, 0, w, h);
    t.scissor.set(0, 0, w, h);
    renderer.setRenderTargetFramebuffer(t, layer.framebuffer);
    renderer.setRenderTarget(t);
    renderer.xr.getCamera().cameras.forEach((c, i) => {
      const v = views[i] && layer.getViewport(views[i]);
      if (v) c.viewport.set(v.x, v.y, v.width, v.height);
    });
  }
  panel.visible = true;
  hidden.forEach(o => {
    o.visible = false;
  });
  renderer.render(scene, camera);
  hidden.forEach(o => {
    o.visible = true;
  });
}

// the results wait on the page for when the headset view closes
export function endTrial() {
  const { done, size } = game.trial;
  const rate = done.length ? Math.max(...done.map(d => screenRate(d.gaps))) : 0;
  game.trial = null;
  const out = document.getElementById('results');
  out.hidden = false;
  const browser = navigator.userAgent.match(/(Firefox|OculusBrowser|Chrome)\/\d+/)?.[0] ?? 'unknown';
  out.textContent = done.length
    ? [
        'Smoothness test results',
        `Screen: ${rate.toFixed(0)} pictures per second`,
        `Browser: ${browser}, full picture ${size.join(' × ')}`,
        '',
        ...done.map((d, i) => {
          const r = rating(d.gaps, rate);
          const late = (r.late * 100).toFixed(0);
          const busy = (d.busy * 1000).toFixed(1);
          return `${i + 1}. ${d.title}: ${r.speed.toFixed(0)} per second, ${late}% late, ${busy} ms`;
        }),
      ].join('\n')
    : 'The smoothness test stopped before the first result.';
}
