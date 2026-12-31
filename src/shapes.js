// Materials and simple shapes, from which everything is built.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { vec } from './helpers.js';

// Matte things use the simple kind of material, which is quicker to draw. Only shiny ones (low roughness) need the full
// kind.
export const mat = (color, { roughness = 0.85, ...o } = {}) =>
  roughness < 0.5
    ? new THREE.MeshStandardMaterial({ color, roughness, ...o })
    : new THREE.MeshLambertMaterial({ color, ...o });

// for things that get a new color during play
export const recolored = color => {
  const m = mat(color);
  m.userData.changes = true;
  return m;
};

// colors come with the shape itself, point by point
export const painted = mat(0xffffff, { vertexColors: true });

export const mesh = (g, m, parent, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => {
  // small things need less detail, except on the owl's face
  if (g === ball && !parent.closeUp) {
    const big = Math.max(...s);
    g = big < 0.005 ? tinyBall : big < 0.013 ? smallBall : ball;
  }
  const o = new THREE.Mesh(g, m);
  o.position.set(...p);
  o.scale.set(...s);
  o.rotation.set(...r);
  parent.add(o);
  return o;
};

export const ball = new THREE.SphereGeometry(1, 28, 20);
export const smallBall = new THREE.SphereGeometry(1, 18, 13);
const tinyBall = new THREE.SphereGeometry(1, 11, 8);
export const cone = new THREE.ConeGeometry(1, 1, 14);

// joins a group's own meshes into as few as possible, so the headset has fewer things to draw
export function fuse(group) {
  const parts = group.children.filter(o => o.isMesh);
  const plain = m =>
    m.isMeshLambertMaterial && !m.vertexColors && !m.userData.changes && !m.transparent && !m.emissive.getHex();

  // matte colors are painted onto the shape itself, so different colors can share one mesh
  const kind = o => (plain(o.material) ? painted : o.material);
  for (const m of new Set(parts.map(kind))) {
    const same = parts.filter(o => kind(o) === m);
    if (same.length < 2) continue;
    const joined = mergeGeometries(
      same.map(o => {
        o.updateMatrix();
        const g = o.geometry.clone().applyMatrix4(o.matrix);
        const c = o.material.color;
        const n = g.attributes.position.count;
        if (m !== painted) return g;
        g.deleteAttribute('uv');
        if (g.attributes.color) return g;
        g.setAttribute(
          'color',
          new THREE.Float32BufferAttribute(
            Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]),
            3,
          ),
        );
        return g;
      }),
    );
    group.remove(...same);
    group.add(new THREE.Mesh(joined, m));
  }
}

// A shape from lists of numbers: where its points are, and what else belongs to each of them (color, normal and so on).
// Without normals it is smooth.
export function shapeFrom(lists, index) {
  const g = new THREE.BufferGeometry();
  const points = lists.position.length / 3;
  for (const [name, list] of Object.entries(lists)) {
    g.setAttribute(name, new THREE.Float32BufferAttribute(list, list.length / points));
  }
  g.setIndex(index);
  if (!lists.normal) g.computeVertexNormals();
  return g;
}

// a thin tapered rod between two points
export function limb(parent, from, to, r1, r2, m, sides = 8) {
  const a = vec(...from);
  const b = vec(...to);
  const o = mesh(
    new THREE.CylinderGeometry(r2, r1, a.distanceTo(b), sides),
    m,
    parent,
    a.clone().add(b).multiplyScalar(0.5).toArray(),
  );
  o.quaternion.setFromUnitVectors(vec(0, 1, 0), b.sub(a).normalize());
}

const rounded = (w, h, r) => {
  const q = new THREE.Shape();
  const x = w / 2 - r;
  const y = h / 2 - r;
  q.absarc(x, -y, r, -Math.PI / 2, 0);
  q.absarc(x, y, r, 0, Math.PI / 2);
  q.absarc(-x, y, r, Math.PI / 2, Math.PI);
  q.absarc(-x, -y, r, Math.PI, Math.PI * 1.5);
  return q;
};

export const slab = (w, h, depth, r, soft = 0.002) =>
  new THREE.ExtrudeGeometry(rounded(w - soft * 2, h - soft * 2, r - soft), {
    depth: depth - soft * 2,
    bevelSize: soft,
    bevelThickness: soft,
    bevelSegments: 3,
    curveSegments: 12,
  }).translate(0, 0, soft);

// a flat picture that can be drawn again: draw(x => ...) gets a canvas that is `wide` pixels across
export function sheet(w, h, parent, p, wide = 512) {
  const c = document.createElement('canvas');
  c.width = wide;
  c.height = Math.round((wide * h) / w);
  const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true }), parent, p);
  return {
    m,
    draw: f => {
      x.clearRect(0, 0, c.width, c.height);
      x.save();
      f(x, c.width, c.height);
      x.restore();
      t.needsUpdate = true;
    },
  };
}

export const FONT = 'system-ui, sans-serif';

export const bead = new THREE.SphereGeometry(1, 12, 9);
export const tinyBead = new THREE.SphereGeometry(1, 8, 6);
export const softBall = new THREE.SphereGeometry(1, 22, 15);
