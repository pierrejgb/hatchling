// The state of the menu and the bell.

import { vec } from '../helpers.js';

export const stamps = new Set();

export const SIGN_AT = vec(0.206, -0.114, 0.096); // the middle of the menu sign
// The bell hangs on the other side of the stump, where New egg goes while the menu is open. In between games only the
// bell calls the owl, so it never lands on a hand that is busy with something else.
export const BELL_AT = vec(-0.206, -0.112, 0.088);

export const bellCall = {
  t: 0, // seconds the owl still looks out for a hand
  age: 0, // seconds since the bell
  rang: false, // rung for the first landing
};

export const menu = {
  open: false,
  u: 0, // 0 folded away, 1 grown
  size: 0, // of the twig with the menu sign
  left: 0, // of the other twig
  page: 'main', // or 'sure': the question about a new egg
  t: 0, // seconds this page has been out
  asked: false, // the player pressed a button that opens or closes it
  later: 0, // seconds until it opens by itself
  over: null, // the sign that somebody points at
  pick: null, // the game the worm suggests
  inked: new Set(), // the stamps that have been seen
  rise: 0, // how far the worm has come out
  side: 0, // which way it faces
  look: vec(), // what the owl looks at
  trail: null, // sparkles that lead a player who has turned away back to it
  saying: false, // the caption comes from the menu itself
};
