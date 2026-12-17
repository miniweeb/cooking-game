// Tiny modelling kit: cached toon materials and primitive geometries.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { detailTexture, hasCanvas, type Detail } from './detail';

let gradient: THREE.DataTexture | null = null;
function gradientMap(): THREE.DataTexture {
  if (gradient) return gradient;
  const data = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  gradient = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  gradient.minFilter = THREE.NearestFilter;
  gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  return gradient;
}

const mats = new Map<string, THREE.Material>();
/** Colours that get a surface texture automatically (see detail.ts). */
const AUTO_DETAIL: Record<number, Detail> = {};
export function setAutoDetail(colors: number[], kind: Detail): void {
  for (const c of colors) AUTO_DETAIL[c] = kind;
}

export function mat(color: number | string, opts: { emissive?: number; transparent?: number; detail?: Detail | 'none'; repeat?: number } = {}): THREE.MeshToonMaterial {
  const hex = typeof color === 'number' ? color : new THREE.Color(color).getHex();
  const detail = opts.detail === 'none' ? undefined : (opts.detail ?? AUTO_DETAIL[hex]);
  const key = `${color}|${opts.emissive ?? ''}|${opts.transparent ?? ''}|${detail ?? ''}|${opts.repeat ?? 1}`;
  let m = mats.get(key) as THREE.MeshToonMaterial | undefined;
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, gradientMap: gradientMap() });
    if (detail && hasCanvas()) m.map = detailTexture(detail, opts.repeat ?? 1);
    if (opts.emissive !== undefined) {
      m.emissive = new THREE.Color(opts.emissive);
      m.emissiveIntensity = 1;
    }
    if (opts.transparent !== undefined) {
      m.transparent = true;
      m.opacity = opts.transparent;
      m.depthWrite = false;
    }
    mats.set(key, m);
  }
  return m;
}

/** Unique (non-shared) material, for things whose colour animates. */
export function uniqueMat(color: number, emissive = 0x000000): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ color, emissive, gradientMap: gradientMap() });
}

const geos = new Map<string, THREE.BufferGeometry>();
function geo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geos.get(key) as T | undefined;
  if (!g) {
    g = make();
    geos.set(key, g);
  }
  return g;
}

export function mesh(g: THREE.BufferGeometry, m: THREE.Material, shadow = true): THREE.Mesh {
  const me = new THREE.Mesh(g, m);
  // tiny trims (knobs, rivets, sprinkles) don't need a shadow pass of their own
  if (!g.boundingSphere) g.computeBoundingSphere();
  me.castShadow = shadow && g.boundingSphere!.radius > 0.09;
  me.receiveShadow = true;
  return me;
}

export function rbox(w: number, h: number, d: number, r: number, color: number | string, m?: THREE.Material) {
  const g = geo(`rb${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)));
  return mesh(g, m ?? mat(color));
}

export function box(w: number, h: number, d: number, color: number | string, m?: THREE.Material) {
  const g = geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
  return mesh(g, m ?? mat(color));
}

export function cyl(rt: number, rb: number, h: number, color: number | string, seg = 16, m?: THREE.Material) {
  const g = geo(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
  return mesh(g, m ?? mat(color));
}

export function sph(r: number, color: number | string, seg = 14, m?: THREE.Material) {
  const g = geo(`s${r},${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.75))));
  return mesh(g, m ?? mat(color));
}

export function cone(r: number, h: number, color: number | string, seg = 12, m?: THREE.Material) {
  const g = geo(`co${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg));
  return mesh(g, m ?? mat(color));
}

export function torus(r: number, tube: number, color: number | string, arc = Math.PI * 2, m?: THREE.Material) {
  const g = geo(`t${r},${tube},${arc}`, () => new THREE.TorusGeometry(r, tube, 8, 20, arc));
  return mesh(g, m ?? mat(color));
}

export function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number, s?: number | [number, number, number]): T {
  o.position.set(x, y, z);
  if (s !== undefined) {
    if (typeof s === 'number') o.scale.setScalar(s);
    else o.scale.set(s[0], s[1], s[2]);
  }
  return o;
}

export function group(...children: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();
  children.forEach((c) => g.add(c));
  return g;
}

export const PAL = {
  floorA: 0xf4dcb4,
  floorB: 0xdcb586,
  counterBody: 0xf4a259,
  counterSide: 0xe08a3c,
  counterTop: 0xf3dfc2,
  wood: 0xc98b54,
  woodDark: 0x8d5a34,
  metal: 0xc9d3dc,
  metalDark: 0x8a97a3,
  wall: 0xffc8b0,
  wallTrim: 0xe07a5f,
  cream: 0xfff8ec,
  white: 0xffffff,
  ink: 0x2b2234,
  red: 0xe63946,
  pink: 0xff8fab,
  mint: 0x7bdcb5,
  teal: 0x2ec4b6,
  yellow: 0xffd166,
  sponge: 0xf2c46d,
  spongeDark: 0xd99a3f,
  batter: 0xf7dc94,
  char: 0x2f2a28,
  strawberry: 0xe8304a,
  leaf: 0x4caf50,
  skin: 0xf6c9a0,
  skin2: 0xe2ad84,
};

// surfaces that read better with texture: wood, counters, metal, food
setAutoDetail([PAL.wood, PAL.woodDark, 0xd4a373, 0xc98b54, 0xbc8a5f, 0x8d5a34], 'wood');
setAutoDetail([PAL.counterBody, PAL.counterSide], 'plank');
setAutoDetail([PAL.counterTop, 0xfff3dc], 'stone');
setAutoDetail([PAL.metal, PAL.metalDark, 0xaab4be, 0xb8c2cc, 0x5c677d, 0x7d8597, 0xadb5bd], 'metal');
setAutoDetail([PAL.sponge, PAL.spongeDark, PAL.batter], 'sponge');
setAutoDetail([PAL.strawberry], 'seeds');
setAutoDetail([0x5e3a1e, 0x3e2512, 0x6b4423], 'soil');
setAutoDetail([0x9ed98b, 0x8fce7a], 'grass');
setAutoDetail([0x52b788, 0x40916c, 0x74c69d, 0x2d6a4f, PAL.leaf], 'leaf');
setAutoDetail([0xe9a23b, 0xf6e2b3], 'crust');
setAutoDetail([0xfffbf2, 0xffe5ec], 'cream');
setAutoDetail([0xd9e8f5, 0xc9d3dc], 'metal');
setAutoDetail([PAL.wall], 'plaster');

/**
 * Merge every mesh under `roots` into one mesh per material, added to `into`.
 * Source meshes are removed (their empty groups stay, so items can still be parented to them).
 * Only for things that never move again: each merged mesh is one draw call instead of dozens.
 */
export function bakeStatic(roots: THREE.Object3D[], into: THREE.Object3D): void {
  const byMat = new Map<THREE.Material, { geos: THREE.BufferGeometry[]; cast: boolean; recv: boolean }>();
  const dead: THREE.Mesh[] = [];
  for (const r of roots) {
    r.updateWorldMatrix(true, true);
    r.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || Array.isArray(m.material) || !m.visible) return;
      const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
      if (!geo.attributes.uv || !geo.attributes.normal) return;
      geo.applyMatrix4(m.matrixWorld);
      const e = byMat.get(m.material) ?? { geos: [], cast: false, recv: false };
      e.geos.push(geo);
      e.cast ||= m.castShadow;
      e.recv ||= m.receiveShadow;
      byMat.set(m.material, e);
      dead.push(m);
    });
  }
  for (const m of dead) m.removeFromParent();
  into.updateMatrixWorld(true);
  const inv = into.matrixWorld.clone().invert();
  for (const [material, e] of byMat) {
    const merged = mergeGeometries(e.geos, false);
    if (!merged) continue;
    merged.applyMatrix4(inv);
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = e.cast;
    mesh.receiveShadow = true;
    into.add(mesh);
  }
}
