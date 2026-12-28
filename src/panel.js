// The caption panel over the nest.

import * as THREE from 'three';
import { vec } from './helpers.js';
import { root } from './scene.js';
import { mesh } from './shapes.js';

const panelCanvas = document.createElement('canvas');
panelCanvas.width = 1024;
panelCanvas.height = 380;
export const panelInk = panelCanvas.getContext('2d');
export const panelTex = new THREE.CanvasTexture(panelCanvas);
panelTex.colorSpace = THREE.SRGBColorSpace;
panelTex.anisotropy = 4;
export const NEST_SIGN = vec(0, 0.37, -0.12);
export const panelHome = NEST_SIGN.clone();
// Where the panel should be: over the nest (or the night window), unless the player has turned away from it
export const panelAt = panelHome.clone();
export let panelTurn = 0; // which way it faces there
export let panelSize = 1; // how big it is there

export function hangPanel(p, turn, size) {
  if (!panelAt.equals(panelHome) || panelAt.distanceTo(p) > 0.001) panelAt.copy(p);
  panelHome.copy(p);
  panelTurn = turn;
  panelSize = size;
}

export const panel = mesh(
  new THREE.PlaneGeometry(0.5, (0.5 * 380) / 1024),
  new THREE.MeshBasicMaterial({ map: panelTex, transparent: true }),
  root,
  [0, 0.37, -0.12],
);
