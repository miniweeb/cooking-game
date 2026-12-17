// 3D market street: stalls on both sides, the home garden behind a gate at the far end.
// Uses the kitchen's renderer; App swaps which scene is drawn.
import * as THREE from 'three';
import { foodModel } from './items';
import { chefView, type ChefSkin, type ChefView } from './models';
import { PAL, at, box, cyl, rbox, sph, torus } from './kit';
import { GATE_X, PLANTS, STALLS, growth, plantById, streetLayout, type Spot } from '../game/market';
import type { GardenPlot } from '../core/save';

const WALK_MIN_Z = -1.3;
const WALK_MAX_Z = 1.3;
const SPEED = 4.6;

export interface MarketState {
  /** STALLS indices in street order */
  street: number[];
  /** per stall (STALLS index): open (true) or shuttered */
  open: boolean[];
  /** short label under each stall's name: day it opens */
  lockLabel: string[];
  stallName: (food: string) => string;
  gardenOpen: boolean;
  gardenLabel: string;
  gardenLock: string;
  plots: (GardenPlot | null)[];
  plotSize: number;
  plotPrice: (i: number) => string;
  now: number;
}

function signTexture(text: string, sub: string, bg: string, fg = '#3a2b3f'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(8, 8, 496, 144, 36);
  g.fill();
  g.lineWidth = 10;
  g.strokeStyle = '#3a2b3f';
  g.stroke();
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `800 ${sub ? 58 : 66}px "Baloo Bhai 2", sans-serif`;
  g.fillText(text, 256, sub ? 62 : 82, 460);
  if (sub) {
    g.font = '700 36px "Baloo Bhai 2", sans-serif';
    g.fillText(sub, 256, 118, 460);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function sign(text: string, sub: string, bg: string, w = 2.1): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, (w * 160) / 512), new THREE.MeshBasicMaterial({ map: signTexture(text, sub, bg), transparent: true }));
  return m;
}

export class MarketScene {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  private world = new THREE.Group();
  private chef: ChefView;
  pos = new THREE.Vector2(0, 0);
  private face = 0;
  private moveAmt = 0;
  private time = 0;
  layout = streetLayout([]);
  private ground = new THREE.Group();
  private plotGroups: THREE.Group[] = [];
  private stallGroups: THREE.Group[] = [];
  private gate = new THREE.Group();
  private marker: THREE.Mesh;
  near: Spot | null = null;

  constructor(skin?: ChefSkin, character = 'may') {
    this.scene.background = new THREE.Color(0xbfe9ff);
    this.scene.fog = new THREE.Fog(0xbfe9ff, 22, 42);
    this.scene.add(new THREE.HemisphereLight(0xfff4e0, 0x9bbf85, 1.5));
    const sun = new THREE.DirectionalLight(0xffffff, 1.8);
    sun.position.set(-4, 12, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10 });
    sun.shadow.bias = -0.0008;
    this.scene.add(sun, sun.target);
    this.sun = sun;
    this.scene.add(this.world);
    this.chef = chefView(character, 0x4cc9f0, skin);
    this.chef.ring.visible = false;
    this.world.add(this.chef.group);
    this.marker = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.25, 32), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9, depthWrite: false }));
    this.marker.rotation.x = -Math.PI / 2;
    this.marker.position.y = 0.03;
    this.world.add(this.marker);
  }
  private sun: THREE.DirectionalLight;

  private buildStreet() {
    this.world.remove(this.ground);
    const gr = (this.ground = new THREE.Group());
    const x0 = this.layout.gardenEndX - 1;
    const x1 = this.layout.endX + 3;
    const grass = box(x1 - x0 + 40, 0.1, 40, 0x9ed98b);
    grass.position.set((x0 + x1) / 2, -0.06, 0);
    grass.receiveShadow = true;
    gr.add(grass);
    // paving in the market, soil path in the garden
    for (let x = Math.ceil(x0 / 1.2) * 1.2; x < x1; x += 1.2) {
      const market = x > GATE_X;
      for (let z = -1.8; z <= 1.81; z += 1.2) {
        const even = (Math.round(x / 1.2) + Math.round(z / 1.2)) % 2 === 0;
        const tile = box(1.16, 0.04, 1.16, market ? (even ? 0xf3e3c3 : 0xe9d3ab) : even ? 0xd9b98c : 0xcfae80);
        tile.position.set(x, 0, z);
        tile.castShadow = false;
        tile.receiveShadow = true;
        gr.add(tile);
      }
    }
    // hedge + flowers along the front edge
    for (let x = x0 + 0.5; x < x1; x += 0.9) {
      gr.add(at(sph(0.42, 0x6ab04c, 8), x, 0.25, 3.6, [1.2, 0.7, 1]));
      if (Math.round(x / 0.9) % 3 === 0) gr.add(at(sph(0.1, [PAL.pink, PAL.yellow, 0xffffff][Math.round(x) % 3], 6), x + 0.2, 0.55, 3.4));
    }
    // "more stalls coming" barrier at the far end
    const bar = new THREE.Group();
    for (let i = 0; i < 2; i++) bar.add(at(box(0.12, 0.8, 0.12, PAL.woodDark), 0, 0.4, -1 + i * 2));
    for (let i = 0; i < 5; i++) bar.add(at(box(0.14, 0.22, 0.42, i % 2 ? 0xffffff : 0xf77f00), 0.02, 0.62, -0.84 + i * 0.42));
    bar.position.x = this.layout.endX + 1.4;
    gr.add(bar);
    this.world.add(gr);
  }

  /** (Re)build the stalls and garden from the save state. Cheap enough to call on every change. */
  refresh(st: MarketState): void {
    this.layout = streetLayout(st.street);
    this.buildStreet();
    for (const g of [...this.stallGroups, ...this.plotGroups, this.gate]) this.world.remove(g);
    this.stallGroups = [];
    this.plotGroups = [];
    this.gate = new THREE.Group();
    for (const spot of this.layout.spots) {
      if (spot.kind === 'stall') {
        const g = this.stallModel(spot, st);
        this.stallGroups.push(g);
        this.world.add(g);
      } else if (spot.kind === 'gate') {
        this.gateModel(spot, st);
        this.world.add(this.gate);
      } else {
        const g = this.plotModel(spot, st);
        this.plotGroups.push(g);
        this.world.add(g);
      }
    }
  }

  private stallModel(spot: Spot, st: MarketState): THREE.Group {
    const d = STALLS[spot.index];
    const open = st.open[spot.index];
    const color = new THREE.Color(d.color).getHex();
    const g = new THREE.Group();
    g.position.set(spot.x, 0, spot.z);
    // counter faces +z (towards the street) in local space
    g.add(at(rbox(2.5, 0.86, 1.1, 0.06, PAL.counterBody), 0, 0.43, 0));
    g.add(at(rbox(2.6, 0.1, 1.2, 0.04, PAL.counterTop), 0, 0.9, 0));
    g.add(at(box(2.3, 0.3, 0.04, color), 0, 0.55, 0.56));
    // posts + striped awning
    g.add(at(cyl(0.06, 0.06, 2.3, PAL.woodDark), -1.15, 1.15, -0.5), at(cyl(0.06, 0.06, 2.3, PAL.woodDark), 1.15, 1.15, -0.5));
    for (let i = 0; i < 7; i++) {
      const s = at(box(0.38, 0.05, 1.3, i % 2 ? 0xffffff : open ? color : 0xb8b0b8), -1.14 + i * 0.38, 2.25, 0.05);
      s.rotation.x = -0.32;
      g.add(s);
    }
    // name board on the awning
    const board = sign(st.stallName(d.food), open ? '' : st.lockLabel[spot.index], open ? '#fff8ec' : '#d9d2d6');
    board.position.set(0, 2.62, 0.25);
    board.rotation.x = -0.25;
    g.add(board);
    if (open) {
      for (let i = 0; i < 3; i++) {
        const f = foodModel(d.food);
        f.scale.setScalar(1.5);
        f.position.set(-0.7 + i * 0.7, 0.95, 0.05 + (i % 2) * 0.12);
        f.rotation.y = i * 0.8;
        g.add(f);
      }
    } else {
      // rolled-down shutter + padlock
      const sh = at(box(2.4, 1.25, 0.08, 0xa9a3ad), 0, 1.55, 0.45);
      g.add(sh);
      for (let i = 0; i < 5; i++) g.add(at(box(2.42, 0.03, 0.1, 0x8a8490), 0, 1.0 + i * 0.25, 0.45));
      g.add(at(torus(0.1, 0.03, 0x6c757d, Math.PI), 0, 1.22, 0.52), at(rbox(0.24, 0.2, 0.08, 0.03, 0xffd166), 0, 1.1, 0.52));
    }
    return g;
  }

  private gateModel(spot: Spot, st: MarketState) {
    const g = this.gate;
    g.position.set(spot.x, 0, 0);
    for (const z of [-1.9, 1.9]) g.add(at(rbox(0.3, 2.6, 0.3, 0.06, PAL.woodDark), 0, 1.3, z));
    g.add(at(box(0.22, 0.22, 4.2, 0x588157), 0, 2.6, 0));
    for (let z = -1.9; z <= 1.91; z += 0.48) g.add(at(sph(0.2, Math.round(z * 2) % 2 ? 0x80b918 : 0x52b788, 8), 0, 2.76, z));
    const s = sign(st.gardenLabel, st.gardenOpen ? '' : st.gardenLock, st.gardenOpen ? '#d8f3dc' : '#e9ecef', 2.2);
    s.position.set(0, 3.25, 0.2);
    g.add(s);
    if (!st.gardenOpen) {
      for (let z = -1.6; z <= 1.61; z += 0.4) g.add(at(box(0.08, 1.4, 0.08, PAL.wood), 0, 0.7, z));
      g.add(at(box(0.1, 0.12, 3.5, PAL.wood), 0, 1.15, 0), at(box(0.1, 0.12, 3.5, PAL.wood), 0, 0.35, 0));
    }
    // low white fence around the garden
    const x1 = this.layout.gardenEndX - spot.x;
    for (let x = -0.3; x > x1; x -= 0.5) for (const z of [-3.5, 3.5]) g.add(at(box(0.08, 0.6, 0.08, 0xffffff), x, 0.3, z));
    for (let z = -3.5; z <= 3.51; z += 0.5) g.add(at(box(0.08, 0.6, 0.08, 0xffffff), x1, 0.3, z));
    for (const z of [-3.5, 3.5]) g.add(at(box(-x1, 0.08, 0.06, 0xffffff), x1 / 2, 0.45, z));
  }

  private plotModel(spot: Spot, st: MarketState): THREE.Group {
    const g = new THREE.Group();
    g.position.set(spot.x, 0, spot.z);
    const owned = spot.index < st.plotSize;
    if (!owned) {
      g.add(at(box(1.9, 0.08, 1.3, 0x8fce7a), 0, 0.04, 0));
      const s = sign(st.plotPrice(spot.index), '', '#fff3bf', 1.1);
      s.position.set(0, 0.75, 0.2);
      g.add(at(cyl(0.04, 0.04, 0.6, PAL.woodDark), 0, 0.3, 0), s);
      return g;
    }
    g.add(at(rbox(2.0, 0.28, 1.4, 0.06, 0x8d5a34), 0, 0.14, 0));
    g.add(at(box(1.8, 0.04, 1.2, 0x5e3a1e), 0, 0.29, 0));
    const p = st.plots[spot.index];
    if (!p) return g;
    const pd = plantById(p.plant);
    const k = growth(p, st.now);
    const col = new THREE.Color(pd?.color ?? '#52b788').getHex();
    for (let i = 0; i < 3; i++) {
      const plant = new THREE.Group();
      plant.position.set(-0.55 + i * 0.55, 0.3, 0);
      const h = 0.15 + 0.55 * k;
      plant.add(at(cyl(0.03, 0.04, h, 0x2d6a4f, 6), 0, h / 2, 0));
      plant.add(at(sph(0.12 + 0.12 * k, 0x52b788, 8), 0.08, h * 0.8, 0, [1.3, 0.6, 1]));
      plant.add(at(sph(0.1 + 0.1 * k, 0x74c69d, 8), -0.08, h * 0.65, 0.04, [1.3, 0.6, 1]));
      if (k >= 1) for (let j = 0; j < 3; j++) plant.add(at(sph(0.09, col, 10), Math.cos(j * 2.1) * 0.15, h * 0.75 + j * 0.04, Math.sin(j * 2.1) * 0.15));
      plant.userData.ripe = k >= 1;
      g.add(plant);
    }
    g.userData.ripe = k >= 1;
    if (k >= 1) {
      const coin = at(cyl(0.22, 0.22, 0.06, 0xffcf33, 20), 0, 1.5, 0);
      coin.rotation.x = Math.PI / 2;
      coin.userData.coin = true;
      g.add(coin);
    }
    return g;
  }

  /** Walk the chef; returns the spot in reach, if any. */
  update(dt: number, mx: number, my: number, gardenOpen: boolean): Spot | null {
    this.time += dt;
    const len = Math.hypot(mx, my);
    const sp = len > 0.1 ? SPEED * Math.min(1, len) : 0;
    if (sp > 0) {
      this.pos.x += (mx / len) * sp * dt;
      this.pos.y += (my / len) * sp * dt;
      const target = Math.atan2(my, mx);
      const df = Math.atan2(Math.sin(target - this.face), Math.cos(target - this.face));
      this.face += df * Math.min(1, dt * 14);
    }
    this.moveAmt += ((sp > 0 ? 1 : 0) - this.moveAmt) * Math.min(1, dt * 10);
    const minX = gardenOpen ? this.layout.gardenEndX + 1.2 : GATE_X + 0.5;
    this.pos.x = Math.max(minX, Math.min(this.layout.endX + 0.6, this.pos.x));
    const inGarden = this.pos.x < GATE_X;
    this.pos.y = Math.max(inGarden ? -1.5 : WALK_MIN_Z, Math.min(inGarden ? 1.5 : WALK_MAX_Z, this.pos.y));
    // nearest interactable spot: stalls when near the back, plots on the side the chef leans to
    let best: Spot | null = null;
    let bd = 1.4;
    for (const s of this.layout.spots) {
      if (s.kind === 'gate') continue;
      if (s.kind === 'stall' && (inGarden || this.pos.y > 0.6)) continue;
      if (s.kind === 'plot' && (!inGarden || Math.sign(s.z) !== Math.sign(this.pos.y || -1))) continue;
      const dx = Math.abs(s.x - this.pos.x);
      if (dx < bd) {
        bd = dx;
        best = s;
      }
    }
    this.near = best;
    this.animate(dt);
    return best;
  }

  private animate(_dt: number) {
    const v = this.chef;
    const t = this.time;
    v.group.position.set(this.pos.x, 0, this.pos.y);
    v.group.rotation.y = -this.face + Math.PI / 2;
    const walk = this.moveAmt;
    const phase = t * 14;
    const bob = Math.abs(Math.sin(phase)) * 0.07 * walk;
    v.body.position.y = bob;
    v.body.rotation.x = walk * 0.12;
    v.footL.position.z = 0.03 + Math.sin(phase) * 0.14 * walk;
    v.footR.position.z = 0.03 - Math.sin(phase) * 0.14 * walk;
    v.footL.position.y = 0.06 + Math.max(0, Math.sin(phase)) * 0.06 * walk;
    v.footR.position.y = 0.06 + Math.max(0, -Math.sin(phase)) * 0.06 * walk;
    v.handL.position.set(-0.36, 0.42 + bob, 0.05 - Math.sin(phase) * 0.12 * walk);
    v.handR.position.set(0.36, 0.42 + bob, 0.05 + Math.sin(phase) * 0.12 * walk);
    v.head.rotation.z = Math.sin(phase * 0.5) * 0.06 * walk;
    // ripe plants wiggle
    for (const g of this.plotGroups)
      if (g.userData.ripe)
        g.children.forEach((c, i) => {
          if (c.userData.ripe) c.rotation.z = Math.sin(t * 4 + i) * 0.12;
          if (c.userData.coin) {
            c.rotation.z = t * 3;
            c.position.y = 1.5 + Math.sin(t * 4) * 0.1;
          }
        });
    // highlight ring under the spot in reach
    const n = this.near;
    this.marker.visible = !!n;
    if (n) {
      this.marker.position.x = n.x;
      this.marker.position.z = n.z - Math.sign(n.z) * (n.kind === 'stall' ? 1.3 : 1.1);
      this.marker.scale.setScalar(0.75 + Math.sin(t * 5) * 0.04);
    }
    // camera follows along the street
    const cx = this.camera.position.x + (this.pos.x - this.camera.position.x) * Math.min(1, _dt * 4);
    this.camera.position.set(cx, 9, 10);
    this.camera.lookAt(cx, 0.6, 0);
    this.sun.position.set(cx - 4, 12, 7);
    this.sun.target.position.set(cx, 0, 0);
  }

  snapCamera(): void {
    this.camera.position.x = this.pos.x;
  }

  render(renderer: THREE.WebGLRenderer): void {
    const size = renderer.getSize(new THREE.Vector2());
    this.camera.aspect = size.x / Math.max(1, size.y);
    this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      const mat = m.material as THREE.MeshBasicMaterial | undefined;
      if (mat?.map) mat.map.dispose();
    });
  }
}

export const PLANT_IDS = PLANTS.map((p) => p.id);
