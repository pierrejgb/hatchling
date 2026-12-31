// Captions, and bringing the panel to a player who has turned away.

import { game, page } from './state.js';
import { clamp, vec } from './helpers.js';
import { onPage, onStartPage, renderer } from './scene.js';
import { firstName } from './owl/links.js';
import { headAt } from './owl/state.js';
import { menu } from './menu/state.js';
import { gaze, headPos, turnedFrom } from './input/hands.js';
import { panel, panelAt, panelHome, panelInk, panelSize, panelTex, panelTurn } from './panel.js';
import { seek } from './games/hide-and-seek.js';
import { HAS_MOUSE } from './page/elements.js';
import { pageWords } from './page/words.js';
import { showWords, usingButtons } from './page/speech.js';

let captionKey = '';

// The next caption is drawn again, also when it says the same
export const forgetCaption = () => {
  captionKey = '';
};

// The panel lives over the nest. Players who turn away and can't see it get it in front of them once they stop turning;
// it never chases a moving head.
export const panelReading = {
  key: '', // the caption that is being read
  read: 0, // seconds it has been in view
  lost: 0, // seconds it has been out of view
  back: 0, // seconds the player has been looking at the nest again
  was: vec(0, 0, -1), // where the player looked in the last frame
  turning: 0, // how fast the player is turning, smoothed
};

// about a meter in front, a little below or above eye level, wherever it doesn't cover the owl
export function bringPanel(dir) {
  const flat = dir.clone().setY(0);
  if (flat.length() < 0.2) return;
  flat.normalize();
  const owlward = headAt().sub(headPos);
  const [low, high] = [-0.3, 0.24].map(y =>
    headPos
      .clone()
      .add(flat)
      .add(vec(0, y, 0)),
  );
  const clear = p => p.clone().sub(headPos).angleTo(owlward);
  const spot = clear(low) > 0.32 || clear(low) > clear(high) ? low : high;
  if (spot.distanceTo(panelAt) > 0.3) panelAt.copy(spot);
  panelReading.lost = panelReading.back = 0;
}

export function movePanel(dt) {
  const at = panel.position;
  const ink = panel.material;
  if (!renderer.xr.isPresenting) {
    at.copy(panelHome);
    panelAt.copy(panelHome);
    panel.rotation.set(0, 0, 0);
    panel.scale.setScalar(panelSize);
    ink.opacity = 1;
    return;
  }
  panelReading.turning +=
    (gaze.angleTo(panelReading.was) / Math.max(dt, 0.004) - panelReading.turning) * (1 - Math.exp(-6 * dt));
  panelReading.was.copy(gaze);

  // front: standing where the panel over the nest can be read
  const front =
    headPos
      .clone()
      .sub(panelHome)
      .normalize()
      .dot(vec(Math.sin(panelTurn), 0, Math.cos(panelTurn))) > 0.25;
  const home = panelAt.equals(panelHome);
  watchReader(front, home, dt);
  const jump = at.distanceTo(panelAt) > 0.25;

  // it fades out and in again somewhere else, rather than flying through the room
  ink.opacity = clamp(ink.opacity + (jump ? -5 : 4) * dt, 0, 1);
  if (!jump) {
    at.lerp(panelAt, 1 - Math.exp(-5 * dt));
  } else if (!ink.opacity) {
    at.copy(panelAt);
  }
  const away = at.distanceTo(panelHome) > 0.02;
  panel.rotation.set(
    away ? 0 : panelSize > 1 ? 0.2 : -0.08,
    away ? Math.atan2(headPos.x - at.x, headPos.z - at.z) : panelTurn,
    0,
    'YXZ',
  );
  if (ink.opacity < 0.05 || !away) panel.scale.setScalar(away || at.distanceTo(panelAt) > 0.25 ? 1 : panelSize);
}

// how long the player has been reading, and whether the panel has to come to them
function watchReader(front, home, dt) {
  const wide = game.handheld ? 0.3 : 0.6;
  if (panelReading.key !== captionKey) {
    panelReading.key = captionKey;
    panelReading.read = 0;
  }
  if (turnedFrom(panel.position) < wide && (front || !home)) {
    panelReading.read += dt;
    panelReading.lost = 0;
  } else if (panelReading.turning < 0.6) {
    panelReading.lost += dt;
  }

  // something new to read, or a player who may be lost
  if (
    game.stage !== 'ready' &&
    !game.trial &&
    panelReading.lost > (panelReading.read < 1.5 ? 1 : game.stage === 'hide' ? 2.5 : Infinity)
  ) {
    bringPanel(gaze);
  }
  panelReading.back =
    !home && front && turnedFrom(panelHome) < 0.4 && !(game.stage === 'hide' && seek.phase === 'found')
      ? panelReading.back + dt
      : 0;
  if (panelReading.back > 0.8) panelAt.copy(panelHome);
}

// dots: how many of them are done; step: { id, facts }, for captions that say it in another way on the page
// (PAGE_WORDS)
export function caption(title, text, dots = -1, of = 5, step = null) {
  // the start page has no captions, and the smoothness test or the open menu has the panel to itself
  if (onStartPage() || (game.trial && !game.trial.saying) || (menu.open && !menu.saying)) return;
  let aloud;
  if (onPage() && page.play) {
    [title, text, aloud] = pageWords(title, text, step, {
      first: firstName(),
      seen: page.show || usingButtons(),
      click: HAS_MOUSE,
    });
  }
  const key = [title, text, dots, of, aloud].join('|');
  if (key === captionKey) return;
  captionKey = key;
  drawCaption(title, text, dots, of);
  if (aloud) {
    showWords(title, text, aloud);
  } else {
    document.getElementById('live').textContent = title + '. ' + text;
  }
}

function drawCaption(title, text, dots, of) {
  panelInk.clearRect(0, 0, 1024, 380);
  panelInk.fillStyle = 'rgba(24,28,50,0.93)';
  panelInk.beginPath();
  panelInk.roundRect(8, 8, 1008, 364, 48);
  panelInk.fill();
  panelInk.textAlign = 'center';
  panelInk.fillStyle = '#ffd37a';
  panelInk.font = '700 74px system-ui, sans-serif';
  panelInk.fillText(title, 512, 108, 940);
  panelInk.fillStyle = '#ffffff';
  panelInk.font = '500 48px system-ui, sans-serif';
  const lines = [''];
  text.split(' ').forEach(w => {
    const t = (lines.at(-1) + ' ' + w).trim();
    if (panelInk.measureText(t).width > 900) {
      lines.push(w);
    } else {
      lines[lines.length - 1] = t;
    }
  });
  lines.slice(0, 3).forEach((l, i) => panelInk.fillText(l, 512, 188 + i * 60));
  if (dots >= 0) {
    for (let i = 0; i < of; i++) {
      panelInk.fillStyle = i < dots ? '#ffd37a' : i === dots ? '#ffffff' : '#59628a';
      panelInk.beginPath();
      panelInk.arc(512 + (i - (of - 1) / 2) * 44, 340, i === dots ? 12 : 9, 0, 7);
      panelInk.fill();
    }
  }
  panelTex.needsUpdate = true;
}
