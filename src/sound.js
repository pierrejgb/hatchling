// Sound: all of it is made here, there are no files.

import { page } from './state.js';
import { clamp, rand, vec } from './helpers.js';
import { camera, onPage, root } from './scene.js';
import { headAt, owl } from './owl/state.js';
import { BELL_AT } from './menu/state.js';

let audio = null;
export let masterVolume; // master: everything goes through it, so the page can turn the sound off

export const startAudio = () => {
  try {
    if (!audio) {
      audio = new AudioContext();
      masterVolume = audio.createGain();
      masterVolume.gain.value = page.sound ? 1 : 0;
      masterVolume.connect(audio.destination);
    }
    audio.resume();
  } catch {
    /* silent play is fine */
  }
};

// Sound coming from a place in the room, so players can turn toward it. On the page it is ordinary sound that comes
// from the left or the right.
function soundFrom(p) {
  if (!audio) return undefined;
  const v = camera.worldToLocal(root.localToWorld(p.clone()));
  if (onPage()) {
    const n = new StereoPannerNode(audio, { pan: clamp((v.x / Math.max(0.3, -v.z)) * 3, -0.9, 0.9) });
    n.connect(masterVolume);
    return n;
  }
  const n = new PannerNode(audio, {
    panningModel: 'HRTF',
    positionX: v.x,
    positionY: v.y,
    positionZ: v.z,
    refDistance: 1,
    rolloffFactor: 0.4,
  });
  n.connect(masterVolume);
  return n;
}

function noise(dur, vol, out, delay = 0) {
  if (!audio) return;
  const b = audio.createBuffer(1, audio.sampleRate * dur, audio.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    d[i] = rand(-1, 1) * vol * Math.sin((Math.PI * i) / d.length) * (0.5 + 0.5 * Math.sin((i / audio.sampleRate) * 70));
  }
  const s = audio.createBufferSource();
  const f = audio.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 1800;
  s.buffer = b;
  s.connect(f).connect(out);
  s.start(audio.currentTime + delay);
}

function tone(f0, f1, dur, vol = 0.12, type = 'sine', delay = 0, out = masterVolume) {
  if (!audio) return;
  const t = audio.currentTime + delay;
  const o = audio.createOscillator();
  const g = audio.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.04, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

const NOTE_PITCHES = [523, 587, 659, 784, 880, 1047];
const TWINKLE = [523, 523, 784, 784, 880, 880, 784]; // "Twinkle, twinkle, little star"

// Loudness: a sound in the meadow should reach the player about as loud as a hoot from the nest.
export const sfx = {
  hoot: (vol = 1) => {
    const k = 1.7 - owl.grow * 0.8;
    const out = soundFrom(headAt());
    tone(400 * k, 440 * k, 0.16, 0.14 * vol, 'sine', 0, out);
    tone(430 * k, 330 * k, 0.4, 0.16 * vol, 'sine', 0.24, out);
  },
  coo: () => {
    const out = soundFrom(headAt());
    [0, 0.13, 0.26, 0.39].forEach((d, i) => tone(350 + i * 14, 320 + i * 14, 0.15, 0.07, 'sine', d, out));
  },

  // a warm little warble, when it is close to somebody it trusts
  fond: () => {
    const k = 1.7 - owl.grow * 0.8;
    const out = soundFrom(headAt());
    [
      [330, 390, 0, 0.17],
      [400, 450, 0.16, 0.17],
      [460, 370, 0.33, 0.5],
    ].forEach(([a, b, at, long]) => tone(a * k, b * k, long, 0.09, 'sine', at, out));
  },
  yawn: () => tone(520, 270, 0.9, 0.045, 'sine', 0, soundFrom(headAt())),
  sneeze: () => {
    const out = soundFrom(headAt());
    tone(500, 640, 0.14, 0.05, 'sine', 0, out);
    noise(0.13, 0.12, out, 0.27);
    tone(900, 420, 0.1, 0.06, 'triangle', 0.27, out);
  },
  scrape: p => noise(0.24, 0.035, soundFrom(p)),
  rustle: (p, vol = 0.12) => noise(0.45, vol, soundFrom(p)),
  chirp: p => {
    const out = soundFrom(p);
    [0, 0.05, 0.1, 0.32, 0.37, 0.42, 0.7, 0.75, 0.8].forEach(d => tone(4300, 4150, 0.04, 0.09, 'sine', d, out));
  },
  flutter: p => {
    const out = soundFrom(p);
    for (let i = 0; i < 9; i++) noise(0.05, 0.13, out, 0.1 + i * 0.07);
  },
  buzz: p => {
    const out = soundFrom(p);
    tone(190, 230, 0.35, 0.09, 'sawtooth', 0.15, out);
    tone(230, 180, 0.3, 0.08, 'sawtooth', 0.6, out);
  },

  // another owl, far away
  far: p => {
    const out = soundFrom(p);
    tone(300, 320, 0.2, 0.3, 'sine', 0, out);
    tone(320, 250, 0.5, 0.32, 'sine', 0.35, out);
  },
  whoosh: p => noise(0.25, 0.06, soundFrom(p)),
  squeak: p => {
    const out = soundFrom(p);
    tone(1150, 1900, 0.07, 0.07, 'triangle', 0, out);
    tone(1900, 1300, 0.09, 0.06, 'triangle', 0.075, out);
  },
  grow: () => {
    const out = soundFrom(vec(0, 0.1, 0));
    noise(0.16, 0.07, out);
    noise(0.3, 0.07, out, 0.13);
  },
  tick: () => tone(900, 980, 0.03, 0.025),
  thump: () => {
    tone(170, 70, 0.12, 0.2);
    noise(0.06, 0.05, soundFrom(vec(0, 0.1, 0)));
  },
  crack: () => {
    tone(1800, 300, 0.05, 0.08, 'square');
    tone(1300, 200, 0.06, 0.06, 'square', 0.06);
  },
  bell: () => {
    const out = soundFrom(BELL_AT);
    [
      [0, 1],
      [0.17, 0.6],
    ].forEach(([d, k]) => {
      tone(1320, 1316, 1.3, 0.13 * k, 'sine', d, out);
      tone(2650, 2640, 0.8, 0.05 * k, 'sine', d, out);
      tone(3960, 3940, 0.35, 0.03 * k, 'sine', d, out);
    });
  },
  grab: () => tone(500, 760, 0.09, 0.08),
  munch: () => [0, 0.13, 0.26].forEach(d => tone(260, 140, 0.08, 0.1, 'triangle', d)),
  chime: i => {
    const f = NOTE_PITCHES[i % 6];
    tone(f, f, 0.7, 0.12);
    tone(f * 2, f * 2, 0.5, 0.04);
  },

  // the notes of a tune, one for each star. The last one lasts a little longer
  twinkle: (i, last) => {
    const f = TWINKLE[i % TWINKLE.length];
    tone(f, f, last ? 1.5 : 0.7, 0.12);
    tone(f * 2, f * 2, last ? 1.1 : 0.5, 0.04);
  },
  win: () => NOTE_PITCHES.forEach((f, i) => tone(f, f, 0.6, 0.1, 'sine', i * 0.11)),
};
