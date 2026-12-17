// 3D market street: shophouses behind a row of stalls with vendors, shoppers strolling,
// the home garden behind a gate left of the entrance. Uses the kitchen's renderer.
import * as THREE from 'three';
import { foodModel } from './items';
import { chefView, type ChefSkin, type ChefView } from './models';
import { PAL, at, box, cone, cyl, mat, rbox, setAutoDetail, sph, torus } from './kit';
import { GATE_X, SHOPPERS, STALLS, growth, plantById, streetLayout, vendorOf, type Spot } from '../game/market';
import type { GardenPlot } from '../core/save';
import { animateNpc, catView, npcView, type CatView, type NpcLook, type NpcView } from './npc';

const WALK_MIN_Z = -1.25;
const WALK_MAX_Z = 1.35;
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
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 160;
  const g = cv.getContext('2d')!;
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
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function sign(text: string, sub: string, bg: string, w = 2.1): THREE.Mesh {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, (w * 160) / 512), new THREE.MeshBasicMaterial({ map: signTexture(text, sub, bg), transparent: true }));
}

setAutoDetail([0xf3e3c3, 0xe9d3ab], 'paving');
setAutoDetail([0xd9b98c, 0xcfae80], 'speckle');
setAutoDetail([0xffd6a5, 0xcaffbf, 0xa0c4ff, 0xffc6ff, 0xfdffb6, 0xbdb2ff, 0xffadad, 0x9bf6ff], 'plaster');
setAutoDetail([0xc8553d], 'tile');
setAutoDetail([0x6ab04c], 'leaf');
const HOUSE_COLORS = [0xffd6a5, 0xcaffbf, 0xa0c4ff, 0xffc6ff, 0xfdffb6, 0xbdb2ff, 0xffadad, 0x9bf6ff];
const POT_FLOWERS = [0x52b788, 0xff8fab, 0xffd166];

/** A two/three-storey Vietnamese shophouse front (nhà phố): balcony, shutters, plants, roof. */
function shophouse(i: number): THREE.Group {
  const g = new THREE.Group();
  const floors = 2 + (i % 3 === 1 ? 1 : 0);
  const col = HOUSE_COLORS[i % HOUSE_COLORS.length];
  const h = floors * 1.5;
  g.add(at(box(2.8, h, 1.2, col), 0, h / 2, 0));
  g.add(at(box(2.9, 0.18, 1.3, 0xffffff), 0, h + 0.09, 0));
  if (i % 2 === 0) {
    const roof = at(box(3, 0.12, 1.6, 0xc8553d), 0, h + 0.35, -0.1);
    roof.rotation.x = 0.35;
    g.add(roof);
  } else g.add(at(cyl(0.28, 0.28, 0.5, 0x9db4c0, 12), 0.8, h + 0.45, 0));
  const shutter = i % 2 ? 0x2a9d8f : 0x5e8c61;
  for (let f = 1; f < floors; f++) {
    const y = f * 1.5;
    for (const x of [-0.6, 0.6]) {
      g.add(at(box(0.7, 0.85, 0.06, 0x3a2b3f), x, y + 0.55, 0.61));
      g.add(at(box(0.3, 0.8, 0.05, shutter), x - 0.18, y + 0.55, 0.64), at(box(0.3, 0.8, 0.05, shutter), x + 0.18, y + 0.55, 0.64));
    }
    g.add(at(box(2.6, 0.08, 0.5, 0xffffff), 0, y, 0.85));
    for (let k = 0; k < 6; k++) g.add(at(box(0.04, 0.4, 0.04, 0xffffff), -1.25 + k * 0.5, y + 0.2, 1.08));
    g.add(at(box(2.6, 0.05, 0.05, 0xffffff), 0, y + 0.4, 1.08));
    [-0.9, 0.2, 1.0].forEach((x, k) => {
      g.add(at(cyl(0.1, 0.08, 0.16, 0xc8553d, 8), x, y + 0.12, 0.85));
      g.add(at(sph(0.15, POT_FLOWERS[(k + i) % 3], 8), x, y + 0.28, 0.85));
    });
  }
  g.add(at(box(2.2, 1.2, 0.06, 0x8d99ae), 0, 0.6, 0.61));
  for (let k = 0; k < 5; k++) g.add(at(box(2.2, 0.03, 0.08, 0x6c7a89), 0, 0.2 + k * 0.22, 0.63));
  return g;
}

/** Overflowing basket (thúng) of produce. */
function basket(food: string): THREE.Group {
  const g = new THREE.Group();
  g.add(at(cyl(0.34, 0.26, 0.22, 0xc98b54, 16, mat(0xc98b54, { detail: 'wicker', repeat: 3 })), 0, 0.11, 0));
  const rim = at(torus(0.34, 0.03, 0x8d5a34), 0, 0.22, 0);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  for (let i = 0; i < 4; i++) {
    const f = foodModel(food);
    f.scale.setScalar(1.05);
    const a = (i / 4) * Math.PI * 2;
    f.position.set(Math.cos(a) * 0.14, 0.22 + (i % 2) * 0.04, Math.sin(a) * 0.14);
    f.rotation.y = a;
    g.add(f);
  }
  return g;
}

function lantern(color: number): THREE.Group {
  const g = new THREE.Group();
  g.add(at(sph(0.16, color, 12), 0, 0, 0, [1, 1.2, 1]));
  g.add(at(cyl(0.06, 0.06, 0.05, 0xffd166, 8), 0, 0.2, 0), at(cyl(0.06, 0.06, 0.05, 0xffd166, 8), 0, -0.2, 0));
  g.add(at(cyl(0.008, 0.008, 0.25, PAL.ink, 4), 0, 0.34, 0));
  return g;
}

interface Walker {
  v: NpcView;
  x: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  pause: number;
  seed: number;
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
  private vendors = new Map<number, NpcView>();
  private walkers: Walker[] = [];
  private cat: CatView;
  private catState = { x: GATE_X - 4, z: 0.4, tx: GATE_X - 4, tz: 0.4, wait: 0 };
  private butterflies: THREE.Group[] = [];
  private splashes: { m: THREE.Mesh; v: THREE.Vector3; life: number }[] = [];
  private sun: THREE.DirectionalLight;
  near: Spot | null = null;
  /** stall index the player is talking to: that vendor keeps waving */
  talking: number | null = null;

  constructor(skin?: ChefSkin, character = 'may') {
    this.scene.background = new THREE.Color(0xbfe9ff);
    this.scene.fog = new THREE.Fog(0xbfe9ff, 20, 40);
    this.scene.add(new THREE.HemisphereLight(0xfff4e0, 0x9bbf85, 1.45));
    const sun = new THREE.DirectionalLight(0xfff1d6, 1.9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10 });
    sun.shadow.bias = -0.0008;
    this.scene.add(sun, sun.target);
    this.sun = sun;
    this.scene.add(this.world);
    this.chef = chefView(character, 0x4cc9f0, skin);
    this.world.add(this.chef.group);
    this.marker = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.25, 32), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9, depthWrite: false }));
    this.marker.rotation.x = -Math.PI / 2;
    this.marker.position.y = 0.03;
    this.world.add(this.marker);
    SHOPPERS.forEach((look, i) => {
      const v = npcView(look as NpcLook, 0.92);
      this.world.add(v.group);
      this.walkers.push({ v, x: i * 3.1 + 0.5, z: i % 2 ? 0.95 : 0.35, dir: i % 2 ? 1 : -1, speed: 0.9 + (i % 3) * 0.25, pause: 0, seed: i * 1.7 });
    });
    this.cat = catView();
    this.world.add(this.cat.group);
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Group();
      const col = [0xffd166, 0xff8fab, 0xffffff, 0xa0c4ff][i];
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.CircleGeometry(0.09, 8), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
        wing.position.x = s * 0.07;
        wing.rotation.x = -Math.PI / 2;
        wing.name = s < 0 ? 'L' : 'R';
        b.add(wing);
      }
      this.butterflies.push(b);
      this.world.add(b);
    }
  }

  private buildStreet() {
    this.world.remove(this.ground);
    const gr = (this.ground = new THREE.Group());
    const x0 = this.layout.gardenEndX - 1;
    const x1 = this.layout.endX + 3;
    const grass = box(x1 - x0 + 40, 0.1, 40, 0x9ed98b);
    grass.position.set((x0 + x1) / 2, -0.06, 0);
    grass.receiveShadow = true;
    gr.add(grass);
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
    // shophouses behind the stalls
    let k = 0;
    for (let x = GATE_X + 1.6; x < x1 + 2; x += 2.9) {
      const h = shophouse(k++);
      h.position.set(x, 0, -5.3);
      gr.add(h);
    }
    // street lamps with string lights between them
    const lamps: number[] = [];
    for (let x = GATE_X + 1.2; x < x1; x += 5.8) lamps.push(x);
    for (const x of lamps) {
      gr.add(at(cyl(0.06, 0.08, 2.8, 0x3a2b3f, 8), x, 1.4, 1.95));
      gr.add(at(sph(0.16, 0xfff3b0, 10), x, 2.85, 1.95));
      gr.add(at(cyl(0.18, 0.1, 0.12, 0x3a2b3f, 8), x, 3.0, 1.95));
    }
    // benches + potted trees along the front
    for (let x = GATE_X + 3.5; x < x1; x += 7.3) {
      const b = new THREE.Group();
      b.add(at(rbox(1.3, 0.08, 0.4, 0.03, PAL.wood), 0, 0.42, 0), at(rbox(1.3, 0.3, 0.06, 0.03, PAL.wood), 0, 0.65, -0.2));
      for (const s of [-0.55, 0.55]) b.add(at(box(0.08, 0.42, 0.36, 0x3a2b3f), s, 0.21, 0));
      b.position.set(x, 0, 2.55);
      b.rotation.y = Math.PI;
      gr.add(b);
      gr.add(at(cyl(0.3, 0.24, 0.45, 0xc8553d, 12), x + 2.4, 0.22, 2.6), at(sph(0.5, 0x52b788, 10), x + 2.4, 0.9, 2.6), at(sph(0.32, 0x74c69d, 8), x + 2.6, 1.15, 2.5));
    }
    // hedge + flowers along the front edge
    let n = 0;
    for (let x = x0 + 0.5; x < x1; x += 0.9) {
      gr.add(at(sph(0.42, 0x6ab04c, 8), x, 0.25, 3.6, [1.2, 0.7, 1]));
      if (n++ % 3 === 0) gr.add(at(sph(0.1, [PAL.pink, PAL.yellow, 0xffffff][n % 3], 6), x + 0.2, 0.55, 3.4));
    }
    // "more stalls coming" barrier at the far end
    const bar = new THREE.Group();
    for (let i = 0; i < 2; i++) bar.add(at(box(0.12, 0.8, 0.12, PAL.woodDark), 0, 0.4, -1 + i * 2));
    for (let i = 0; i < 5; i++) bar.add(at(box(0.14, 0.22, 0.42, i % 2 ? 0xffffff : 0xf77f00), 0.02, 0.62, -0.84 + i * 0.42));
    bar.add(at(cone(0.18, 0.4, 0xf77f00, 12), 0.5, 0.2, 0.6), at(cone(0.18, 0.4, 0xf77f00, 12), 0.5, 0.2, -0.4));
    bar.position.x = this.layout.endX + 1.4;
    gr.add(bar);
    this.buildGardenDecor(gr);
    this.world.add(gr);
  }

  private buildGardenDecor(gr: THREE.Group) {
    const x0 = this.layout.gardenEndX;
    const tree = new THREE.Group();
    tree.add(at(cyl(0.18, 0.26, 1.6, 0x8d5a34, 10), 0, 0.8, 0));
    for (const [x, y, z, r] of [[0, 2.0, 0, 0.9], [0.5, 1.7, 0.3, 0.6], [-0.5, 1.75, -0.2, 0.65], [0.1, 2.5, -0.1, 0.55]]) tree.add(at(sph(r, 0x40916c, 10), x, y, z));
    for (let i = 0; i < 6; i++) tree.add(at(sph(0.1, 0xffbe0b, 8), Math.cos(i) * 0.7, 1.5 + (i % 3) * 0.2, Math.sin(i) * 0.6 + 0.3, [0.8, 1.1, 0.8]));
    tree.position.set(x0 + 0.6, 0, -4.4);
    gr.add(tree);
    // scarecrow (bù nhìn) wearing a conical hat
    const sc = new THREE.Group();
    sc.add(at(cyl(0.04, 0.04, 1.6, PAL.woodDark, 6), 0, 0.8, 0));
    sc.add(at(box(1.0, 0.05, 0.05, PAL.woodDark), 0, 1.25, 0));
    sc.add(at(rbox(0.5, 0.5, 0.25, 0.08, 0xe76f51), 0, 1.15, 0));
    sc.add(at(sph(0.2, 0xf1dca7, 10), 0, 1.6, 0));
    sc.add(at(cone(0.38, 0.25, 0xf1dca7, 16), 0, 1.82, 0));
    sc.add(at(sph(0.03, PAL.ink, 6), -0.07, 1.62, 0.18), at(sph(0.03, PAL.ink, 6), 0.07, 1.62, 0.18));
    sc.position.set(GATE_X - 5.0, 0, -4.1);
    gr.add(sc);
    // well + watering can
    const well = new THREE.Group();
    well.add(at(cyl(0.45, 0.45, 0.5, 0xadb5bd, 14), 0, 0.25, 0), at(cyl(0.36, 0.36, 0.52, 0x1d3557, 14), 0, 0.26, 0));
    for (const x of [-0.42, 0.42]) well.add(at(box(0.06, 1.1, 0.06, PAL.woodDark), x, 0.8, 0));
    well.add(at(box(1.0, 0.08, 0.7, 0xc8553d), 0, 1.38, 0));
    well.position.set(x0 + 0.3, 0, 4.2);
    gr.add(well);
    const can = new THREE.Group();
    can.add(at(cyl(0.14, 0.16, 0.26, 0x4cc9f0, 12), 0, 0.13, 0));
    const spout = at(cyl(0.025, 0.035, 0.3, 0x4cc9f0, 6), 0.2, 0.2, 0);
    spout.rotation.z = -1;
    can.add(spout, at(torus(0.09, 0.02, 0x4cc9f0, Math.PI), 0, 0.3, 0));
    can.position.set(x0 + 1.1, 0, 4.1);
    gr.add(can);
    let n = 0;
    for (let x = x0 + 1.6; x < GATE_X - 0.4; x += 0.55) {
      gr.add(at(cyl(0.015, 0.015, 0.3, 0x2d6a4f, 4), x, 0.15, -4.0));
      gr.add(at(sph(0.08, [0xff8fab, 0xffd166, 0xffffff, 0xc77dff][n++ % 4], 6), x, 0.32, -4.0));
    }
  }

  /** (Re)build the stalls and garden from the save state. */
  refresh(st: MarketState): void {
    this.layout = streetLayout(st.street);
    this.buildStreet();
    for (const g of [...this.stallGroups, ...this.plotGroups, this.gate]) this.world.remove(g);
    this.stallGroups = [];
    this.plotGroups = [];
    this.vendors.clear();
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

  /** Only the garden beds (plants grow, get watered, get harvested). */
  refreshPlots(st: MarketState): void {
    for (const g of this.plotGroups) this.world.remove(g);
    this.plotGroups = this.layout.spots.filter((s) => s.kind === 'plot').map((s) => this.plotModel(s, st));
    for (const g of this.plotGroups) this.world.add(g);
  }

  private stallModel(spot: Spot, st: MarketState): THREE.Group {
    const d = STALLS[spot.index];
    const open = st.open[spot.index];
    const color = new THREE.Color(d.color).getHex();
    const pale = ['#ffffff', '#fff4e0', '#fefae0', '#fff1e6', '#e3f2fd'].includes(d.color.toLowerCase());
    const stripe = open ? (pale ? 0x8ecae6 : color) : 0xb8b0b8;
    const g = new THREE.Group();
    g.position.set(spot.x, 0, spot.z);
    // wooden counter (faces +z, the street)
    g.add(at(rbox(2.5, 0.8, 1.1, 0.06, PAL.wood), 0, 0.4, 0));
    for (let i = 0; i < 6; i++) g.add(at(box(0.03, 0.7, 0.02, PAL.woodDark), -1.05 + i * 0.42, 0.4, 0.56));
    g.add(at(rbox(2.6, 0.1, 1.2, 0.04, PAL.counterTop), 0, 0.84, 0));
    // posts + scalloped striped awning
    for (const x of [-1.2, 1.2]) g.add(at(cyl(0.06, 0.06, 2.9, PAL.woodDark), x, 1.45, -0.45));
    for (let i = 0; i < 7; i++) {
      const col = i % 2 ? 0xffffff : stripe;
      const s = at(box(0.38, 0.05, 1.35, col), -1.14 + i * 0.38, 2.75, 0.05);
      s.rotation.x = -0.32;
      g.add(s);
      const sc = at(cyl(0.19, 0.19, 0.04, col, 12), -1.14 + i * 0.38, 2.53, 0.72);
      sc.rotation.x = Math.PI / 2 - 0.32;
      sc.scale.set(1, 1, 0.6);
      g.add(sc);
    }
    const board = sign(st.stallName(d.food), open ? '' : st.lockLabel[spot.index], open ? '#fff8ec' : '#d9d2d6');
    board.position.set(0, 3.2, 0.2);
    board.rotation.x = -0.25;
    g.add(board);
    if (open) {
      // baskets at both ends of the counter, the middle stays clear so the vendor is visible
      for (const x of [-0.85, 0.85]) {
        const b = basket(d.food);
        b.position.set(x, 0.89, 0.18);
        g.add(b);
      }
      const crate = new THREE.Group();
      crate.add(at(rbox(0.55, 0.4, 0.45, 0.03, 0xd4a373), 0, 0.2, 0), at(rbox(0.5, 0.35, 0.42, 0.03, 0xc98b54), 0.05, 0.58, 0.02));
      const f = foodModel(d.food);
      f.scale.setScalar(1.2);
      f.position.set(0.05, 0.8, 0.02);
      crate.add(f);
      crate.position.set(1.6, 0, 0.25);
      g.add(crate);
      for (const x of [-1.2, 1.2]) {
        const l = lantern(PAL.red);
        l.position.set(x, 2.2, 0.55);
        g.add(l);
      }
      g.add(at(rbox(0.32, 0.2, 0.03, 0.02, 0xffffff), 0.95, 1.05, 0.62), at(box(0.2, 0.03, 0.01, 0xe63946), 0.95, 1.05, 0.64));
      const v = npcView(vendorOf(spot.index).look as NpcLook, 1.05);
      // standing on a little platform behind the counter
      g.add(at(box(1.0, 0.3, 0.5, PAL.woodDark), 0, 0.15, -0.75));
      v.group.position.set(0, 0.3, -0.72);
      g.add(v.group);
      this.vendors.set(spot.index, v);
    } else {
      g.add(at(box(2.4, 1.25, 0.08, 0xa9a3ad), 0, 1.5, 0.45));
      for (let i = 0; i < 5; i++) g.add(at(box(2.42, 0.03, 0.1, 0x8a8490), 0, 0.95 + i * 0.25, 0.45));
      g.add(at(torus(0.1, 0.03, 0x6c757d, Math.PI), 0, 1.17, 0.52), at(rbox(0.24, 0.2, 0.08, 0.03, 0xffd166), 0, 1.05, 0.52));
      g.add(at(rbox(0.5, 0.35, 0.4, 0.03, 0xd4a373), 1.55, 0.17, 0.2));
    }
    return g;
  }

  private gateModel(spot: Spot, st: MarketState) {
    const g = this.gate;
    g.position.set(spot.x, 0, 0);
    for (const z of [-1.9, 1.9]) g.add(at(rbox(0.3, 2.6, 0.3, 0.06, PAL.woodDark), 0, 1.3, z));
    g.add(at(box(0.22, 0.22, 4.2, 0x588157), 0, 2.6, 0));
    let n = 0;
    for (let z = -1.9; z <= 1.91; z += 0.48) g.add(at(sph(0.2, n++ % 2 ? 0x80b918 : 0x52b788, 8), 0, 2.76, z));
    for (let z = -1.7; z <= 1.71; z += 0.85) g.add(at(sph(0.08, 0xff8fab, 6), 0.1, 2.85, z));
    const s = sign(st.gardenLabel, st.gardenOpen ? '' : st.gardenLock, st.gardenOpen ? '#d8f3dc' : '#e9ecef', 2.2);
    s.position.set(0, 3.25, 0.2);
    g.add(s);
    if (!st.gardenOpen) {
      for (let z = -1.6; z <= 1.61; z += 0.4) g.add(at(box(0.08, 1.4, 0.08, PAL.wood), 0, 0.7, z));
      g.add(at(box(0.1, 0.12, 3.5, PAL.wood), 0, 1.15, 0), at(box(0.1, 0.12, 3.5, PAL.wood), 0, 0.35, 0));
    }
    const x1 = this.layout.gardenEndX - spot.x;
    for (let x = -0.3; x > x1; x -= 0.5) for (const z of [-3.5, 3.5]) g.add(at(box(0.08, 0.6, 0.08, 0xffffff), x, 0.3, z));
    for (let z = -3.5; z <= 3.51; z += 0.5) g.add(at(box(0.08, 0.6, 0.08, 0xffffff), x1, 0.3, z));
    for (const z of [-3.5, 3.5]) g.add(at(box(-x1, 0.08, 0.06, 0xffffff), x1 / 2, 0.45, z));
  }

  /** One plant at growth k (0..1), shaped by species. */
  private plantModel(id: string, k: number, color: number): THREE.Group {
    const g = new THREE.Group();
    if (k < 0.15) {
      g.add(at(sph(0.14, 0x6b4423, 8), 0, 0, 0, [1, 0.4, 1]));
      g.add(at(sph(0.04, 0x52b788, 6), 0, 0.07, 0));
      return g;
    }
    const s = 0.4 + 0.6 * Math.min(1, k);
    const ripe = k >= 1;
    switch (id) {
      case 'mint':
        for (let i = 0; i < 7; i++) {
          const a = i * 0.9;
          g.add(at(sph(0.09, i % 2 ? 0x52b788 : 0x74c69d, 6), Math.cos(a) * 0.13 * s, 0.12 * s + (i % 3) * 0.05 * s, Math.sin(a) * 0.13 * s, [1.3, 0.5, 1]));
        }
        if (ripe) g.add(at(sph(0.05, 0xd8f3dc, 6), 0, 0.3, 0));
        break;
      case 'strawberry':
        for (let i = 0; i < 5; i++) {
          const a = i * 1.26;
          g.add(at(sph(0.11, 0x40916c, 6), Math.cos(a) * 0.15 * s, 0.08 * s, Math.sin(a) * 0.15 * s, [1.3, 0.4, 1]));
        }
        if (k > 0.6) for (let i = 0; i < 3; i++) g.add(at(sph(0.035, 0xffffff, 6), Math.cos(i * 2) * 0.12, 0.16, Math.sin(i * 2) * 0.12));
        if (ripe)
          for (let i = 0; i < 3; i++) {
            const b = at(cone(0.06, 0.12, color, 8), Math.cos(i * 2.1 + 0.5) * 0.2, 0.08, Math.sin(i * 2.1 + 0.5) * 0.2);
            b.rotation.x = Math.PI;
            g.add(b);
          }
        break;
      case 'pandan':
        for (let i = 0; i < 6; i++) {
          const blade = at(box(0.05, 0.5 * s, 0.015, i % 2 ? 0x2d6a4f : 0x40916c), 0, 0.25 * s, 0);
          blade.rotation.set(Math.sin(i * 1.1) * 0.35, i * 1.05, Math.cos(i * 1.1) * 0.35);
          g.add(blade);
        }
        break;
      case 'blueberry':
        g.add(at(cyl(0.03, 0.04, 0.25 * s, 0x6b4423, 6), 0, 0.12 * s, 0));
        g.add(at(sph(0.22 * s, 0x2d6a4f, 8), 0, 0.32 * s, 0, [1.2, 0.9, 1.2]));
        if (ripe) for (let i = 0; i < 7; i++) g.add(at(sph(0.04, color, 6), Math.cos(i * 0.9) * 0.24, 0.3 + (i % 3) * 0.06, Math.sin(i * 0.9) * 0.24));
        break;
      default:
        g.add(at(cyl(0.04, 0.06, 0.55 * s, 0x8d5a34, 6), 0, 0.27 * s, 0));
        g.add(at(sph(0.26 * s, 0x40916c, 8), 0, 0.6 * s, 0), at(sph(0.18 * s, 0x52b788, 8), 0.15 * s, 0.5 * s, 0.1));
        if (ripe) for (let i = 0; i < 3; i++) g.add(at(sph(0.07, color, 8), Math.cos(i * 2.1) * 0.22, 0.45, Math.sin(i * 2.1) * 0.22, [0.8, 1.15, 0.8]));
    }
    return g;
  }

  private plotModel(spot: Spot, st: MarketState): THREE.Group {
    const g = new THREE.Group();
    g.position.set(spot.x, 0, spot.z);
    if (spot.index >= st.plotSize) {
      g.add(at(box(1.9, 0.08, 1.3, 0x8fce7a), 0, 0.04, 0));
      for (let i = 0; i < 6; i++) g.add(at(cone(0.05, 0.16, 0x6ab04c, 4), -0.7 + i * 0.28, 0.15, (i % 2) * 0.3 - 0.15));
      const s = sign(st.plotPrice(spot.index), '', '#fff3bf', 1.1);
      s.position.set(0, 0.75, 0.2);
      g.add(at(cyl(0.04, 0.04, 0.6, PAL.woodDark), 0, 0.3, 0), s);
      return g;
    }
    g.add(at(rbox(2.0, 0.28, 1.4, 0.06, 0x8d5a34), 0, 0.14, 0));
    const p = st.plots[spot.index];
    const wet = !!p?.w;
    g.add(at(box(1.8, 0.04, 1.2, wet ? 0x3e2512 : 0x5e3a1e), 0, 0.29, 0));
    for (let i = 0; i < 3; i++) g.add(at(box(1.7, 0.03, 0.1, wet ? 0x33200f : 0x4f3018), 0, 0.31, -0.4 + i * 0.4));
    if (!p) return g;
    const pd = plantById(p.plant);
    const k = growth(p, st.now);
    const col = new THREE.Color(pd?.color ?? '#52b788').getHex();
    for (let i = 0; i < 3; i++) {
      const plant = this.plantModel(p.plant, k, col);
      plant.position.set(-0.55 + i * 0.55, 0.32, (i % 2) * 0.15 - 0.05);
      plant.userData.sway = i;
      g.add(plant);
    }
    g.add(at(box(0.04, 0.3, 0.04, PAL.woodDark), 0.85, 0.42, 0.55), at(box(0.22, 0.14, 0.03, col), 0.85, 0.6, 0.56));
    g.userData.ripe = k >= 1;
    if (k >= 1) {
      const coin = at(cyl(0.22, 0.22, 0.06, 0xffcf33, 20), 0, 1.5, 0);
      coin.rotation.x = Math.PI / 2;
      coin.userData.coin = true;
      g.add(coin);
    }
    return g;
  }

  /** Water droplets over a plot. */
  splash(plot: number): void {
    const s = this.layout.spots.find((x) => x.kind === 'plot' && x.index === plot);
    if (!s) return;
    for (let i = 0; i < 24; i++) {
      const m = sph(0.05, 0x4cc9f0, 6);
      m.position.set(s.x + (Math.random() - 0.5) * 1.6, 1.4 + Math.random() * 0.5, s.z + (Math.random() - 0.5) * 1);
      this.world.add(m);
      this.splashes.push({ m, v: new THREE.Vector3(0, -2 - Math.random() * 2, 0), life: 0.7 + Math.random() * 0.3 });
    }
  }

  /** Screen position (CSS px) of a point above a stall's vendor or a plot. */
  screenPos(spot: Spot, w: number, h: number, y = 2.0): { x: number; y: number } {
    const p = new THREE.Vector3(spot.x, y, spot.kind === 'stall' ? spot.z - 0.72 : spot.z).project(this.camera);
    return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h };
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

  private animate(dt: number) {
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
    v.ring.scale.setScalar(1 + Math.sin(t * 5) * 0.05);

    // vendors: idle, turn towards the player when close, wave when greeting / talking
    for (const [stall, nv] of this.vendors) {
      const spot = this.layout.spots.find((s) => s.kind === 'stall' && s.index === stall);
      if (!spot) continue;
      const dx = this.pos.x - spot.x;
      const close = Math.abs(dx) < 1.6 && this.pos.y < 0.8;
      const want = close ? Math.atan2(dx, 2.0) * 0.8 : Math.sin(t * 0.4 + stall) * 0.3;
      nv.group.rotation.y += (want - nv.group.rotation.y) * Math.min(1, dt * 5);
      const wave = this.talking === stall ? 1 : close ? 0.6 : 0;
      animateNpc(nv, t, 0, wave, stall * 1.3);
    }
    // shoppers stroll, pause at stalls, stop for the player
    for (const w of this.walkers) {
      if (w.pause > 0) {
        w.pause -= dt;
        w.v.group.rotation.y += (Math.PI - w.v.group.rotation.y) * Math.min(1, dt * 4);
        animateNpc(w.v, t, 0, 0, w.seed);
      } else {
        const ahead = w.x + w.dir * 0.6;
        const blocked = Math.abs(ahead - this.pos.x) < 0.6 && Math.abs(w.z - this.pos.y) < 0.6;
        if (!blocked) w.x += w.dir * w.speed * dt;
        if (w.x > this.layout.endX + 0.5) w.dir = -1;
        if (w.x < GATE_X + 1) w.dir = 1;
        if (Math.random() < dt * 0.12) w.pause = 1.5 + Math.random() * 2.5;
        w.v.group.rotation.y = w.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        animateNpc(w.v, t, blocked ? 0 : 1, 0, w.seed);
      }
      w.v.group.position.set(w.x, 0, w.z);
    }
    // the cat wanders the garden
    const cs = this.catState;
    cs.wait -= dt;
    if (cs.wait <= 0 && Math.hypot(cs.tx - cs.x, cs.tz - cs.z) < 0.1) {
      cs.tx = this.layout.gardenEndX + 1 + Math.random() * (GATE_X - this.layout.gardenEndX - 2);
      cs.tz = (Math.random() - 0.5) * 2.6;
      cs.wait = 1 + Math.random() * 3;
    }
    const cdx = cs.tx - cs.x;
    const cdz = cs.tz - cs.z;
    const cd = Math.hypot(cdx, cdz);
    const moving = cs.wait <= 0 && cd > 0.1;
    if (moving) {
      cs.x += (cdx / cd) * 0.9 * dt;
      cs.z += (cdz / cd) * 0.9 * dt;
      this.cat.group.rotation.y = Math.atan2(cdx, cdz);
    }
    this.cat.group.position.set(cs.x, 0, cs.z);
    this.cat.tail.rotation.z = Math.sin(t * 3) * 0.5;
    this.cat.legs.forEach((l, i) => (l.rotation.x = moving ? Math.sin(t * 12 + (i % 2) * Math.PI) * 0.5 : 0));
    // butterflies over the garden
    this.butterflies.forEach((b, i) => {
      const cx = (this.layout.gardenEndX + GATE_X) / 2;
      b.position.set(cx + Math.sin(t * 0.5 + i * 1.7) * 3, 1.2 + Math.sin(t * 1.3 + i) * 0.3, Math.cos(t * 0.4 + i * 2.3) * 2.4);
      b.rotation.y = t * 0.5 + i;
      for (const wing of b.children) wing.rotation.y = (wing.name === 'L' ? 1 : -1) * Math.abs(Math.sin(t * 14 + i)) * 1.1;
    });
    // plants sway, ripe ones more; coins spin
    for (const g of this.plotGroups)
      for (const c of g.children) {
        if (c.userData.sway !== undefined) c.rotation.z = Math.sin(t * 2 + c.userData.sway) * (g.userData.ripe ? 0.12 : 0.04);
        if (c.userData.coin) {
          c.rotation.z = t * 3;
          c.position.y = 1.5 + Math.sin(t * 4) * 0.1;
        }
      }
    this.splashes = this.splashes.filter((s) => {
      s.life -= dt;
      s.m.position.addScaledVector(s.v, dt);
      if (s.life <= 0 || s.m.position.y < 0.3) {
        this.world.remove(s.m);
        return false;
      }
      return true;
    });
    const n = this.near;
    this.marker.visible = !!n;
    if (n) {
      this.marker.position.x = n.x;
      this.marker.position.z = n.z - Math.sign(n.z) * (n.kind === 'stall' ? 1.3 : 1.1);
      this.marker.scale.setScalar(0.75 + Math.sin(t * 5) * 0.04);
    }
    const cx = this.camera.position.x + (this.pos.x - this.camera.position.x) * Math.min(1, dt * 4);
    this.camera.position.set(cx, 8.2, 10.2);
    this.camera.lookAt(cx, 0.9, -0.6);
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
      const mat = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
      if (mat?.map) mat.map.dispose();
    });
  }
}
