// The round window onto the meadow, and how things are cut off by it.

import * as THREE from 'three';
import { smooth, vec } from '../helpers.js';
import { root } from '../scene.js';
import { owlModel } from '../owl/model.js';
import { sparks } from './sparks.js';

// The meadow really is behind the window. Anything back there is only drawn where that eye sees it through the opening,
// so moving your head shows more of it. Window space: the middle of the opening is the origin, +z points into the room,
// and the meadow lies behind (negative z).
export const WINDOW_RADIUS = 0.5; // size of the opening (meters from its middle)
export const PERCH_AT = vec(0.545, -0.3, 0.07); // where the owl waits

// Places where something can hide, as [sideways, away]. The first three are easy to see; for the others players may
// have to lean a little.
export const SPOTS = [
  [-0.5, -1.5],
  [0.52, -1.9],
  [-0.1, -2.6],
  [-1.25, -2.7],
  [1.4, -2.9],
];

export const nightWindow = new THREE.Group();
export const windowFrame = new THREE.Group();
nightWindow.visible = false;
root.add(nightWindow);
nightWindow.add(windowFrame);

export const windowView = {
  pane: { value: new THREE.Matrix4() },
  opening: { value: 0 },
  dawn: { value: 0 },
  time: { value: 0 },
  rustle: { value: vec() },
  moon: { value: vec(-0.17, 0.115, -1).normalize() },
};

// Where a point lies on the opening as seen by this eye (xy / z), and how far in front of the window it is (w)
export const SEE =
  'vec3 C = (pane * vec4(cameraPosition, 1.0)).xyz; vPane = C.z > 0.0 ? vec4(C.z * P.xy - P.z * C.xy, C.z - P.z, P.z) : vec4(1.0, 1.0, 0.0, P.z);';

const CUT = 'if (vPane.w < 0.0 && dot(vPane.xy, vPane.xy) > opening * opening * vPane.z * vPane.z) discard;';

// for scenery, which never comes into the room
export const CUT_FAR = CUT.replace('vPane.w < 0.0 &&', 'vPane.w > -0.001 ||');
const clippedTwins = new Map(); // the same material, but cut off by the window

export function clippedMaterial(m) {
  if (!clippedTwins.has(m)) {
    const t = m.clone();
    clippedTwins.set(m, t);
    clippedTwins.set(t, t);
    t.customProgramCacheKey = () => 'cut ' + m.customProgramCacheKey();
    t.onBeforeCompile = s => {
      m.onBeforeCompile(s);
      Object.assign(s.uniforms, { pane: windowView.pane, opening: windowView.opening });
      s.vertexShader =
        'uniform mat4 pane; varying vec4 vPane;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
        { vec4 W = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          W = instanceMatrix * W;
        #endif
        vec3 P = (pane * modelMatrix * W).xyz; ${SEE} }`,
        );
      s.fragmentShader =
        'uniform float opening; varying vec4 vPane;\n' +
        s.fragmentShader.replace('void main() {', 'void main() { ' + CUT);
    };
  }
  const t = clippedTwins.get(m);
  if (m.color) t.color.copy(m.color);
  return t;
}

export const groundAt = (x, z) =>
  -0.9 +
  0.045 * Math.sin(x * 1.3 + z * 0.7) +
  0.04 * Math.sin(z * 1.9 - x * 0.6) +
  smooth(-z, 5, 14) * (0.95 + 0.4 * Math.sin(x * 0.45 + 1) + 0.12 * Math.sin(x * 1.3));

export const inMeadow = ([x, z]) => vec(x, groundAt(x, z), z);

// window space to game space
export const intoRoom = p => p.applyMatrix4(nightWindow.matrix);

export const swappedMaterials = []; // what wears its cut-off material during a hunt

export function cutByWindow(on) {
  if (on === swappedMaterials.length > 0) return;
  if (on) {
    [owlModel, sparks].forEach(g =>
      g.traverse(o => {
        if (o.isMesh) {
          swappedMaterials.push([o, o.material]);
          o.material = clippedMaterial(o.material);
        }
      }),
    );
  } else {
    swappedMaterials.splice(0).forEach(([o, m]) => {
      o.material = m;
    });
  }
}

export const toWindowSpace = new THREE.Matrix4();
