// Buttons in the room.

// Buttons: poke one, squeeze or pinch while touching or pointing at it, or tap it on a screen.
// w, h: size; front: how far it stands out; slop: how much room around it counts too; dip: how far it moves when
// pressed; rivals: buttons right next to it
export function makeButton(g, cap, w, h, front, { slop = 0.012, dip = 0.01, deep = 0.06, glow = () => {} } = {}) {
  const b = {
    g,
    cap,
    w,
    h,
    front,
    slop,
    dip,
    deep,
    glow,
    lit: 0, // how brightly it is lit up
    hot: false, // somebody points at it or touches it
    out: 0, // how much of it has come out: 1 is all
    wait: 0, // seconds until it can be pressed
    going: 0, // seconds left of moving down after a press
    ahead: new Map(), // hands that are in front of it, ready to poke
    steady: 0, // seconds a beam has to rest on it before a squeeze counts
    fresh: false, // a finger only counts if it comes from the front after the wait
  };
  b.rivals = [b];
  return b;
}
