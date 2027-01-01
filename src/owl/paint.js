// Materials of the owl: feathers, and paint that can change color without building the owl again.

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, smooth, vec } from '../helpers.js';
import { mat, recolored } from '../shapes.js';

export const apricot = mat(0xf0a052, { roughness: 0.6 });
export const black = mat(0x17151f, { roughness: 0.15 });

// matte, so no reflection sits next to the gleam. Its own material, or its paint would be lost (see fuse)
export const pupilMat = recolored(0x17151f);

// Paints a round spot on a shape. Where two shapes cut through each other, a headset shows their edge with small steps.
// The edge of a painted spot is as soft as one dot of the picture, from near and from far. Its middle is where the uv of
// the shape is 0. light: how much it shines by itself
function paintSpot(m, size, color, light) {
  m.customProgramCacheKey = () => `spot ${size} ${color}`;
  m.onBeforeCompile = s => {
    s.vertexShader =
      'varying vec2 vSpot;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSpot = uv;');
    s.fragmentShader =
      'varying vec2 vSpot;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
      float away = length(vSpot) - ${size.toFixed(4)};
      float soft = max(0.75 * fwidth(away), 0.0001);
      float spot = 1.0 - smoothstep(-soft, soft, away);
      const vec3 spotColor = vec3(${new THREE.Color(color).toArray().map(c => c.toFixed(5))});
      diffuseColor.rgb = mix(diffuseColor.rgb, spotColor * ${(1 - light).toFixed(1)}, spot);
      totalEmissiveRadiance = mix(totalEmissiveRadiance, spotColor * ${light.toFixed(1)}, spot);`,
        )
        .replace(
          '#include <aomap_fragment>',
          `#include <aomap_fragment>
      reflectedLight.directSpecular *= 1.0 - spot;
      reflectedLight.indirectSpecular *= 1.0 - spot;`,
        );
  };
}
export const lidMat = recolored(0xffffff);
export const amber = mat(0xffc13b, { roughness: 0.3, emissive: 0xff9d00, emissiveIntensity: 0.25 });

// in parts of the eye's radius: see makeEye
const PUPIL = 0.653;
const GLEAM = 0.195;
paintSpot(amber, PUPIL, 0x17151f, 0);
paintSpot(pupilMat, GLEAM, 0xffffff, 1);
export const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
export const plumage = mat(0xffffff, { vertexColors: true });
// Paint is mixed from six numbers: a fixed red, green and blue, plus how much of the owl's dark, main and light color
// to add. That way the whole owl can change color without being rebuilt.
export const DARK = [0, 0, 0, 1, 0, 0];
export const MAIN = [0, 0, 0, 0, 1, 0];
export const LIGHT = [0, 0, 0, 0, 0, 1];
const paint = c => [...new THREE.Color(c).toArray(), 0, 0, 0];
export const CREAM = paint(0xfff1da);
export const PEACH = paint(0xf4b978);
export const TAN = paint(0xf0a052);

export const mixPaint = (a, b, t) => {
  t = clamp(t, 0, 1);
  return a.map((v, i) => v + (b[i] - v) * t);
};

// a ball pushed into shape and painted point by point; front = finest detail facing the player
export function paintedForm(w, h, shape, color, front) {
  let g = new THREE.SphereGeometry(1, w, h);
  if (front) g.rotateX(Math.PI / 2);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-5);
  const p = g.attributes.position;
  const fixed = [];
  const dyed = [];
  for (let i = 0; i < p.count; i++) {
    const d = vec().fromBufferAttribute(p, i).normalize();
    const q = shape(d);
    const c = color(q, d);
    p.setXYZ(i, q.x, q.y, q.z);
    fixed.push(...c.slice(0, 3));
    dyed.push(...c.slice(3));
  }
  g.setAttribute('fixed', new THREE.Float32BufferAttribute(fixed, 3));
  g.setAttribute('dyed', new THREE.Float32BufferAttribute(dyed, 3));
  g.computeVertexNormals();
  return g;
}

// hangs down from its root
export const feather = (len, w, thick, from, to, edge, point = 0.5) =>
  paintedForm(
    10,
    7,
    d => {
      const t = (1 - d.y) / 2;
      return vec(
        d.x * w * (1 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.15)) - (t > 0.7 ? (t - 0.7) * point : 0)),
        -len * t,
        d.z * thick,
      );
    },
    p => {
      const t = -p.y / len;
      const c = mixPaint(from, to, smooth(t, 0.2, 1));
      return edge ? mixPaint(c, edge, smooth(t, 0.8, 0.97)) : c;
    },
  );
