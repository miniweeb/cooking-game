// Everything outside the kitchen: the shop floor with customers in front, the street behind,
// sidewalks on the sides, and seasonal decorations (Tết, Trung thu, Noel, or spring bunting).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SHOPPERS } from '../game/market';
import { at, box, cone, cyl, mat, rbox, sph, torus } from './kit';
import { animateNpc, npcView, type NpcView } from './npc';

export type Season = 'tet' | 'midautumn' | 'noel' | 'spring';

/** Season from the real calendar, so the bakery dresses up when the player's world does. */
export function seasonFor(d = new Date()): Season {
  const m = d.getMonth() + 1;
  if (m === 12) return 'noel';
  if (m === 1 || m === 2) return 'tet';
  if (m === 9 || m === 10) return 'midautumn';
  return 'spring';
}

interface Diner {
  v: NpcView;
  seed: number;
  /** customers walking in/out of the door */
  walk?: { x0: number; x1: number; z: number; speed: number; ph: number };
}

export class Surroundings {
  readonly group = new THREE.Group();
  private diners: Diner[] = [];
  private glows: THREE.MeshToonMaterial[] = [];
  private swing: THREE.Object3D[] = [];

  constructor(W: number, H: number, season: Season = seasonFor()) {
    const g = this.group;
    const cx = (W - 1) / 2;
    // outer ground: warm paving around the building, grass verge further out
    const pave = new THREE.Mesh(new THREE.PlaneGeometry(W + 16, H + 14), mat(0xd9b08c, { detail: 'paving', repeat: 22 }));
    pave.rotation.x = -Math.PI / 2;
    pave.position.set(cx, -0.025, (H - 1) / 2 + 1.5);
    pave.receiveShadow = true;
    g.add(pave);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), mat(0x8cc084, { detail: 'grass', repeat: 30 }));
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(cx, -0.04, H / 2);
    grass.receiveShadow = true;
    g.add(grass);

    this.shopFront(W, H, cx);
    this.street(W);
    this.sides(W, H);
    this.decorate(season, W, H, cx);
    this.bake();
  }

  /** Merge every static mesh per material: the street + shop decor become a handful of draw calls. */
  private bake() {
    const keep = new Set<THREE.Object3D>([...this.diners.map((d) => d.v.group), ...this.swing]);
    this.swing.length = 0; // lanterns bake too: a still lantern is cheaper than 40 draw calls
    keep.clear();
    for (const d of this.diners) keep.add(d.v.group);
    const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const casts = new Map<THREE.Material, boolean>();
    this.group.updateMatrixWorld(true);
    const dead: THREE.Object3D[] = [];
    for (const child of this.group.children) {
      if (keep.has(child)) continue;
      child.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || Array.isArray(m.material)) return;
        const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
        if (!geo.attributes.uv) return;
        geo.applyMatrix4(m.matrixWorld);
        const list = byMat.get(m.material) ?? [];
        list.push(geo);
        byMat.set(m.material, list);
        casts.set(m.material, (casts.get(m.material) ?? false) || m.castShadow);
      });
      dead.push(child);
    }
    for (const d of dead) d.removeFromParent();
    for (const [material, geos] of byMat) {
      const merged = mergeGeometries(geos, false);
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = casts.get(material) ?? false;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
  }

  // ------------------------------------------------------------ front of house (z > H)
  private shopFront(W: number, H: number, cx: number) {
    const g = this.group;
    const z0 = H + 0.2;
    // wooden shop floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W + 2, 4.2), mat(0xc98d5a, { detail: 'plank', repeat: 6 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, -0.01, z0 + 1.9);
    floor.receiveShadow = true;
    g.add(floor);
    // glass display case with cakes, centred
    const dc = new THREE.Group();
    dc.add(at(rbox(2.6, 0.7, 0.7, 0.05, 0xf3e3c3), 0, 0.35, 0));
    dc.add(at(box(2.5, 0.04, 0.62, 0xffffff), 0, 0.72, 0));
    dc.add(at(box(2.56, 0.42, 0.64, 0xdff4ff, mat(0xdff4ff, { transparent: 0.15 })), 0, 0.94, 0));
    dc.add(at(box(2.62, 0.03, 0.04, 0xb07a4a), 0, 1.16, 0.33), at(box(2.62, 0.03, 0.04, 0xb07a4a), 0, 1.16, -0.33));
    const cakes = [0xff8fab, 0xfff0b3, 0x7b4a2e, 0xb5e48c, 0xffc8dd];
    cakes.forEach((c, i) => {
      const x = -1 + i * 0.5;
      dc.add(at(cyl(0.16, 0.16, 0.14, c, 14), x, 0.81, 0.05), at(cyl(0.17, 0.17, 0.02, 0xffffff, 14), x, 0.745, 0.05));
      dc.add(at(sph(0.035, 0xe63946, 6), x, 0.9, 0.05));
    });
    dc.add(at(rbox(0.5, 0.3, 0.3, 0.04, 0x4a4e69), 1.05, 1.33, 0.05), at(box(0.3, 0.12, 0.02, 0x9ef01a, mat(0x9ef01a, { emissive: 0x3a6b00 })), 1.05, 1.38, 0.21));
    dc.position.set(cx, 0, z0 + 0.65);
    g.add(dc);
    // café tables with seated customers
    const looks = SHOPPERS;
    const spots = [cx - W / 2 + 1.6, cx + W / 2 - 1.6];
    spots.forEach((tx, k) => {
      const tz = z0 + 2.4;
      g.add(at(cyl(0.45, 0.45, 0.05, 0xfff8ec, 18), tx, 0.62, tz), at(cyl(0.05, 0.05, 0.6, 0x5c3d2e, 8), tx, 0.31, tz), at(cyl(0.22, 0.25, 0.03, 0x5c3d2e, 12), tx, 0.015, tz));
      g.add(at(cyl(0.05, 0.05, 0.1, 0xffffff, 8), tx + 0.1, 0.7, tz - 0.08), at(sph(0.07, 0xff8fab, 8), tx - 0.12, 0.7, tz + 0.05, [1, 0.7, 1]));
      for (const side of [-1, 1]) {
        const sx = tx + side * 0.72;
        g.add(at(rbox(0.38, 0.05, 0.38, 0.02, 0xe07a5f), sx, 0.42, tz), at(cyl(0.025, 0.025, 0.42, 0x3a2b3f, 6), sx, 0.21, tz));
        g.add(at(rbox(0.05, 0.4, 0.36, 0.02, 0xe07a5f), sx + side * 0.18, 0.66, tz));
        const v = npcView(looks[(k * 2 + (side > 0 ? 1 : 0)) % looks.length], 0.82);
        v.group.position.set(sx, 0.18, tz);
        v.group.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        animateNpc(v, 0, 0, 0, k * 3 + side);
        g.add(v.group); // seated diners are baked with the scenery
      }
    });
    // two passers-by walking along the shop window
    for (let i = 0; i < 2; i++) {
      const v = npcView(looks[(i + 3) % looks.length], 0.85);
      g.add(v.group);
      this.diners.push({ v, seed: 10 + i, walk: { x0: -3, x1: W + 2, z: z0 + 3.7 + i * 0.5, speed: 0.6 + i * 0.25, ph: i * 7 } });
    }
    // front low wall with planters closes the view
    g.add(at(rbox(W + 2, 0.35, 0.3, 0.05, 0xf4d9b8, mat(0xf4d9b8, { detail: 'plaster' })), cx, 0.17, z0 + 4.3));
    for (let x = -0.5; x < W; x += 2.2) {
      g.add(at(rbox(0.6, 0.3, 0.3, 0.04, 0xb5651d), x, 0.5, z0 + 4.3));
      for (let i = 0; i < 3; i++) g.add(at(sph(0.16, [0x2d6a4f, 0x40916c, 0x52b788][i], 8, mat([0x2d6a4f, 0x40916c, 0x52b788][i], { detail: 'leaf' })), x - 0.15 + i * 0.15, 0.75, z0 + 4.3));
    }
  }

  // ------------------------------------------------------------ behind the back wall
  private street(W: number) {
    const g = this.group;
    const zb = -2.2;
    const colors = [0xf6bd60, 0x84a59d, 0xf28482, 0xa8dadc, 0xcdb4db, 0xffd6a5];
    for (let i = 0, x = -4; x < W + 4; i++) {
      const w = 2.2 + (i % 3) * 0.5;
      const h = 3.6 + ((i * 7) % 5) * 0.45;
      const c = colors[i % colors.length];
      const hx = x + w / 2;
      g.add(at(rbox(w - 0.1, h, 1.6, 0.06, c, mat(c, { detail: 'plaster' })), hx, h / 2, zb - 1));
      g.add(at(rbox(w + 0.1, 0.25, 1.9, 0.05, 0xb5533c, mat(0xb5533c, { detail: 'tile' })), hx, h + 0.1, zb - 1));
      for (let f = 0; f < 2; f++) {
        const wy = 2.2 + f * 1.2;
        if (wy > h - 0.5) continue;
        const lit = (i + f) % 3 === 0;
        g.add(at(rbox(0.55, 0.65, 0.05, 0.03, lit ? 0xffe8a3 : 0x5e7c99, lit ? mat(0xffe8a3, { emissive: 0x7a5a10 }) : undefined), hx, wy, zb - 0.18));
        g.add(at(box(0.7, 0.06, 0.15, 0xffffff), hx, wy - 0.37, zb - 0.15));
      }
      x += w;
    }
    // trees + lamps between the building and the street
    for (let x = 0; x < W; x += 3.4) {
      g.add(at(cyl(0.09, 0.12, 1.4, 0x7f5539, 8), x + 1.2, 0.7, -1.6));
      for (let i = 0; i < 3; i++) g.add(at(sph(0.55 - i * 0.08, 0x52b788, 10, mat(0x52b788, { detail: 'leaf' })), x + 1.2 + (i - 1) * 0.25, 1.8 + i * 0.35, -1.6));
    }
  }

  private sides(W: number, H: number) {
    const g = this.group;
    for (const sx of [-2.4, W + 1.4]) {
      // bench, bicycle, sandwich-board menu, potted plants
      g.add(at(rbox(0.5, 0.06, 1.5, 0.02, 0xb07a4a, mat(0xb07a4a, { detail: 'plank' })), sx, 0.42, H * 0.35));
      for (const dz of [-0.6, 0.6]) g.add(at(box(0.45, 0.42, 0.06, 0x343a40), sx, 0.21, H * 0.35 + dz));
      const board = new THREE.Group();
      board.add(at(box(0.6, 0.8, 0.05, 0x2f3e46), 0, 0.5, 0.08).rotateX(-0.15), at(box(0.6, 0.8, 0.05, 0x2f3e46), 0, 0.5, -0.08).rotateX(0.15));
      for (let i = 0; i < 3; i++) board.add(at(box(0.38 - i * 0.06, 0.04, 0.01, 0xfdf0d5), 0, 0.72 - i * 0.14, 0.15).rotateX(-0.15));
      board.add(at(box(0.66, 0.06, 0.07, 0xb07a4a), 0, 0.92, 0));
      board.position.set(sx, 0, H * 0.75);
      board.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(board);
      for (const z of [-0.2, H - 0.6]) {
        g.add(at(cyl(0.28, 0.2, 0.45, 0xc8553d, 12), sx, 0.22, z));
        g.add(at(sph(0.38, 0x40916c, 10, mat(0x40916c, { detail: 'leaf' })), sx, 0.7, z, [1, 1.2, 1]));
      }
    }
    // a parked bicycle by the left wall
    const bike = new THREE.Group();
    for (const z of [-0.45, 0.45]) bike.add(at(torus(0.3, 0.03, 0x22223a), 0, 0.32, z).rotateY(Math.PI / 2));
    bike.add(at(cyl(0.025, 0.025, 0.9, 0x2a9d8f, 6), 0, 0.5, 0).rotateX(Math.PI / 2));
    bike.add(at(cyl(0.025, 0.025, 0.45, 0x2a9d8f, 6), 0, 0.55, -0.4), at(box(0.06, 0.04, 0.4, 0x22223a), 0, 0.8, -0.4));
    bike.add(at(rbox(0.3, 0.2, 0.25, 0.03, 0xc9a26b, mat(0xc9a26b, { detail: 'wicker' })), 0, 0.75, -0.6));
    bike.position.set(-2.4, 0, H * 0.35 + 1.6);
    g.add(bike);
  }

  // ------------------------------------------------------------ seasons
  private decorate(season: Season, W: number, H: number, cx: number) {
    const g = this.group;
    const lantern = (x: number, y: number, z: number, color: number, round = true) => {
      const m = mat(color, { emissive: color });
      m.emissiveIntensity = 0.35;
      this.glows.push(m);
      const l = new THREE.Group();
      l.add(at(cyl(0.006, 0.006, 0.3, 0x3a2b3f, 4), 0, 0.15, 0));
      l.add(round ? at(sph(0.2, color, 12, m), 0, -0.12, 0, [1, 0.85, 1]) : at(cyl(0.14, 0.14, 0.34, color, 6, m), 0, -0.12, 0));
      l.add(at(cyl(0.08, 0.08, 0.04, 0xf4c430, 8), 0, 0.05, 0), at(cyl(0.08, 0.08, 0.04, 0xf4c430, 8), 0, -0.3, 0));
      l.add(at(cyl(0.012, 0.012, 0.18, 0xf4c430, 4), 0, -0.42, 0));
      l.position.set(x, y, z);
      this.swing.push(l);
      g.add(l);
    };
    const string = (z: number, y: number, colors: number[], round: boolean) => {
      g.add(at(cyl(0.008, 0.008, W + 2, 0x3a2b3f, 4), cx, y + 0.3, z).rotateZ(Math.PI / 2));
      for (let x = -0.5, i = 0; x <= W - 0.5; x += 1.4, i++) lantern(x, y, z, colors[i % colors.length], round);
    };
    if (season === 'tet') {
      string(H + 0.4, 2.2, [0xd62828, 0xd62828, 0xf4a300], true);
      // peach-blossom (hoa đào) tree + kumquat pots by the door
      for (const x of [-1.6, W + 0.6]) {
        g.add(at(cyl(0.3, 0.22, 0.5, 0xc1121f, 12), x, 0.25, H + 0.8));
        g.add(at(cyl(0.05, 0.08, 1.3, 0x5a3e36, 6), x, 1.1, H + 0.8));
        for (let i = 0; i < 9; i++) g.add(at(sph(0.16, 0xffafcc, 8), x + Math.cos(i * 2.4) * 0.45, 1.6 + Math.sin(i * 1.7) * 0.35, H + 0.8 + Math.sin(i * 2.4) * 0.3));
      }
      for (const x of [cx - 2.2, cx + 2.2]) {
        g.add(at(cyl(0.25, 0.2, 0.35, 0xf4a300, 10), x, 0.17, H + 3.6));
        g.add(at(sph(0.35, 0x2d6a4f, 10, mat(0x2d6a4f, { detail: 'leaf' })), x, 0.65, H + 3.6));
        for (let i = 0; i < 6; i++) g.add(at(sph(0.06, 0xff9f1c, 6), x + Math.cos(i) * 0.3, 0.6 + (i % 3) * 0.12, H + 3.6 + Math.sin(i) * 0.3));
      }
    } else if (season === 'midautumn') {
      string(H + 0.4, 2.2, [0xff7b00, 0xffd60a, 0xd62828], false);
      // star lanterns on poles
      for (const x of [-1.6, W + 0.6]) {
        g.add(at(cyl(0.03, 0.03, 2, 0x7f5539, 6), x, 1, H + 0.8));
        const m = mat(0xffd60a, { emissive: 0xffaa00 });
        this.glows.push(m);
        const star = at(new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), m), x, 2.1, H + 0.8, [1, 1, 0.4]);
        this.swing.push(star);
        g.add(star);
      }
    } else if (season === 'noel') {
      // fairy lights along the front, a decorated tree by the door, snow on the street roofs
      for (let x = -0.8, i = 0; x <= W - 0.2; x += 0.45, i++) {
        const c = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4][i % 4];
        const m = mat(c, { emissive: c });
        this.glows.push(m);
        g.add(at(sph(0.05, c, 6, m), x, 2.3 + Math.sin(i * 0.9) * 0.06, H + 0.4));
      }
      g.add(at(cyl(0.008, 0.008, W + 1, 0x2d6a4f, 4), cx, 2.33, H + 0.4).rotateZ(Math.PI / 2));
      const tx = W + 0.6;
      g.add(at(cyl(0.1, 0.12, 0.4, 0x7f5539, 8), tx, 0.2, H + 1));
      for (let i = 0; i < 3; i++) g.add(at(cone(0.7 - i * 0.18, 0.8, 0x2d6a4f, 10, mat(0x2d6a4f, { detail: 'leaf' })), tx, 0.7 + i * 0.45, H + 1));
      g.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.14), mat(0xffd60a, { emissive: 0xaa8800 })), tx, 2.1, H + 1));
      for (let i = 0; i < 8; i++) g.add(at(sph(0.06, [0xff595e, 0xffca3a, 0x1982c4][i % 3], 6), tx + Math.cos(i * 2.3) * (0.5 - (i % 3) * 0.12), 0.75 + (i % 3) * 0.45, H + 1 + Math.sin(i * 2.3) * 0.4));
      for (let i = 0; i < 3; i++) g.add(at(rbox(0.3, 0.25, 0.3, 0.03, [0xe63946, 0x1982c4, 0xffca3a][i]), tx - 0.5 + i * 0.4, 0.12, H + 1.7), at(box(0.32, 0.05, 0.06, 0xffffff), tx - 0.5 + i * 0.4, 0.26, H + 1.7));
      for (let x = -4; x < W + 4; x += 2.4) g.add(at(rbox(2.4, 0.12, 1.8, 0.06, 0xffffff), x + 1.2, 5.1, -3.2));
    } else {
      // spring: colourful bunting across the shop front
      g.add(at(cyl(0.008, 0.008, W + 2, 0x3a2b3f, 4), cx, 2.4, H + 0.4).rotateZ(Math.PI / 2));
      for (let x = -0.8, i = 0; x <= W - 0.2; x += 0.5, i++) {
        const f = at(cone(0.13, 0.26, [0xff8fab, 0xffd166, 0x7bdcb5, 0x9bb1ff][i % 4], 3), x, 2.25, H + 0.4);
        f.rotation.x = Math.PI;
        g.add(f);
      }
    }
  }

  update(t: number): void {
    for (const d of this.diners) {
      if (d.walk) {
        const w = d.walk;
        const span = w.x1 - w.x0;
        const p = ((t * w.speed + w.ph) % (span * 2)) - span;
        d.v.group.position.set(w.x0 + Math.abs(p), 0, w.z);
        d.v.group.rotation.y = p >= 0 ? Math.PI / 2 : -Math.PI / 2;
        animateNpc(d.v, t, 1, 0, d.seed);
      } else animateNpc(d.v, t, 0, Math.sin(t * 0.7 + d.seed * 3) > 0.93 ? 1 : 0, d.seed);
    }
    this.glows.forEach((m, i) => (m.emissiveIntensity = 0.35 + Math.sin(t * 2 + i) * 0.12));
    this.swing.forEach((o, i) => (o.rotation.z = Math.sin(t * 1.3 + i) * 0.08));
  }
}
