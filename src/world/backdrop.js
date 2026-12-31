// The clearing in the woods behind the game when it is played on the page. It is painted once for each size of the
// picture, so it costs nothing while playing, and it is quiet in the middle, where the signs are. In a headset there is
// the room instead.

import { fixedDice } from '../helpers.js';

// far, mid, near: the trees from the horizon to the edge of the clearing. big: a large tree and the light on it
const DAY = {
  sky: ['#8ec6e0', '#cfe6e2', '#fbf0d3'],
  far: '#bfdcc4',
  mid: '#a5cda6',
  near: '#86b886',
  trunk: '#a98d74',
  ground: ['#b9d9a2', '#94c284', '#6fa765'],
  big: ['#5f9d5c', '#74b166', '#8cc474'],
  bigTrunk: '#7a5640',
  light: [255, 248, 220],
  glow: [0.85, 0.45],
  grass: ['#5c9656', '#82b96b'],
  flowers: ['#fff8e6', '#f7b9c9', '#ffe08a'],
};
const NIGHT = {
  sky: ['#27304f', '#3d4c7a', '#7f7f9f'],
  far: '#5d6d90',
  mid: '#475a7c',
  near: '#364a68',
  trunk: '#34405f',
  ground: ['#48617a', '#365066', '#27394f'],
  big: ['#223650', '#2b445c', '#35546a'],
  bigTrunk: '#2a2d47',
  light: [244, 205, 160],
  glow: [0.3, 0.16],
  grass: ['#22374a', '#3a5a68'],
  flowers: ['#c9d4f2', '#c4b0e0', '#e2d6b0'],
  stars: 70,
};

const addCanvas = () => {
  const c = document.createElement('canvas');
  c.className = 'clearing';
  document.getElementById('stage').append(c);
  return c;
};
const [dayPicture, nightPicture] = [addCanvas(), addCanvas()];
const clearing = { wide: 0, high: 0, unit: 0, dark: 0, nightIsPainted: false };
nightPicture.style.opacity = 0;

// w, h: how large the picture is on the page. need: how many meters fit in its height, at the nest
export function fitClearing(w, h, need) {
  // it is soft anyway, so it doesn't need every pixel of a large screen
  const k = Math.min(devicePixelRatio, 2, Math.sqrt(2.5e6 / (w * h)));
  const [wide, high] = [Math.round(w * k), Math.round(h * k)];
  const unit = high / need;
  for (const c of [dayPicture, nightPicture]) {
    c.style.width = w + 'px';
    c.style.height = h + 'px';
  }
  if (wide === clearing.wide && high === clearing.high && unit === clearing.unit) return;
  Object.assign(clearing, { wide, high, unit, nightIsPainted: false });
  paintClearing(dayPicture, DAY);
  darkenClearing(clearing.dark);
}

// the night hunt. k: 0 day, 1 night
export function darkenClearing(k) {
  clearing.dark = k;
  if (k && !clearing.nightIsPainted) {
    paintClearing(nightPicture, NIGHT);
    clearing.nightIsPainted = true;
  }
  const seen = String(Math.round(k * 100) / 100);
  if (nightPicture.style.opacity !== seen) nightPicture.style.opacity = seen;
}

// Everything is placed in meters from the nest across the picture, and as a part of its height from the top down, so the
// clearing looks the same on a wide screen and on a phone.
// brush: x what to paint with, look the colors, dice always the same, half how many meters there are to each side
function paintClearing(canvas, look) {
  canvas.width = clearing.wide;
  canvas.height = clearing.high;
  const x = canvas.getContext('2d');
  const { wide, high, unit } = clearing;
  const brush = {
    x,
    look,
    dice: fixedDice(29),
    half: wide / 2 / unit,
    across: m => wide / 2 + m * unit,
    down: v => v * high,
  };
  paintSky(brush);
  paintHill(brush, 0.475, 0.05, look.far, 1);
  paintWoods(brush, { base: 0.475, size: 0.13, gap: 0.055, firs: 0.45, color: look.far });
  paintHill(brush, 0.5, 0.02, look.mid, 2.4);
  paintWoods(brush, { base: 0.505, size: 0.17, gap: 0.085, firs: 0.35, color: look.mid });
  paintMeadow(brush);
  if (brush.half > 0.62) {
    const m = Math.max(0.68, brush.half - 0.13);
    bigTree(brush, -m, 0.46);
    bigTree(brush, m + 0.02, 0.42);
  }
  paintGrass(brush);
}

const oval = (x, a, b, wide, high = wide) => {
  x.beginPath();
  x.ellipse(a, b, wide, high, 0, 0, 7);
  x.fill();
};

function shades({ x, down }, colors, from, to) {
  const g = x.createLinearGradient(0, down(from), 0, down(to));
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  return g;
}

function paintSky(brush) {
  const { x, look, down } = brush;
  const { wide, high } = clearing;
  x.fillStyle = shades(brush, look.sky, 0, 0.52);
  x.fillRect(0, 0, wide, high);
  const dice = fixedDice(77);
  for (let i = 0; i < (look.stars ?? 0); i++) {
    x.fillStyle = `rgba(255,244,214,${dice(0.25, 0.8)})`;
    oval(x, dice(0, wide), down(dice(0, 0.3)), dice(0.0006, 0.0017) * high);
  }
  paintLight(brush, 0.42, 0.62, look.glow[0]);
}

// soft light in the middle of the clearing
function paintLight({ x, look, across, down }, v, size, strong) {
  const g = x.createRadialGradient(across(0), down(v), 0, across(0), down(v), size * clearing.unit);
  g.addColorStop(0, `rgba(${look.light},${strong})`);
  g.addColorStop(1, `rgba(${look.light},0)`);
  x.fillStyle = g;
  x.fillRect(0, 0, clearing.wide, clearing.high);
}

function paintHill({ x, half, across, down }, base, high, color, shift) {
  x.fillStyle = color;
  x.beginPath();
  x.moveTo(0, clearing.high);
  for (let i = 0; i <= 40; i++) {
    const m = (i / 20 - 1) * half;
    const up = high * (0.5 + 0.5 * Math.sin(m * 2.1 + shift) + 0.3 * Math.sin(m * 4.7 + shift * 2));
    x.lineTo(across(m), down(base - up));
  }
  x.lineTo(clearing.wide, clearing.high);
  x.fill();
}

// a row of trees that get smaller toward the middle: that is the way out of the clearing. firs: which part of them
function paintWoods(brush, { base, size, gap, firs, color }) {
  const { dice, half } = brush;
  for (let m = -half - 0.1; m < half + 0.1; m += gap * dice(0.75, 1.25)) {
    const s = size * dice(0.8, 1.2) * (0.62 + 0.55 * Math.min(1, Math.abs(m) / 0.55));
    const draw = dice(0, 1) < firs ? fir : roundTree;
    draw(brush, m, base + dice(-0.004, 0.006), s, color);
  }
}

// trees as simple as from far away. m, base: where they stand, s: how tall they are, in meters
function roundTree({ x, across, down }, m, base, s, color, trunk = color) {
  const k = s * clearing.unit;
  const [a, b] = [across(m), down(base)];
  x.fillStyle = trunk;
  x.fillRect(a - 0.045 * k, b - 0.5 * k, 0.09 * k, 0.52 * k);
  x.fillStyle = color;
  oval(x, a, b - 0.72 * k, 0.3 * k, 0.285 * k);
  oval(x, a - 0.22 * k, b - 0.56 * k, 0.21 * k, 0.2 * k);
  oval(x, a + 0.22 * k, b - 0.58 * k, 0.22 * k, 0.21 * k);
  oval(x, a + 0.04 * k, b - 0.94 * k, 0.19 * k, 0.18 * k);
}

function fir({ x, across, down }, m, base, s, color) {
  const k = s * clearing.unit;
  const [a, b] = [across(m), down(base)];
  x.fillStyle = color;
  for (const [low, wide, tall] of [
    [0.12, 0.27, 0.5],
    [0.42, 0.21, 0.42],
    [0.7, 0.14, 0.36],
  ]) {
    x.beginPath();
    x.moveTo(a - wide * k, b - low * k);
    x.quadraticCurveTo(a, b - (low - 0.05) * k, a + wide * k, b - low * k);
    x.lineTo(a, b - (low + tall) * k);
    x.fill();
  }
  x.fillRect(a - 0.025 * k, b - 0.15 * k, 0.05 * k, 0.17 * k);
}

function paintMeadow(brush) {
  const { x, look, dice, half, across, down } = brush;
  const { wide, high, unit } = clearing;
  x.fillStyle = shades(brush, look.ground, 0.5, 1);
  x.beginPath();
  x.moveTo(0, high);
  x.lineTo(0, down(0.52));
  x.quadraticCurveTo(wide / 2, down(0.488), wide, down(0.52));
  x.lineTo(wide, high);
  x.fill();

  // the nearest trees have fixed places, beside the signs
  if (half > 0.5) {
    roundTree(brush, -0.6, 0.53, 0.2, look.near, look.trunk);
    roundTree(brush, 0.58, 0.53, 0.23, look.near, look.trunk);
    fir(brush, 0.47, 0.53, 0.15, look.near);
    roundTree(brush, -0.48, 0.53, 0.14, look.near, look.trunk);
    roundTree(brush, -0.93, 0.53, 0.22, look.near, look.trunk);
    fir(brush, 0.95, 0.53, 0.2, look.near);
  }
  paintLight(brush, 0.5, 0.5, look.glow[1]);

  // soft bands of light and shade in the grass
  x.globalAlpha = 0.22;
  for (let i = 0; i < 9; i++) {
    x.fillStyle = look.ground[i % 2 ? 0 : 2];
    const [a, b] = [across(dice(-half, half)), down(dice(0.6, 0.98))];
    oval(x, a, b, dice(0.15, 0.4) * unit, dice(0.006, 0.014) * high);
  }
  x.globalAlpha = 1;
}

// round shapes that make up a large tree: [to the side, up, how large], and the lighter ones on top of them
const CROWN = [
  [
    [0, 0.95, 0.42],
    [-0.32, 0.74, 0.29],
    [0.33, 0.76, 0.28],
    [0.1, 1.24, 0.28],
    [-0.2, 1.16, 0.27],
  ],
  [
    [-0.1, 0.98, 0.3],
    [0.2, 0.86, 0.22],
    [-0.3, 0.78, 0.2],
    [0.05, 1.22, 0.2],
  ],
  [
    [-0.16, 1.05, 0.17],
    [0.14, 0.95, 0.12],
    [-0.32, 0.82, 0.1],
  ],
];

// a large tree at the side of the picture, when there is room for it
function bigTree({ x, look, across, down }, m, s) {
  const k = s * clearing.unit;
  const [a, b] = [across(m), down(0.86)];
  x.fillStyle = look.bigTrunk;
  x.beginPath();
  x.moveTo(a - 0.05 * k, b - 0.9 * k);
  x.quadraticCurveTo(a - 0.045 * k, b - 0.1 * k, a - 0.12 * k, b);
  x.lineTo(a + 0.12 * k, b);
  x.quadraticCurveTo(a + 0.045 * k, b - 0.1 * k, a + 0.05 * k, b - 0.9 * k);
  x.fill();
  const side = -Math.sign(m);
  CROWN.forEach((list, i) => {
    x.fillStyle = look.big[i];
    for (const [c, d, r] of list) oval(x, a + c * k * side, b - d * k, r * k, r * k * 0.95);
  });
}

// grass and flowers near the bottom, but not behind the small signs
function paintGrass(brush) {
  const { x, look, dice, half, across, down } = brush;
  for (let i = 0; i < 60; i++) {
    const [m, v] = [dice(-half, half), dice(0.72, 1)];
    if (Math.abs(m) < 0.2 || (Math.abs(m) < 0.4 && v < 0.9)) continue;
    const s = (0.012 + 0.03 * (v - 0.7)) * clearing.unit;
    const [a, b] = [across(m), down(v)];
    x.fillStyle = look.grass[i % 2];
    for (let k = -2; k <= 2; k++) {
      x.beginPath();
      x.moveTo(a + (k * 0.22 - 0.1) * s, b);
      x.lineTo(a + (k * 0.22 + 0.1) * s, b);
      x.lineTo(a + k * 0.42 * s, b - s * (1.1 - 0.15 * k * k));
      x.fill();
    }
    if (i % 3 === 0) flower(x, a + s * 0.9, b - s * 0.7, s * 0.17, look.flowers[(i / 3) % 3]);
  }
}

function flower(x, a, b, r, color) {
  x.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const t = (i / 5) * Math.PI * 2;
    oval(x, a + Math.cos(t) * r, b + Math.sin(t) * r, r * 0.75);
  }
  x.fillStyle = '#f3b94a';
  oval(x, a, b, r * 0.6);
}
