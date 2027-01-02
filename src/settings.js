// Settings that are safe to tweak.

// How much there is to do the first time through
export const HOPPERS = 3; // grasshoppers to feed
export const STARS = 5;
export const WARM_SECONDS = 5;
export const NAME_SECONDS = 1.5; // on the hand, until the player learns the owl's name
export const MEET_SECONDS = 12; // and after that, if the hand isn't lowered
// Hide and seek the first time
export const HIDES = 3; // rounds (1 or more)
export const FIRST_TREES = 3; // trees (1 to 5)
export const FOUND_PERCH_SECONDS = 1.5; // time on the hand after each find
export const HIDDEN_SECONDS = 6; // how long it only hoots before it peeks out
export const HINT_SECONDS = 6; // wait before sparkles show the way
// The same two games when they are chosen from the menu
export const STARS_AGAIN = 7; // one for each note of the tune, see TWINKLE in sound.js
export const HIDES_AGAIN = 5;
export const CALL_SECONDS = 10; // how long the owl looks out for a hand after the bell
export const HUNTS = 3; // catches in the night hunt (1 to 4)
export const COPIES = 5; // rounds of Copycat: the last one has this many moves
export const FETCHES = 2; // how many times the owl brings the toy mouse before it earns its graduation cap
// Seconds in which nothing happens, before the menu opens by itself
export const MENU_QUIET = 8;
// What the grown owl does by itself between games, in seconds. Each has a shortest and a longest time
export const FIRST_MOVE = [12, 20]; // of quiet before the first one
export const NEXT_MOVE = [30, 60]; // from one to the next
export const SLEEP_SECONDS = 60; // of quiet before it falls asleep
export const STARE_SECONDS = 15; // on the same sign of the open menu, until that counts as quiet too
// Meters: how the owl stands on a hand. Larger numbers lift it
export const PALM = 0; // above the skin of an open hand
// A fist around a controller, from the middle of the handle: how far it reaches sideways, to the front and back, and along
// the handle. Its top is farther away than its bottom (thumb): there the head of the controller is, with the thumb on it
export const FIST = { side: 0.036, front: 0.042, long: 0.05, thumb: 0.012 };
export const ON_FIST = 0.003; // above that
export const FACE_FLYING = 0.3; // how close its head comes to the player's face
export const FACE_SITTING = 0.2; // and on a hand, where the player decides
export const FACE_TO_FACE = 0.34; // from here on it greets somebody who holds it close to look at it
// Meters from the player to the nest
export const REACH_NEAR = 0.44; // short or seated players
export const REACH_FAR = 0.55; // tall standing players
// How forgiving grasshopper grabbing and feeding are, in meters
export const GRAB_FRESH = 0.16; // a squeeze that starts this close to one
export const GRAB_HELD = 0.08; // a hand that was squeezed already
export const FEED_RADIUS = 0.08;
// Pointing at something to bring it to the hand: how far beside it still counts
export const AIM_SLACK = 0.025; // meters
export const AIM_SPREAD = 0.03; // and for every meter away
export const GRAB_SECONDS = 0.2; // how long it takes to get to the hand

// Owl colors as [dark, main, light]. Each new egg gets the next one in a shuffled order. Add new ones at the end (16 at
// most): the links to people's owls count lines, so moving or removing one gives some of those owls another color. The
// same goes for the names below.
export const OWL_COLORS = [
  [0x35477a, 0x5f7bb5, 0x93aadf], // blue
  [0x1f5a5c, 0x3f9a94, 0x86cfc4], // teal
  [0x4a2f70, 0x8560b0, 0xb898dc], // purple
  [0x7a2848, 0xc25878, 0xec9ab0], // rose
  [0x5a3420, 0x9a6540, 0xcfa077], // brown
  [0x3d4254, 0x7f889c, 0xbcc5d8], // silver
];

// Toy mouse colors as [body, ears and tail]. Every owl has its own.
export const TOY_COLORS = [
  [0xff5fa2, 0xffe066], // pink and yellow
  [0x21b8c4, 0xff8a3d], // turquoise and orange
  [0x9bd63a, 0x8a4fd0], // lime and purple
  [0xff8126, 0x3b7de0], // orange and blue
  [0x9a5be0, 0x6fe3b4], // purple and mint
  [0xf0483e, 0xfff1da], // red and cream
];

// Meters from the player: how far the toy mouse goes
export const TOSS_NEAR = 0.8; // a gentle drop
export const TOSS_FAR = 2.2; // a strong throw

// Every owl gets a first name (one word) and a last name. Add new ones at the end (up to 256 first names and 512 last
// names).
export const NAMES_A = [
  'Biscuit',
  'Pickle',
  'Waffle',
  'Juniper',
  'Pebble',
  'Mango',
  'Clover',
  'Noodle',
  'Maple',
  'Ziggy',
  'Pumpkin',
  'Dumpling',
  'Tater',
  'Olive',
  'Crouton',
  'Peanut',
  'Mochi',
  'Nugget',
  'Sprout',
  'Truffle',
  'Button',
  'Acorn',
  'Pretzel',
  'Figgy',
  'Doodle',
  'Gizmo',
  'Bramble',
  'Hazel',
  'Sprinkles',
  'Turnip',
  'Bubbles',
  'Churro',
  'Marshmallow',
  'Fern',
  'Tofu',
  'Professor',
  'Captain',
  'Kiwi',
  'Snickerdoodle',
  'Muffin',
];

export const NAMES_B = [
  'McHoots',
  'Comet',
  'Moonbeam',
  'Thunder',
  'Whisper',
  'Starling',
  'Drizzle',
  'Lantern',
  'Tumble',
  'Hootington',
  'Featherbottom',
  'Fluffington',
  'Von Hoot',
  'Owlsworth',
  'Beaksley',
  'Wingfield',
  'Nightfeather',
  'Puddlejump',
  "O'Feathers",
  'Snugglewing',
  'Twigsworth',
  'Hootenanny',
  'Fuzzbottom',
  'Starwhisker',
  'McFluff',
  'Talonbury',
  'Thistledown',
  'Wobbleton',
  'Moonwhistle',
  'Hoo',
  'Swoopington',
  'Nestlebrook',
  'Bumbleton',
  'Whooferton',
  'Pinecone',
  'the Magnificent',
];
