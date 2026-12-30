// What is painted on the signs.

import { game } from '../state.js';
import { FONT } from '../shapes.js';
import { hats } from '../world/hats.js';
import { menu } from './state.js';
import { ICONS, INK, STAMPED } from './games.js';
import { keepSign, menuSign, signs, skipSign, sureSign } from './sign-tree.js';

// up to two lines, as large as fits
const fitLabel = (x, text, cx, cy, width, size) => {
  x.font = `700 ${size}px ${FONT}`;
  const lines = [''];
  text.split(' ').forEach(w => {
    const t = (lines.at(-1) + ' ' + w).trim();
    if (lines.at(-1) && x.measureText(t).width > width) {
      lines.push(w);
    } else {
      lines[lines.length - 1] = t;
    }
  });
  lines.forEach((l, i) => x.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * size * 1.08, width));
};

export function drawSign(b) {
  const id = b.game?.id;
  const playing = id && id === game.activity;
  const key = [b.title, playing, menu.inked.has(id), id === 'dress' && hats.some(y => y.isNew), b.sub].join();
  if (key === b.key) return;
  b.key = key;
  b.label.draw((x, w, h) => {
    x.fillStyle = x.strokeStyle = b === menuSign ? '#ffffff' : INK;
    x.textBaseline = 'middle';
    if (b.game) {
      drawGame(x, b, playing, w, h);
    } else if (b.sub) {
      x.textAlign = 'center';
      x.font = `700 66px ${FONT}`;
      x.fillText(b.title, w / 2, h * 0.36 + 4, w - 40);
      x.globalAlpha = 0.8;
      fitLabel(x, b.sub, w / 2, h * 0.72, w - 40, 50);
    } else {
      x.textAlign = 'center';
      fitLabel(x, b.title, w / 2, h / 2 + 4, w - 50, b.title.length > 6 ? 94 : 150);
    }
  });
}

// its picture, its name, the stamp, and whether there is a new hat
function drawGame(x, b, playing, w, h) {
  const id = b.game.id;
  const stamped = STAMPED.includes(b.game);
  x.save();
  x.translate(82, h / 2);
  x.scale(1.5, 1.5);
  ICONS[id](x);
  x.restore();
  x.textAlign = 'left';
  fitLabel(
    x,
    !playing ? b.title : b.game.away ? 'Put away' : 'Stop playing',
    162,
    h / 2 + 4,
    stamped ? 322 : 440,
    stamped ? 62 : 88,
  );
  if (!stamped) return;
  if (menu.inked.has(id)) {
    drawStamp(x, w - 78, h / 2);
  } else {
    drawStampPlace(x, w - 78, h / 2);
  }
  if (id === 'dress' && hats.some(y => y.isNew)) {
    drawNewHat(x, w);
  }
}

function drawStampPlace(x, cx, cy) {
  x.globalAlpha = 0.4;
  x.lineWidth = 5;
  x.setLineDash([13, 12]);
  x.beginPath();
  x.arc(cx, cy, 50, 0, 7);
  x.stroke();
}

// a round ink stamp with an owl's footprint
function drawStamp(x, cx, cy) {
  x.translate(cx, cy);
  x.rotate(-0.22);
  x.fillStyle = x.strokeStyle = '#c23a30';
  x.globalAlpha = 0.92;
  x.lineWidth = 8;
  x.beginPath();
  x.arc(0, 0, 54, 0, 7);
  x.stroke();
  x.lineWidth = 3;
  x.beginPath();
  x.arc(0, 0, 43, 0, 7);
  x.stroke();
  x.lineCap = 'round';
  x.lineWidth = 13;
  [
    [-20, -17],
    [0, -27],
    [20, -17],
    [0, 24],
  ].forEach(([a, c]) => {
    x.beginPath();
    x.moveTo(0, 4);
    x.lineTo(a, c);
    x.stroke();
  });
}

function drawNewHat(x, w) {
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalAlpha = 1;
  x.setLineDash([]);
  x.fillStyle = '#c23a22';
  x.beginPath();
  x.roundRect(w - 172, 8, 164, 62, 31);
  x.fill();
  x.fillStyle = '#ffffff';
  x.textAlign = 'center';
  x.font = `700 44px ${FONT}`;
  x.fillText('New hat', w - 90, 41, 146);
}

export const drawSigns = () => [...signs, sureSign, keepSign, menuSign, skipSign].forEach(drawSign);
