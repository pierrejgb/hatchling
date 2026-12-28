// The parts of the page around the game.

export const startPage = document.getElementById('ui');
export const enterButton = document.getElementById('enter');
export const testButton = document.getElementById('test');
export const noteLine = document.getElementById('note');
export const owlList = document.getElementById('owls');
export const swapButton = document.getElementById('swap');

// For keyboards, screen readers, switches and voice control, and for anyone who would rather press a button. The
// buttons play through `pilot`, or press the same signs.
export const byId = id => document.getElementById(id);
export const buttonBox = byId('acts');

// What the captions say on the page, by the `id` of their step. The words come from the facts in the step (v) and the
// owl's first name, never from what the caption says in the headset, so that can change freely. title: instead of the
// caption's own; both: always; buttons: while the buttons can be seen, or somebody is using them; mouse: for everybody
// else; aloud: [title, text] for a screen reader, if it should hear something else. What is missing here is taken from
// the caption.
export const HAS_MOUSE = matchMedia('(any-pointer: fine)').matches;

// Starting the headset view. Until it is really there, the game on the page goes on as if nothing had happened, so a
// refusal or an error costs nothing.
export const troubleLine = byId('trouble');
