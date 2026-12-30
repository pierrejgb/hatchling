// How the sign tree grows, turns and folds away.

import { game } from '../state.js';
import { clamp, smooth } from '../helpers.js';
import { growBranch } from '../world/branches.js';
import { BELL_AT, menu, SIGN_AT } from './state.js';
import { SOLO } from './games.js';
import { branches, keepSign, menuSign, menuTree, signs, skipSign, sureSign, twigs } from './sign-tree.js';
import { animateBell, bell } from './bell.js';
import { animateWorm } from './worm.js';
import { drawSign } from './draw.js';
import { animateNestSigns, HANGING } from './nest-signs.js';
import { animateDoneSign, doneButton } from './done-sign.js';
import { canSkip } from './menu.js';
import { canPutAway } from '../games/play.js';
import { hunt } from '../games/night-hunt.js';
import { nestSignsOut } from '../games/cozy-nest.js';

export function animateMenu(dt) {
  const side = menu.open ? menu.side : 0;
  const moves = Math.abs(menuTree.rotation.y - side) > 0.01;

  // to face another way, everything folds up, turns and grows again
  const hides = moves && !menu.u;
  const egging = canSkip();
  const nestNow = nestSignsOut();
  growTwigs(
    hides,
    egging,
    nestNow.some(b => HANGING.includes(b)),
    dt,
  );
  if (hides && Math.max(menu.size, menu.left) < 0.04) menuTree.rotation.y = side;
  animateBellSign(dt);
  animateDoneSign(canPutAway() || nestNow.includes(doneButton), dt);
  animateNestSigns(menu.left > 0.75 ? nestNow : nestNow.filter(b => !HANGING.includes(b)), dt);
  skipSign.out = game.grown ? 0 : menu.size;
  skipSign.g.visible = !game.grown;
  skipSign.g.scale.setScalar(1 + skipSign.lit * 0.12);
  menu.u = clamp(menu.u + (menu.open && !moves && menu.size > 0.8 ? dt / 0.7 : -dt / 0.45), 0, 1);
  menuTree.visible = Math.max(menu.size, menu.left) > 0.02 || menu.u > 0;
  fitPhone();
  nameMenuSign();
  if (!menuTree.visible) return;
  const e = smooth(menu.u, 0.1, 0.85);
  const asks = menu.page === 'sure';
  growSigns(e);
  popUpSigns(asks, dt);
  const picked = menu.pick && !asks ? signs.find(b => b.game === menu.pick) : null;
  if (picked && !menu.over) picked.glow(0.16 + 0.14 * Math.sin(game.clock * 5));
  animateWorm(picked, asks, dt);
}

// the bell is only there when it does something
const bellNeeded = () =>
  !menu.open && !game.paused && (game.stage === 'perch' || (game.grown && game.stage === 'finale' && !hunt.phase));

// helping: a sign of Cozy Nest hangs where the bell is at other times
function growTwigs(hides, egging, helping, dt) {
  const ease = 1 - Math.exp((hides ? -16 : -5) * dt);
  menu.size += (((game.grown || egging) && !hides ? 1 : 0) - menu.size) * ease;
  menu.left += (((bellNeeded() || helping || (game.grown && menu.open)) && !hides ? 1 : 0) - menu.left) * ease;
}

function animateBellSign(dt) {
  bell.out = clamp(bell.out + (bellNeeded() && !menu.u && menu.left > 0.75 ? 4 : -7) * dt, 0, 1);
  bell.g.visible = bell.out > 0.02;
  bell.g.scale.setScalar(Math.max(0.001, bell.out * (1 + bell.lit * 0.15)));
  animateBell(dt);
}

// the tree is smaller on a phone
function fitPhone() {
  const small = game.handheld ? 0.8 : 1;
  if (menuTree.scale.x !== small) {
    [SIGN_AT, BELL_AT].forEach(p => p.multiplyScalar(small / menuTree.scale.x));
    menuTree.scale.setScalar(small);
  }
}

function nameMenuSign() {
  const title = !menu.open ? 'Menu' : SOLO.includes(game.activity) ? 'Keep playing' : 'Close';
  if (menuSign.title !== title) {
    menuSign.title = title;
    drawSign(menuSign);
  }
}

function growSigns(e) {
  branches.forEach(x => growBranch(x, e));
  growBranch(twigs[0], menu.left);
  growBranch(twigs[1], menu.size);
  const strings = Math.max(e, ...HANGING.map(b => b.out));
  twigs[0].strings.visible = strings > 0.02;
  twigs[0].strings.scale.setScalar(Math.max(0.001, strings));
  twigs.forEach(({ hook }, i) => {
    hook.rotation.z = Math.sin(game.clock * 1.3 + i * 2) * 0.025;
  });
  menuSign.out = game.grown ? menu.size : 0;
  menuSign.g.visible = game.grown;
  menuSign.g.scale.setScalar(1 + menuSign.lit * 0.12);
}

// they pop up one after the other
function popUpSigns(asks, dt) {
  const list = asks ? [sureSign, keepSign] : signs;
  [...signs, sureSign, keepSign].forEach(b => {
    const i = list.indexOf(b);
    const on = menu.u === 1 && menu.open && i >= 0 && menu.t > i * 0.06;
    b.out = clamp(b.out + (on ? 6 : -9) * dt, 0, 1);
    b.g.visible = b.out > 0.02;
    b.g.scale.setScalar(Math.max(0.001, b.out * (1 + 0.12 * Math.sin(Math.PI * b.out))));
  });
}
