// Three.js view of a Game. Reads simulation state; never mutates it.
import * as THREE from 'three';
import type { Game } from '../game/sim';
import type { Item, Station } from '../game/types';
import { itemKey, itemModel, plateStack } from './items';
import { PAL, at, box, cyl, mat, rbox, sph, bakeStatic } from './kit';
import { floorTexture } from './detail';
import { Surroundings } from './surround';
import { InkPass } from './ink';
import { COUNTER_H, chefView, flameView, stationView, type ChefSkin, type ChefView, type StationView } from './models';

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  max: number;
  grow: number;
  gravity: number;
}

interface ItemSlot {
  key: string;
  obj: THREE.Group;
}

export const PLAYER_COLORS = [0x4cc9f0, 0xff70a6, 0x9ef01a];

export class SceneView {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  private world = new THREE.Group();
  private stationViews = new Map<number, StationView>();
  private stationItem = new Map<number, ItemSlot>();
  private stationExtra = new Map<number, ItemSlot>();
  private flames = new Map<number, THREE.Group>();
  private chefViews: ChefView[] = [];
  private chefItems = new Map<number, ItemSlot>();
  private floorObjs = new Map<number, ItemSlot>();
  private projObjs = new Map<number, ItemSlot>();
  private particles: Particle[] = [];
  private particleGeo = new THREE.SphereGeometry(1, 6, 5);
  private shake = 0;
  /** fraction of a sim step elapsed since the last step (0..1) */
  alpha = 1;
  /** equipped outfits per character, applied on build() */
  skins: Record<string, ChefSkin> = {};
  private hudPad = false;
  /** Reserve screen space for the in-game HUD (orders on top). */
  setHudPad(on: boolean): void {
    if (on === this.hudPad) return;
    this.hudPad = on;
    if (this.game) this.frameCamera();
  }
  private camBase = new THREE.Vector3();
  private camTarget = new THREE.Vector3();
  private time = 0;
  private blinkT: number[] = [0, 1.7];
  private highlights: THREE.Mesh[] = [];
  private pops: number[] = [0, 0];
  game: Game | null = null;
  screenShake = true;

  constructor(private container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    // render at least 1.5× on 1× screens: supersampling sharpens edges and fine texture detail
    this.renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio, 1.5), 2));
    this.renderer.info.autoReset = false;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // filmic curve: deeper shadows, creamy highlights instead of flat pastel
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
    this.scene.background = new THREE.Color(0x9fc9a0);
    this.scene.fog = new THREE.Fog(0x9fc9a0, 30, 60);

    // warm key from the window side, cool sky fill, a soft bounce from the front: reads as a lit room
    const hemi = new THREE.HemisphereLight(0xdfeeff, 0x6a4434, 0.75);
    this.scene.add(hemi);
    const fill = new THREE.DirectionalLight(0x9ec5ff, 0.55);
    fill.position.set(10, 6, -6);
    this.scene.add(fill);
    const sun = new THREE.DirectionalLight(0xffe2b8, 3.0);
    sun.position.set(-6, 14, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -18;
    sun.shadow.camera.right = 18;
    sun.shadow.camera.top = 18;
    sun.shadow.camera.bottom = -18;
    sun.shadow.bias = -0.0008;
    sun.shadow.radius = 2.5;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sun = sun;
    this.scene.add(this.world);
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }
  private sun: THREE.DirectionalLight;
  private surround: Surroundings | null = null;
  private ink = new InkPass();

  resize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.ink.setSize(this.renderer);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.game) this.frameCamera();
  }

  private frameCamera() {
    const g = this.game!;
    const cx = (g.width - 1) / 2;
    const cz = (g.height - 1) / 2;
    // fit both width and height of the kitchen
    const fov = (this.camera.fov * Math.PI) / 180;
    // keep the kitchen clear of the HUD: order cards on top, score/timer at the bottom
    const h = this.container.clientHeight || window.innerHeight;
    const w = this.container.clientWidth || window.innerWidth;
    const top = this.hudPad ? Math.min(h * 0.22, 175) : 0;
    const bottom = this.hudPad ? Math.min(h * 0.08, 70) : 0;
    const avail = Math.max(0.5, (h - top - bottom) / h);
    this.camera.setViewOffset(w, h, 0, -(top - bottom) / 2, w, h);
    const needH = (g.height + 4.2) / avail;
    const needW = g.width + 4.4;
    const distH = needH / 2 / Math.tan(fov / 2);
    const distW = needW / 2 / Math.tan(fov / 2) / this.camera.aspect;
    const dist = Math.max(distH, distW) * 1.02;
    const pitch = 0.95; // radians from horizontal
    this.camTarget.set(cx, 0, cz + 1.1);
    this.camBase.set(cx, Math.sin(pitch) * dist, cz + 1.1 + Math.cos(pitch) * dist);
    this.camera.position.copy(this.camBase);
    this.camera.lookAt(this.camTarget);
    this.sun.position.set(cx - 6, 14, cz + 8);
    this.sun.target.position.set(cx, 0, cz);
  }

  build(game: Game): void {
    this.game = game;
    this.world.clear();
    this.stationViews.clear();
    this.stationItem.clear();
    this.stationExtra.clear();
    this.flames.clear();
    this.floorObjs.clear();
    this.projObjs.clear();
    this.particles.forEach((p) => p.mesh.removeFromParent());
    this.particles = [];
    this.buildRoom(game);
    // room pieces only (taken before stations are added: animated stations must stay live)
    const roomParts = this.world.children.filter((o) => o.name !== 'cat' && o !== this.surround?.group);
    for (const st of game.stations) {
      const v = stationView(st);
      v.group.position.set(st.x, 0, st.y);
      v.group.rotation.y = faceFloor(game, st.x, st.y);
      this.world.add(v.group);
      this.stationViews.set(st.id, v);
    }
    // one merged mesh per material for the room and every station that never animates
    const staticStations = [...this.stationViews.values()].flatMap((v) => (v.update ? v.group.children.filter((c) => c.userData.static) : [v.group]));
    const baked = new THREE.Group();
    this.world.add(baked);
    bakeStatic([...roomParts, ...staticStations], baked);
    this.chefViews = game.chefs.map((c, i) => {
      const v = chefView(c.character, PLAYER_COLORS[i], this.skins[c.character]);
      this.world.add(v.group);
      return v;
    });
    this.chefItems.clear();
    this.highlights = game.chefs.map((_c, i) => {
      const shape = new THREE.Shape();
      const r = 0.12;
      const h = 0.52;
      shape.moveTo(-h + r, -h);
      shape.lineTo(h - r, -h);
      shape.quadraticCurveTo(h, -h, h, -h + r);
      shape.lineTo(h, h - r);
      shape.quadraticCurveTo(h, h, h - r, h);
      shape.lineTo(-h + r, h);
      shape.quadraticCurveTo(-h, h, -h, h - r);
      shape.lineTo(-h, -h + r);
      shape.quadraticCurveTo(-h, -h, -h + r, -h);
      const hole = new THREE.Path();
      const k = 0.43;
      hole.moveTo(-k, -k);
      hole.lineTo(k, -k);
      hole.lineTo(k, k);
      hole.lineTo(-k, k);
      shape.holes.push(hole);
      const m = new THREE.Mesh(
        new THREE.ShapeGeometry(shape),
        new THREE.MeshBasicMaterial({ color: PLAYER_COLORS[i], transparent: true, opacity: 0.9, depthWrite: false }),
      );
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = 5;
      m.visible = false;
      this.world.add(m);
      return m;
    });
    this.frameCamera();
  }

  private buildRoom(g: Game) {
    // checkered floor: one plane with a tiny nearest-filtered texture
    const W = g.width + 2;
    const H = g.height + 2;
    const tex = floorTexture(W, H, new THREE.Color(PAL.floorA), new THREE.Color(PAL.floorB));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshToonMaterial({ map: tex }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set((g.width - 1) / 2, 0, (g.height - 1) / 2);
    floor.receiveShadow = true;
    this.world.add(floor);
    // shop floor + customers in front, street behind, seasonal decor
    this.surround = new Surroundings(g.width, g.height);
    this.world.add(this.surround.group);
    // back wall with windows and shelves
    const wallH = 2.4;
    const back = at(rbox(g.width + 2, wallH, 0.4, 0.05, PAL.wall), (g.width - 1) / 2, wallH / 2, -0.95);
    this.world.add(back);
    this.world.add(at(box(g.width + 2.02, 0.14, 0.44, PAL.wallTrim), (g.width - 1) / 2, wallH, -0.95));
    this.world.add(at(box(g.width + 2.02, 0.5, 0.44, 0xf4978e), (g.width - 1) / 2, 0.25, -0.95));
    for (let x = 1; x < g.width - 1; x += 4) {
      const w = at(rbox(1.4, 0.8, 0.1, 0.05, 0xbde0fe), x + 0.5, 1.7, -0.74);
      const frame = at(rbox(1.56, 0.96, 0.06, 0.05, 0xffffff), x + 0.5, 1.7, -0.77);
      this.world.add(frame, w);
      this.world.add(at(box(0.06, 0.8, 0.12, 0xffffff), x + 0.5, 1.7, -0.72));
      // bunting
      for (let i = 0; i < 4; i++) {
        const flag = at(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 3), mat([PAL.pink, PAL.yellow, PAL.mint, 0x9bb1ff][i])), x - 0.4 + i * 0.5 + 1.2, 2.2, -0.7);
        flag.rotation.x = Math.PI;
        this.world.add(flag);
      }
    }
    // side walls (low)
    for (const sx of [-1, g.width]) {
      this.world.add(at(rbox(0.4, 1.2, g.height + 2, 0.05, PAL.wall), sx + (sx < 0 ? 0.05 : -0.05), 0.6, (g.height - 1) / 2));
    }
    // a sleepy cat (Bột) on the back wall shelf: a tiny nod to the story
    const cat = new THREE.Group();
    cat.add(at(sph(0.28, 0xf2a65a, 12), 0, 0, 0, [1.3, 0.8, 1]));
    cat.add(at(sph(0.19, 0xf2a65a, 12), 0.33, 0.1, 0.05));
    cat.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.13, 4), mat(0xf2a65a)), 0.26, 0.28, 0.05));
    cat.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.13, 4), mat(0xf2a65a)), 0.42, 0.27, 0.05));
    cat.add(at(cyl(0.05, 0.04, 0.45, 0xd98b45, 6), -0.35, -0.05, 0.12).rotateZ(1.3));
    cat.add(at(box(0.08, 0.015, 0.01, PAL.ink), 0.29, 0.12, 0.23), at(box(0.08, 0.015, 0.01, PAL.ink), 0.39, 0.12, 0.23));
    cat.position.set(g.width - 2.3, 2.62, -0.95);
    cat.name = 'cat';
    this.world.add(cat);
    // shelf
    this.world.add(at(box(2.2, 0.08, 0.5, PAL.woodDark), g.width - 2.3, 2.4, -0.85));
  }

  // ---------------------------------------------------------------- per frame
  update(dt: number): void {
    const g = this.game;
    if (!g) return;
    this.time += dt;
    const t = this.time;
    for (const st of g.stations) this.syncStation(st, t, dt);
    g.chefs.forEach((_c, i) => this.syncChef(i, dt));
    this.syncFloor();
    this.syncProjectiles();
    this.highlights.forEach((h, i) => {
      const chefId = g.control[i];
      const st = chefId === undefined ? null : g.targetStation(g.chefs[chefId]);
      h.visible = !!st;
      if (st) {
        h.position.set(st.x, (st.type === 'bin' ? 0.86 : COUNTER_H) + 0.02, st.y);
        h.scale.setScalar(1 + Math.sin(t * 8) * 0.03);
      }
    });
    this.updateParticles(dt);
    this.surround?.update(t);
    const cat = this.world.getObjectByName('cat');
    if (cat) cat.scale.y = 1 + Math.sin(t * 1.5) * 0.04;
    // shake
    if (this.shake > 0 && this.screenShake) {
      this.shake = Math.max(0, this.shake - dt * 2.5);
      const s = this.shake * 0.12;
      this.camera.position.set(this.camBase.x + (Math.random() - 0.5) * s, this.camBase.y + (Math.random() - 0.5) * s, this.camBase.z);
    } else this.camera.position.copy(this.camBase);
    this.renderer.info.reset();
    this.ink.render(this.renderer, this.scene, this.camera);
  }

  private setSlot(map: Map<number, ItemSlot>, id: number, it: Item | null, parent: THREE.Object3D, pos?: THREE.Vector3): ItemSlot | null {
    const cur = map.get(id);
    if (!it) {
      if (cur) {
        cur.obj.removeFromParent();
        map.delete(id);
      }
      return null;
    }
    const key = itemKey(it);
    if (cur && cur.key === key) {
      if (cur.obj.parent !== parent) parent.add(cur.obj);
      if (pos) cur.obj.position.copy(pos);
      return cur;
    }
    if (cur) cur.obj.removeFromParent();
    const obj = itemModel(it);
    parent.add(obj);
    if (pos) obj.position.copy(pos);
    const slot = { key, obj };
    map.set(id, slot);
    return slot;
  }

  private syncStation(st: Station, t: number, dt: number) {
    const v = this.stationViews.get(st.id)!;
    v.update?.(st, t, dt);
    // bounce on interaction
    const b = st.busy > 0 ? Math.sin((st.busy / 0.25) * Math.PI) * 0.06 : 0;
    v.group.scale.set(1 + b * 0.5, 1 - b, 1 + b * 0.5);
    const slot = this.setSlot(this.stationItem, st.id, st.item, v.group, v.itemAnchor);
    if (slot && st.type === 'board' && st.item && st.item.progress > 0) {
      slot.obj.rotation.y = Math.sin(t * 20) * 0.05;
    }
    // stacks
    let extra: Item | null = null;
    if ((st.type === 'plates' || st.type === 'return') && st.plates > 0) {
      extra = { uid: 0, type: st.type === 'return' ? 'dirty' : 'plate', contents: [], progress: 0, cook: 0, count: st.plates, flip: 0 };
    }
    if (st.type === 'sink' && (st.clean > 0 || st.dirty > 0)) {
      extra = { uid: 0, type: st.clean > 0 ? 'plate' : 'dirty', contents: [], progress: 0, cook: 0, count: Math.max(st.clean, st.dirty), flip: 0 };
    }
    if (st.type === 'mixer' && st.mixer?.out) extra = null;
    const cur = this.stationExtra.get(st.id);
    const key = extra ? `${extra.type}${extra.count}` : '';
    if (!extra && cur) {
      cur.obj.removeFromParent();
      this.stationExtra.delete(st.id);
    } else if (extra && (!cur || cur.key !== key)) {
      cur?.obj.removeFromParent();
      const obj = extra.type === 'plate' && st.type === 'plates' ? plateStack(extra.count) : extra.type === 'plate' ? plateStack(extra.count) : plateStack(extra.count, true);
      obj.position.copy(v.itemAnchor);
      if (st.type === 'sink') {
        obj.position.set(0.3, COUNTER_H, 0.25);
        obj.scale.setScalar(0.7);
      }
      v.group.add(obj);
      this.stationExtra.set(st.id, { key, obj });
    }
    // fire
    let fl = this.flames.get(st.id);
    if (st.fire > 0) {
      if (!fl) {
        fl = flameView();
        fl.position.set(st.x, COUNTER_H, st.y);
        this.world.add(fl);
        this.flames.set(st.id, fl);
      }
      const s = 0.4 + st.fire * 0.9;
      fl.scale.set(s, s * (1 + Math.sin(t * 20 + st.id) * 0.15), s);
      fl.children.forEach((c, i) => (c.scale.y = 1 + Math.sin(t * (14 + i * 3) + i) * 0.25));
      if (Math.random() < dt * 5) this.emit('smoke', st.x, COUNTER_H + 0.8, st.y, 1);
      if (Math.random() < dt * 14) this.emit('ember', st.x, COUNTER_H + 0.3, st.y, 1);
    } else if (fl) {
      fl.removeFromParent();
      this.flames.delete(st.id);
    }
    // smoke from charred food
    const charred = st.item?.contents.includes('charred') || st.item?.food === 'charred';
    if (charred && st.fire <= 0 && Math.random() < dt * 4) this.emit('smoke', st.x, COUNTER_H + 0.4, st.y, 1);
    // flour puff while sifting
    if (st.type === 'sifter' && st.item && st.item.progress > 0 && Math.random() < dt * 20) this.emit('flour', st.x, COUNTER_H + 0.2, st.y, 1);
  }

  private syncChef(i: number, dt: number) {
    const g = this.game!;
    const c = g.chefs[i];
    const v = this.chefViews[i];
    const t = this.time;
    // interpolate between the last two fixed sim steps for smooth motion on any refresh rate
    const a = this.alpha;
    const df = Math.atan2(Math.sin(c.face - c.pface), Math.cos(c.face - c.pface));
    v.group.position.set(c.px + (c.x - c.px) * a, 0, c.py + (c.y - c.py) * a);
    v.group.rotation.y = -(c.pface + df * a) + Math.PI / 2;
    const walk = c.moveAmt;
    const phase = t * 14;
    const bob = Math.abs(Math.sin(phase)) * 0.07 * walk;
    const dashing = c.dashTime > 0;
    v.body.position.y = bob;
    v.body.rotation.x = walk * 0.12 + (dashing ? 0.25 : 0);
    this.pops[i] = Math.max(0, this.pops[i] - dt);
    const pop = Math.sin((this.pops[i] / 0.22) * Math.PI) * 0.12;
    v.body.scale.set((dashing ? 0.9 : 1) + pop, (dashing ? 1.12 : 1 + Math.sin(t * 3 + i) * 0.015) - pop, (dashing ? 0.9 : 1) + pop);
    v.footL.position.z = 0.03 + Math.sin(phase) * 0.14 * walk;
    v.footR.position.z = 0.03 - Math.sin(phase) * 0.14 * walk;
    v.footL.position.y = 0.06 + Math.max(0, Math.sin(phase)) * 0.06 * walk;
    v.footR.position.y = 0.06 + Math.max(0, -Math.sin(phase)) * 0.06 * walk;
    const holding = !!c.held;
    if (c.working) {
      const chop = Math.sin(t * 28);
      v.handL.position.set(-0.2, 0.62 + chop * 0.12, 0.42);
      v.handR.position.set(0.2, 0.62 - chop * 0.12, 0.42);
      v.head.rotation.x = 0.25;
    } else if (holding) {
      v.handL.position.set(-0.24, 0.52 + bob, 0.36);
      v.handR.position.set(0.24, 0.52 + bob, 0.36);
      v.head.rotation.x = 0.05;
    } else {
      v.handL.position.set(-0.36, 0.42 + bob, 0.05 - Math.sin(phase) * 0.12 * walk);
      v.handR.position.set(0.36, 0.42 + bob, 0.05 + Math.sin(phase) * 0.12 * walk);
      v.head.rotation.x = 0;
    }
    v.head.rotation.z = Math.sin(phase * 0.5) * 0.06 * walk;
    // blink
    this.blinkT[i] -= dt;
    const blink = this.blinkT[i] < 0.12 && this.blinkT[i] > 0;
    if (this.blinkT[i] < 0) this.blinkT[i] = 2 + Math.random() * 3;
    v.eyes.forEach((e) => (e.scale.y = blink ? 0.15 : 1.15));
    // selection ring
    const controlled = g.control.includes(i);
    v.ring.visible = controlled;
    const ringColor = PLAYER_COLORS[Math.max(0, g.control.indexOf(i))];
    this.highlights.forEach((h, k) => ((h.material as THREE.MeshBasicMaterial).color.setHex(PLAYER_COLORS[k])));
    (v.ring.material as THREE.MeshBasicMaterial).color.setHex(ringColor);
    v.ring.scale.setScalar(1 + Math.sin(t * 5) * 0.05);
    // held item
    const pos = new THREE.Vector3(0, 0.5 + bob, 0.42);
    this.setSlot(this.chefItems, i, c.held, v.group, pos);
    if (dashing && Math.random() < 0.8) this.emit('dust', c.x, 0.1, c.y, 1);
    if (walk > 0.6 && Math.random() < dt * 6) this.emit('dust', c.x, 0.05, c.y, 1);
    if (c.spraying) {
      const fx = Math.cos(c.face);
      const fy = Math.sin(c.face);
      for (let k = 0; k < 2; k++) this.emit('spray', c.x + fx * 0.6, 0.6, c.y + fy * 0.6, 1, fx, fy);
    }
  }

  private syncFloor() {
    const g = this.game!;
    const seen = new Set<number>();
    for (const f of g.floorItems) {
      seen.add(f.item.uid);
      this.setSlot(this.floorObjs, f.item.uid, f.item, this.world, new THREE.Vector3(f.x, 0.02, f.y));
    }
    for (const [id, s] of this.floorObjs) {
      if (seen.has(id)) continue;
      s.obj.removeFromParent();
      this.floorObjs.delete(id);
    }
  }

  private syncProjectiles() {
    const g = this.game!;
    const seen = new Set<number>();
    for (const p of g.projectiles) {
      seen.add(p.item.uid);
      const s = this.setSlot(this.projObjs, p.item.uid, p.item, this.world, new THREE.Vector3(p.x, p.h, p.y));
      if (s) s.obj.rotation.x += 0.3;
    }
    for (const [id, s] of this.projObjs) {
      if (seen.has(id)) continue;
      s.obj.removeFromParent();
      this.projObjs.delete(id);
    }
  }

  // ---------------------------------------------------------------- fx
  emit(kind: 'smoke' | 'ember' | 'flour' | 'dust' | 'spark' | 'spray' | 'steam', x: number, y: number, z: number, n = 1, dx = 0, dz = 0): void {
    if (this.particles.length > 400) return;
    const conf = {
      smoke: { c: 0x8a8a94, s: 0.09, life: 1.2, grow: 0.7, g: -0.7, v: 0.35, op: 0.45 },
      ember: { c: 0xffb703, s: 0.04, life: 0.6, grow: -0.5, g: -1.5, v: 0.8, op: 1 },
      flour: { c: 0xffffff, s: 0.06, life: 0.7, grow: 1.4, g: 0.6, v: 0.5, op: 0.8 },
      dust: { c: 0xe8d5b7, s: 0.07, life: 0.5, grow: 0.8, g: -0.3, v: 0.4, op: 0.7 },
      spark: { c: 0xffe066, s: 0.07, life: 0.9, grow: -0.6, g: 3, v: 3, op: 1 },
      spray: { c: 0xe0fbfc, s: 0.07, life: 0.45, grow: 1.2, g: 1, v: 0.5, op: 0.8 },
      steam: { c: 0xffffff, s: 0.08, life: 1, grow: 1.4, g: -0.8, v: 0.3, op: 0.5 },
    }[kind];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat(conf.c, { transparent: conf.op }));
      m.position.set(x + (Math.random() - 0.5) * 0.3, y, z + (Math.random() - 0.5) * 0.3);
      m.scale.setScalar(conf.s);
      const vel = new THREE.Vector3((Math.random() - 0.5) * conf.v, Math.random() * conf.v, (Math.random() - 0.5) * conf.v);
      if (kind === 'spray') vel.set(dx * 4.5 + (Math.random() - 0.5), 0.3 + Math.random() * 0.5, dz * 4.5 + (Math.random() - 0.5));
      if (kind === 'spark') vel.y = 2 + Math.random() * 2;
      this.world.add(m);
      this.particles.push({ mesh: m, vel, life: conf.life, max: conf.life, grow: conf.grow, gravity: conf.g });
    }
  }

  private updateParticles(dt: number) {
    const keep: Particle[] = [];
    for (const p of this.particles) {
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.removeFromParent();
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < 0.03) p.mesh.position.y = 0.03;
      const s = Math.max(0.001, p.mesh.scale.x * (1 + p.grow * dt));
      p.mesh.scale.setScalar(s);
      keep.push(p);
    }
    this.particles = keep;
  }

  /** Squash-and-stretch pop on a chef (pick/place/catch). */
  pop(chef: number): void {
    this.pops[chef] = 0.22;
  }

  addShake(amount: number): void {
    this.shake = Math.min(1, this.shake + amount);
  }

  /** Screen position (CSS px) of a world point. */
  project(x: number, y: number, z: number): { x: number; y: number } {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    const r = this.renderer.domElement.getBoundingClientRect();
    return { x: ((v.x + 1) / 2) * r.width + r.left, y: ((1 - v.y) / 2) * r.height + r.top };
  }

  stationTop(st: Station): { x: number; y: number } {
    return this.project(st.x, COUNTER_H + 1.0, st.y);
  }
}


/** Rotation so a station's front (+z) faces the open floor next to it (prefers the camera side). */
function faceFloor(g: Game, x: number, y: number): number {
  const open = (dx: number, dy: number) => {
    const nx = x + dx;
    const ny = y + dy;
    return nx >= 0 && ny >= 0 && nx < g.width && ny < g.height && !g.solid(nx, ny);
  };
  if (open(0, 1)) return 0;
  if (open(1, 0)) return Math.PI / 2;
  if (open(-1, 0)) return -Math.PI / 2;
  if (open(0, -1)) return Math.PI;
  return 0;
}
