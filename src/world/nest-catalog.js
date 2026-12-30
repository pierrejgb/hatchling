// What a nest can be made of, and what this owl's nest is made of now.

// Three layers with three materials each. The signs, the captions, the buttons on the page and the things in the room
// all come from this list. title and name: on signs and in sentences; short: while it is carried; adds: what the owl
// does with it; result: its part of the sentence about the finished nest
export const NEST_LAYERS = [
  {
    id: 'rim',
    word: 'rim',
    change: 'Change rim',
    title: 'Shape the rim',
    ask: () => 'Choose twigs, vines or willow.',
    where: 'to the rim',
    toward: 'toward the glowing rim',
    materials: [
      {
        id: 'twigs',
        title: 'Forked twigs',
        short: 'twigs',
        adds: n => n + ' presses down a raised tip.',
        result: 'a nest of forked twigs',
      },
      {
        id: 'vines',
        title: 'Curled vines',
        short: 'vines',
        adds: n => n + ' tucks in a springy end.',
        result: 'a nest of curled vines',
      },
      {
        id: 'willow',
        title: 'Willow strips',
        short: 'willow',
        adds: n => n + ' pulls a strip snug.',
        result: 'a willow nest',
      },
    ],
  },
  {
    id: 'bedding',
    word: 'bedding',
    change: 'Change bedding',
    title: 'Something soft',
    ask: n => 'What would ' + n + ' like to settle into?',
    where: 'as bedding',
    toward: 'toward the middle of the nest',
    materials: [
      {
        id: 'moss',
        title: 'Moss',
        short: 'moss',
        adds: n => n + ' tests it with a wiggle.',
        result: 'lined with moss',
      },
      {
        id: 'leaves',
        title: 'Golden leaves',
        short: 'leaves',
        adds: n => n + ' tests them with a wiggle.',
        result: 'lined with golden leaves',
      },
      {
        id: 'feathers',
        title: 'Feathers',
        short: 'feathers',
        adds: n => n + ' tests them with a wiggle.',
        result: 'lined with feathers',
      },
    ],
  },
  {
    id: 'trim',
    word: 'decorations',
    change: 'Change decorations',
    title: 'A finishing touch',
    ask: () => 'Choose flowers, berries or maple leaves.',
    where: 'to the front',
    toward: 'toward the front of the nest',
    materials: [
      {
        id: 'flowers',
        title: 'Wildflowers',
        short: 'flowers',
        adds: n => n + ' nudges a flower upright.',
        result: 'decorated with wildflowers',
      },
      {
        id: 'berries',
        title: 'Berries',
        short: 'berries',
        adds: n => n + ' taps the stem, and it bobs.',
        result: 'decorated with berries',
      },
      {
        id: 'maple',
        title: 'Maple leaves',
        short: 'maple leaves',
        adds: n => n + ' turns one leaf toward you.',
        result: 'decorated with maple leaves',
      },
    ],
  },
];

// What a layer is made of when it is left out: it can be chosen like a material, but nothing is put in the nest
export const NONE = { id: 'none', title: 'None', short: 'nothing', adds: n => n + ' likes it plain, too.', result: '' };

// The nest of this owl: one material for each layer, or null. It stays when the activity ends, and only the player or a
// new egg clears it. begun: something has been put in, now or before. introSeen: the owl has shown how it is done.
// assisted: the player asked the owl to do the placing
export const nest = { rim: null, bedding: null, trim: null, begun: false, introSeen: false, assisted: false };

export const layerOf = id => NEST_LAYERS.find(l => l.id === id);
export const materialOf = (layer, id) => layerOf(layer)?.materials.find(m => m.id === id) ?? null;
export const nowIn = layer => materialOf(layer, nest[layer]) ?? NONE;
export const nestIsPlain = () => !NEST_LAYERS.some(l => nest[l.id]);
// to compare, and to put it back
export const nestLayers = () => ({ rim: nest.rim, bedding: nest.bedding, trim: nest.trim });
export const nestIsDone = () => NEST_LAYERS.every(l => materialOf(l.id, nest[l.id]));
export const nextLayer = () => NEST_LAYERS.find(l => !nest[l.id]) ?? null;

export function clearNest() {
  Object.assign(nest, { rim: null, bedding: null, trim: null, begun: false, introSeen: false, assisted: false });
}

// 'a willow nest lined with moss and decorated with wildflowers', or as much of it as there is; '' for the bare nest
export function nestInWords() {
  const [rim, bedding, trim] = NEST_LAYERS.map(l => materialOf(l.id, nest[l.id])?.result);
  if (!rim && !bedding && !trim) return '';
  return (rim ?? 'a nest') + (bedding ? ' ' + bedding : '') + (trim ? (bedding ? ' and ' : ' ') + trim : '');
}
