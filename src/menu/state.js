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
  here: 1, // how far the menu sign itself is there
  page: 'main', // or 'sure': the question about a new egg
  t: 0, // seconds this page has been out
  asked: false, // the player pressed a button that opens or closes it
  later: 0, // seconds of quiet until it opens by itself, or 0: it doesn't
  over: null, // the sign that the player looks into: a hand points at it, or its button has the focus
  next: null, // the one that takes its place, if the hand stays there
  steady: 0, // seconds that hand has been there
  parked: 0, // above 0: the hand that opened it hasn't left the Menu sign yet, so that doesn't count as looking into it
  rest: 0, // seconds since the player last looked into a sign or pressed anything
  stare: 0, // seconds that the player has been looking into the same sign, without pressing anything
  hush: 0, // seconds left in which the worm keeps quiet, because the player is looking at another sign
  knows: false, // the player has chosen something from it before, so it needn't explain itself
  visit: 0, // how often it was opened since then
  tell: null, // what to say about a new stamp once it is pressed: { title, text }. seconds: for how long, if not the usual
  news: null, // that, while it is being said: { title, text, t }
  hello: '', // what a screen reader is told about this visit, once
  pick: null, // the game the worm suggests
  inked: new Set(), // the stamps that have been seen
  rise: 0, // how far the worm has come out
  side: 0, // which way it faces
  look: vec(), // what the owl looks at
  talk: 0, // how far the worm's speech bubble has come out
  trail: null, // sparkles that lead a player who has turned away back to it
  saying: false, // the caption comes from the menu itself
};
