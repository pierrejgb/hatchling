// Which hand readings to believe.

import { game } from '../state.js';
import { headWorld } from './hands.js';

// Headsets and browsers sometimes report a hand where there is none: a joint they can't see at some fixed spot, the
// hand of someone standing by, a controller on a shelf. The owl would fly there, so a reading only counts if it can be
// this player's own hand. With ?fps the sign says what was ignored.
const ARM_REACH = 1.15;
export const oddities = { list: {}, last: '' }; // REACH: meters from the headset

// what is wrong with this reading, or null. All in room space
export function whyDoubt(H, at, dt, tip, thumb, wrist, knuckle) {
  const far = at.distanceTo(headWorld);
  const gone = game.clock - H.seen > 0.3;
  const moved = at.distanceTo(H.raw);
  const jump = !gone && moved > 0.3 + 6 * dt;
  const palm = wrist && knuckle ? wrist.distanceTo(knuckle) : 0.08;
  H.raw.copy(at);
  H.seen = game.clock;
  H.calm = jump ? 0 : H.calm + dt;
  H.same = tip && !gone && moved < 1e-5 ? H.same + dt : 0;

  // a hand that was lost may come back as something else
  if (gone) H.sure = 0;

  // frozen: real hands always tremble a little
  const why =
    far > ARM_REACH
      ? 'too far (' + far.toFixed(1) + ' m)'
      : tip && (tip.distanceTo(thumb) > 0.2 || (wrist && tip.distanceTo(wrist) > 0.28))
        ? 'odd fingers'
        : palm < 0.04 || palm > 0.14
          ? 'squeezed'
          : H.same > 0.5
            ? 'frozen'
            : H.calm < 0.15
              ? 'jumped'
              : null;
  H.sure = why ? 0 : H.sure + dt;
  return why;
}

export const noteOddity = why => {
  const kind = why.split(' (')[0];
  oddities.list[kind] = (oddities.list[kind] ?? 0) + 1;
  oddities.last = why;
};

// Wolvic shrinks a finger joint it can't see to nothing
export const jointSeen = j => j?.visible && Math.hypot(...j.matrix.elements.slice(0, 3)) > 0.5;
