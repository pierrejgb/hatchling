// The picture: renderer, camera, lights, and the root that everything hangs from.

import * as THREE from 'three';
import { useOlderLayers } from '../xr-binding.js';
import { page } from './state.js';
import { fitClearing } from './world/backdrop.js';

// without WebGL there is no game: the page says so and what to do (see #wait in build.mjs), and nothing after this runs
export const renderer = (() => {
  try {
    return new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    document.getElementById('loading').hidden = true;
    document.getElementById('no3d').hidden = false;
    throw new Error('Hatchling needs WebGL. ' + e.message);
  }
})();

export const sharpen = () => renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
sharpen();
renderer.xr.enabled = true;
// Newer browsers have two ways to draw to the headset, and three picks the newer one. There three smooths the edges
// itself, which is only quick with this extension (Meta's browser has it). Without it, as in Wolvic's Chromium version,
// that costs extra for every picture, so the game hides the newer way from three and the browser smooths the edges.
if (!renderer.extensions.has('WEBGL_multisampled_render_to_texture')) useOlderLayers();
renderer.xr.setReferenceSpaceType('local-floor');
document.getElementById('stage').appendChild(renderer.domElement);
export const scene = new THREE.Scene();

// On the page the clearing shows through behind the picture, and in the headset the room does. Only a headset that can't
// show the room gets a plain color.
export const NO_ROOM = new THREE.Color(0x27304f);
export const camera = new THREE.PerspectiveCamera(45, 1, 0.02, 30);
export const skyLight = new THREE.HemisphereLight(0xfff4e0, 0x56607f, 2.3);
scene.add(skyLight);
export const sunLight = new THREE.DirectionalLight(0xffe2b8, 2.2);
sunLight.position.set(1.5, 4, 2.5);
scene.add(sunLight);

// Everything in the game lives in `root`: origin = nest, +z = toward the player.
export const root = new THREE.Group();
scene.add(root);

// played in the browser window, with a mouse, a finger or the buttons under the picture. Nothing there has a time limit
export const onPage = () => !renderer.xr.isPresenting;

// the page of a device that has a headset view, before it is started. It only shows the egg, and buttons under it
export const onStartPage = () => onPage() && !page.play;

export const gentle = () => page.calm && onPage(); // less shaking and fewer sparkles

export function fitPicture() {
  if (renderer.xr.isPresenting) return;
  const box = document.getElementById('stage');
  const w = Math.max(1, box.clientWidth);
  const h = Math.max(1, box.clientHeight);
  const a = w / h;
  renderer.setSize(w, h);
  camera.aspect = a;
  const need = Math.max(0.72, 0.8 / a);
  fitClearing(w, h, need);
  const dist = need / 2 / Math.tan(Math.PI / 8);
  camera.position.set(0, 1.19 + dist * 0.12, dist);
  camera.lookAt(0, 1.165, 0);
  camera.updateProjectionMatrix();
}
