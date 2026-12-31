// The worm that suggests a game.

import * as THREE from 'three';
import { game } from '../state.js';
import { clamp, vec } from '../helpers.js';
import { camera, onPage } from '../scene.js';
import { FONT, fuse, mat, mesh, sheet, smallBall } from '../shapes.js';
import { scratch } from '../world/sparks.js';
import { menu } from './state.js';
import { INK, SOLO } from './games.js';
import { menuSign, signs } from './sign-tree.js';
import { wormWaits } from './menu.js';

// The worm
const worm = new THREE.Group();
const wormHead = new THREE.Group();
const WORM_RINGS = 9;
const BEHIND = -0.0225; // so far behind the sign that even its glasses don't touch the board
const PAST_EDGE = 0.0145; // so far out that it doesn't touch the wooden rim, and can bend forward
const wormRings = new THREE.InstancedMesh(smallBall, mat(0xffffff), WORM_RINGS);
const BUBBLE_WIDE = 0.096;
const wormBubble = sheet(BUBBLE_WIDE, 0.045, worm, [0, 0, 0], 512);
const PIXEL = BUBBLE_WIDE / 512; // of the bubble's picture, in meters

// it lives behind the signs
menuSign.g.add(worm);
worm.add(wormRings, wormHead);
wormRings.frustumCulled = false;

{
  const pink = mat(0xf3a48f);
  const blush = mat(0xf07f7c);
  const dark = mat(0x4a2f25);
  const eye = mat(0xffffff);
  const pupil = mat(0x1a1722);
  const blue = mat(0x3f6fb5);
  for (let i = 0; i < WORM_RINGS; i++) wormRings.setColorAt(i, new THREE.Color(i % 2 ? 0xf9c6b1 : 0xf3a48f));
  mesh(smallBall, pink, wormHead, [0, 0, 0], [0.0142, 0.0136, 0.0134]);
  [-1, 1].forEach(s => {
    mesh(smallBall, eye, wormHead, [s * 0.0062, 0.003, 0.0109], [0.0046, 0.0052, 0.003]);
    mesh(smallBall, pupil, wormHead, [s * 0.0059, 0.0027, 0.0134], [0.0024, 0.0029, 0.0012]);
    mesh(smallBall, eye, wormHead, [s * 0.0059 + 0.0008, 0.0038, 0.0145], [0.0008, 0.0009, 0.0004]);
    mesh(
      new THREE.TorusGeometry(0.0066, 0.0009, 8, 24),
      dark,
      wormHead,
      [s * 0.0067, 0.003, 0.0135],
      [1, 1, 1],
      [0, s * 0.2, 0],
    );
    mesh(smallBall, blush, wormHead, [s * 0.0092, -0.0042, 0.0098], [0.0026, 0.0017, 0.0016]);
  });

  // glasses above, a smile, and a bow tie
  mesh(
    new THREE.TorusGeometry(0.0038, 0.0006, 6, 14, Math.PI),
    dark,
    wormHead,
    [0, -0.0035, 0.0132],
    [1, 1, 1],
    [0, 0, Math.PI],
  );
  [-1, 1].forEach(s =>
    mesh(smallBall, blue, wormHead, [s * 0.0056, -0.0142, 0.0085], [0.0052, 0.0036, 0.0022], [0, 0, s * 0.45]),
  );
  mesh(smallBall, blue, wormHead, [0, -0.0142, 0.0095], [0.0023, 0.0023, 0.0021]);
  fuse(wormHead);
}

const wormTurn = new THREE.Euler();
const scratchTurn = new THREE.Quaternion();

// The worm: peeks over the menu sign now and then, comes out beside the sign it suggests when the menu is open, and
// looks at whatever the player points to. picked: the sign it suggests. asks: the menu asks about a new egg.
export function animateWorm(picked, asks, dt) {
  const goal = menu.open ? (picked ?? signs[0]) : menuSign;
  if (worm.parent !== goal.g && menu.rise < 0.05) goal.g.add(worm);

  // it goes in behind the old sign before it comes out at the next one
  const there = worm.parent === goal.g;
  const home = there ? goal : [...signs, menuSign].find(b => b.g === worm.parent);
  const s = home.game?.at?.[0] ?? 0;
  const peek = menuSign.lit > 0.2 ? 0.42 : game.clock % 7 < 2.4 && !SOLO.includes(game.activity) ? 0.3 : 0;
  const up = !there || menu.u % 1 ? 0 : !menu.open ? peek : asks || home.out < 0.9 || wormWaits() ? 0 : 1;
  menu.rise += (up - menu.rise) * (1 - Math.exp((up > menu.rise ? -7 : -14) * dt));
  worm.visible = menu.rise > 0.02;
  if (!worm.visible) return;
  const r = menu.rise;

  // full: head and body get smaller together, or the body would hide the head on the way in
  const full = clamp(r * 2.5, 0.5, 1);
  const wave = t => Math.sin(game.clock * 2.2 + t * 2.4) * 0.0045 * t * r;

  // out to the side and up, or up and forward, so its face ends in front of the twig. duck: how far it has gone down
  // behind the menu sign
  const duck = 0.018 * (1 - clamp((r - 0.05) / 0.17, 0, 1));
  const way = s ? wayOut(-0.014, -0.014 + 0.061 * r, 0.8) : wayOut(-0.012 - duck, 0.07 * r - duck, 3.9);
  const curve = t => {
    const [out, front] = way(t);
    return s ? vec(s * out, 0.034 * r * (1 - Math.cos(t * 1.5)) + wave(t), front) : vec(wave(t), out, front);
  };
  worm.position.set((s * home.w) / 2, s ? 0 : home.h / 2, 0);
  drawWormBody(curve, s, full);
  const look = menu.over && menu.over !== home ? menu.over : null;
  wormHead.position.copy(curve(1)).add(vec(s * 0.004, 0.009, 0.002).multiplyScalar(full));
  wormHead.scale.setScalar(full);
  turnWormHead(look, s, dt);
  const talk = menu.open && !asks && !menu.hush && r > 0.8 ? 1 : 0;
  menu.talk += (talk - menu.talk) * (1 - Math.exp(-(talk ? 6 : 10) * dt));
  wormBubble.m.visible = menu.talk > 0.03;
  wormBubble.m.scale.setScalar(Math.max(0.001, menu.talk));
  if (wormBubble.m.visible) placeBubble(s);
}

// says: its words. side: of the owl, -1 or 1. inward: how far it had to move toward the owl, in pixels of its picture
const bubble = { says: '', side: 1, inward: 0 };

export function wormSays(says, side) {
  Object.assign(bubble, { says, side });
  drawBubble();
}

// Above the worm's head and a little farther out. In a narrow window or on a phone there is no room for that, so there
// it moves toward the owl until all of it is in the picture, in front of the sign above, and its tail leans over to the
// worm.
function placeBubble(s) {
  const at = wormBubble.m.position.copy(wormHead.position).add(vec(s * 0.012, 0.016 + 0.0225 * menu.talk, 0.004));
  if (onPage() && pastEdge(at)) at.z += 0.03;
  const inward = onPage() ? Math.ceil(pastEdge(at) / PIXEL / 8) * 8 : 0;
  at.x -= s * inward * PIXEL;
  if (inward === bubble.inward) return;
  bubble.inward = inward;
  drawBubble();
}

// how far a bubble with its middle here would reach past the side of the picture, in meters
function pastEdge(middle) {
  const p = worm.localToWorld(middle.clone()).applyMatrix4(camera.matrixWorldInverse);
  const edge = -p.z * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
  return Math.max(0, Math.abs(p.x) + BUBBLE_WIDE / 2 + 0.006 - edge);
}

// its tail points down at the worm
function drawBubble() {
  wormBubble.draw((x, w, h) => {
    const b = h - 44;
    const tip = clamp(w / 2 - bubble.side * (64 - bubble.inward), 34, w - 34);
    const tail = clamp(tip, 94, w - 94);
    x.fillStyle = '#ffffff';
    x.strokeStyle = INK;
    x.lineWidth = 8;
    x.lineJoin = 'round';
    x.beginPath();
    x.roundRect(8, 8, w - 16, b - 8, 60);
    x.fill();
    x.stroke();
    x.beginPath();
    x.moveTo(tail - 26, b - 6);
    x.lineTo(tip, h - 6);
    x.lineTo(tail + 26, b - 6);
    x.fill();
    x.beginPath();
    x.moveTo(tail - 26, b);
    x.lineTo(tip, h - 6);
    x.lineTo(tail + 26, b);
    x.stroke();
    x.fillStyle = INK;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `700 56px ${FONT}`;

    // everything is small where there is little room, so there the words fill the bubble
    const size = bubble.inward ? Math.min(84, (56 * (w - 72)) / x.measureText(bubble.says).width) : 56;
    x.font = `700 ${size}px ${FONT}`;
    x.fillText(bubble.says, w / 2, b / 2 + 7, w - 60);
  });
}

// The way its body lies: straight along the back of the board until it is past the edge, and only then forward, or it
// would come out through the wood. from, to: how far its tail and its head are past the edge; lean: how far it comes
// forward for every step out. Returns how far out and how far in front a part of it is, from 0 (tail) to 1 (head)
function wayOut(from, to, lean) {
  const bend = Math.min(to, PAST_EDGE);
  const rest = to - bend;
  const slope = rest * Math.hypot(1, lean);
  return t => {
    const done = t * (bend - from + slope);
    const k = slope ? clamp((done - (bend - from)) / slope, 0, 1) : 0;
    return [Math.min(from + done, bend) + rest * k, BEHIND + rest * lean * k];
  };
}

function drawWormBody(curve, s, full) {
  for (let i = 0; i < WORM_RINGS; i++) {
    const p = curve(i / (WORM_RINGS - 1));
    scratch.position.copy(p);
    scratch.rotation.set(0, 0, 0);
    scratch.scale
      .set(0.0105, 0.0095, 0.0105)
      .multiplyScalar(clamp(((s ? s * p.x : p.y) + 0.006) / 0.006, 0.001, 1) * full);
    scratch.updateMatrix();
    wormRings.setMatrixAt(i, scratch.matrix);
  }
  wormRings.instanceMatrix.needsUpdate = true;
}

// it looks at what the player points at
function turnWormHead(look, s, dt) {
  if (look && menu.open) {
    const at = worm.worldToLocal(look.g.getWorldPosition(vec())).sub(wormHead.position);
    wormTurn.set(
      clamp(-Math.atan2(at.y, 0.1) * 0.55, -0.4, 0.62),
      clamp(Math.atan2(at.x, 0.09), -0.95, 0.95),
      Math.sin(game.clock * 2.2) * 0.08,
    );
  } else {
    wormTurn.set(menu.open ? 0 : -0.2, menu.over ? -s * 0.7 : 0, Math.sin(game.clock * 2.2) * 0.12);
  }
  wormHead.quaternion.slerp(scratchTurn.setFromEuler(wormTurn), 1 - Math.exp(-9 * dt));
}
