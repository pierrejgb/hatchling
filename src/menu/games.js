// The games on the menu, and what their signs look like.

// A small sign hangs from a twig beside the stump. Choosing it, or pressing B or Y, grows a branch on each side of the
// owl with a sign for every activity, and a worm comes out from behind the one it suggests. Every activity earns a
// stamp the first time. All the stamps together earn the crown.

// drawn around the middle, about 70 across
export const ICONS = {
  dress: x => {
    x.fillRect(-36, 14, 72, 10);
    x.fillRect(-22, -32, 44, 48);
    x.fillStyle = '#e8604c';
    x.fillRect(-22, 2, 44, 10);
  },
  // a mouse from the side, with its nose to the right
  fetch: x => {
    x.scale(0.94, 0.94);
    x.beginPath();
    x.moveTo(-25, 23);
    x.bezierCurveTo(-35, 6, -24, -13, -5, -13);
    x.bezierCurveTo(5, -13, 11, -9, 18, -6);
    x.bezierCurveTo(28, -2, 36, 7, 42, 14);
    x.bezierCurveTo(44, 18, 40, 23, 34, 23);
    x.fill();
    [
      [16, -12, 9.5, 9.5],
      [-11, 24, 9, 3.4],
      [19, 24, 7, 3.2],
    ].forEach(([a, b, c, d]) => {
      x.beginPath();
      x.ellipse(a, b, c, d, 0, 0, 7);
      x.fill();
    });
    x.lineWidth = 4.4;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-24, 19);
    x.bezierCurveTo(-46, 22, -47, -5, -34, -9);
    x.bezierCurveTo(-26, -12, -27, -22, -36, -23);
    x.stroke();
  },
  hunt: x => {
    x.beginPath();
    x.arc(0, 0, 32, 0.347, 4.517);
    x.arc(14, -12, 28, 3.907, 0.958, true);
    x.fill();
  },
  hide: x => {
    x.fillRect(-6, 8, 12, 28);
    [
      [0, -14, 22],
      [-18, 3, 16],
      [18, 3, 16],
    ].forEach(([a, b, r]) => {
      x.beginPath();
      x.arc(a, b, r, 0, 7);
      x.fill();
    });
  },
  stars: x => {
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const r = i % 2 ? 15 : 36;
      x.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
    }
    x.fill();
  },

  // two owls with their heads tipped the same way
  copy: x =>
    [
      [-19, 6, -0.22],
      [20, 2, -0.22],
    ].forEach(([a, b, turn]) => {
      const dots = (r, y) => {
        x.beginPath();
        [-7, 7].forEach(c => {
          x.moveTo(c + r, y);
          x.arc(c, y, r, 0, 7);
        });
        x.fill();
      };
      x.save();
      x.translate(a, b);
      x.rotate(turn);
      x.beginPath();
      x.arc(0, 0, 18, 0, 7);
      x.fill();
      x.beginPath();
      [-1, 1].forEach(s => {
        x.moveTo(s * 17, -4);
        x.lineTo(s * 17, -27);
        x.lineTo(s * 2, -16);
      });
      x.fill();
      x.fillStyle = '#fff6ea';
      dots(6.5, -3);
      x.fillStyle = INK;
      dots(3, -3);
      x.fillStyle = '#f2a65a';
      x.beginPath();
      x.moveTo(-4, 4);
      x.lineTo(4, 4);
      x.lineTo(0, 11);
      x.fill();
      x.restore();
    }),

  // a nest, and a leaf that is on its way to it
  nest: x => {
    x.beginPath();
    x.arc(0, 4, 32, 0, Math.PI);
    x.fill();
    x.lineWidth = 6;
    x.lineCap = 'round';
    [
      [-40, 8, 40, 0],
      [-38, -2, 38, 10],
      [-30, 30, -38, 38],
      [28, 32, 38, 38],
    ].forEach(([a, b, c, d]) => {
      x.beginPath();
      x.moveTo(a, b);
      x.lineTo(c, d);
      x.stroke();
    });
    x.fillStyle = '#4f8f3f';
    x.beginPath();
    x.moveTo(-14, -8);
    x.quadraticCurveTo(-20, -36, 18, -40);
    x.quadraticCurveTo(18, -8, -14, -8);
    x.fill();
  },
  egg: x => {
    x.beginPath();
    x.moveTo(0, -36);
    x.bezierCurveTo(20, -36, 30, -4, 30, 10);
    x.bezierCurveTo(30, 28, 16, 37, 0, 37);
    x.bezierCurveTo(-16, 37, -30, 28, -30, 10);
    x.bezierCurveTo(-30, -4, -20, -36, 0, -36);
    x.fill();
    x.fillStyle = '#58bfb2';
    [
      [-9, -12, 6],
      [11, 2, 7],
      [-12, 16, 5],
    ].forEach(([a, b, r]) => {
      x.beginPath();
      x.arc(a, b, r, 0, 7);
      x.fill();
    });
  },
};

// In the order of the signs: down the left branch, then down the right one. The buttons on the page follow it too.
// at: which side of the owl the sign is on, and its row; goOn: what a player goes back to when the menu closes, if it
// isn't 'playing' with the title; done: what the Done sign does, for games that have one; stays: it stays out until the
// Done sign puts it away; stop: what happens when a game is stopped in the menu, if it isn't the usual
export const GAMES = [
  {
    id: 'dress',
    at: [-1, 3],
    title: 'Dress up',
    color: 0xf9cfae,
    about: n => 'Try hats, glasses and more on ' + n + '.',
    goOn: n => 'dressing up ' + n,
    done: n => 'Put away the clothes. ' + n + ' keeps the outfit.',
    stays: true,
  },
  {
    id: 'nest',
    at: [-1, 0],
    title: 'Cozy Nest',
    color: 0xe3cba4,
    about: n => 'Make a nest with ' + n + '.',
    goOn: () => 'building your nest',
    done: n => 'Finish decorating ' + n + "'s nest.",
    stop: () => 'The nest stays the way it is.',
  },
  {
    id: 'fetch',
    at: [-1, 1],
    title: 'Fetch',
    color: 0xbfe5d0,
    about: n => 'Toss a toy mouse, and ' + n + ' brings it back.',
    done: () => 'Put away the toy mouse.',
    stays: true,
  },
  {
    id: 'copy',
    at: [-1, 2],
    title: 'Copycat',
    color: 0xf7c9d4,
    about: n => 'Copy what ' + n + ' does. Can you remember all the moves?',
  },
  {
    id: 'stars',
    at: [1, 0],
    title: 'Stars',
    color: 0xfde08d,
    about: n => 'Hang stars in your room for ' + n + ' to catch.',
  },
  {
    id: 'hide',
    at: [1, 1],
    title: 'Hide and seek',
    color: 0xd3e6a8,
    about: n => n + ' hides in the trees around you. Can you find it?',
  },
  {
    id: 'hunt',
    at: [1, 2],
    title: 'Night hunt',
    color: 0xccd4f8,
    about: n => 'Send ' + n + ' out into a moonlit meadow.',
    goOn: () => 'the night hunt',
    done: n => 'Bring ' + n + ' home from the hunt.',
  },
  { id: 'egg', title: 'New egg', color: 0xf1e2d0, about: () => 'Start over and hatch a new owl.' },
];

// The order in which the worm suggests what has no stamp yet. It has nothing to do with where the signs are
export const ADVISED = ['dress', 'fetch', 'nest', 'copy', 'hunt', 'stars', 'hide'];

export const STAMPED = GAMES.filter(x => x.at);

// games that put everything else away
export const SOLO = ['hunt', 'hide', 'stars', 'copy', 'nest'];

export const gameOf = id => GAMES.find(x => x.id === id);

export const INK = '#3a2418';
