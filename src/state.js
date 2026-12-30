// The state that all parts of the game share.

// What several parts of the game look at or change. The state of one thing, such as the owl or the menu, is kept where
// that thing is made.
export const game = {
  // Where the game is
  // ready, warm, hatch, feed, grow, perch, stars, hide, copy, nest, or finale (free play, once the owl is grown).
  // Change it with setStage()
  stage: 'ready',
  stageTime: 0, // seconds in this stage
  clock: 0, // seconds the game has been running
  grown: false, // the first time through is done, so there is a menu
  activity: null, // what was chosen from the menu: 'dress', 'fetch', 'hunt', 'hide', 'stars', 'copy', 'nest', or null
  nextActivity: null, // what begins as soon as the night window has closed
  activityTime: 0, // seconds this activity has been out
  cheer: null, // what the sign says after a game: { title, text, t }. quiet: news waits for it
  idle: 0, // seconds nobody has done anything
  bothRaised: 0, // seconds both hands have been raised and pinching: the shortcut to restart

  // The first time through
  warmth: 0, // how warm the egg is, 0 to 1
  fed: 0, // grasshoppers eaten
  skipping: false, // straight from the egg to a grown owl

  // Hanging stars
  stars: [], // the stars that hang in the room: { m: the star, t: seconds }
  caught: 0,

  // The owl
  owlName: '',
  named: false, // the player has learned its name, at the first landing
  returning: false, // somebody came back with an owl's address
  buddy: null, // the hand the owl sits on, or is on its way to
  sat: 0, // seconds it has been sitting there
  satHeight: 0, // how high that hand was when it landed
  armed: false, // that hand has let go of its button since the landing, so a squeeze sends the owl home

  // Dressing up
  favorite: null, // this owl's favorite hat
  found: false, // the player has found it
  tried: null, // the hat it was given last
  wow: 0, // seconds left of saying something about that
  newHats: [], // hats that were just earned, until the sign has said so: { hat, t }

  // How it is played
  handheld: false, // in AR on a phone or tablet
  pointing: false, // in a headset that only says where a pinch is aimed, for example when hand tracking was not allowed
  // the headset has reported a bare-hand pinch itself; until then the game also watches the fingertips
  pinchEvents: false,
  barehanded: false, // played without controllers
  headsetMode: null, // the kind of headset view this browser offers, if any
  easyHeadset: false, // in a headset browser that offers no controls for smoothness

  // Leaving the headset view and coming back
  paused: null, // set while the player is out of the headset view and can come back: { at, barehanded }
  arriving: 0, // seconds left of putting the nest in front of a player who came back

  // The smoothness test, only with ?fps
  trial: null,
};

// How the game is played on the page
export const page = {
  play: false, // the picture shares the page with captions and buttons
  calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
  sound: true,
  halted: false, // paused with the button
  asked: '', // a wrong guess, for a better clue
  back: false, // Escape was pressed, so the focus goes back to the Menu button
  // What the player used last, 'keys' or 'pointer'. While the keys lead, the menu is about the button that has the
  // focus, and a mouse that just lies there doesn't count.
  lead: 'pointer',
  pic: false, // the buttons lie over the picture
  show: false, // they can be seen
  by: '', // who decided that: 'keys' (by itself, for a keyboard or screen reader) or 'player'
  list: false, // the player wants them in a list
  how: '', // how to play in the headset instead
};
