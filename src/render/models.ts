// Station and chef models. Each builder returns a group plus handles for animation.
import * as THREE from 'three';
import type { Station } from '../game/types';
import { foodModel } from './items';
import { PAL, at, box, cone, cyl, group, mat, rbox, sph, torus, uniqueMat } from './kit';

export const COUNTER_H = 0.78;

export interface StationView {
  group: THREE.Group;
  /** where items sit, local to group */
  itemAnchor: THREE.Vector3;
  update?: (st: Station, t: number, dt: number) => void;
}

function counterBase(color = PAL.counterBody, top = PAL.counterTop): THREE.Group {
  const g = new THREE.Group();
  g.add(at(rbox(0.98, COUNTER_H - 0.1, 0.98, 0.06, color), 0, (COUNTER_H - 0.1) / 2, 0));
  g.add(at(rbox(1.0, 0.12, 1.0, 0.04, top), 0, COUNTER_H - 0.06, 0));
  // little front panel detail
  g.add(at(rbox(0.7, 0.38, 0.02, 0.01, PAL.counterSide), 0, 0.4, 0.49));
  // the cabinet never moves: safe to merge even when the station on top animates
  for (const c of g.children) c.userData.static = true;
  return g;
}

export function stationView(st: Station): StationView {
  const v = buildStation(st);
  // tools sitting on a cabinet are drawn 1.3× so they read at a glance; the cabinet keeps tile size
  const parts = v.group.children.filter((c) => !c.userData.static);
  if (parts.length && parts.length < v.group.children.length && st.type !== 'counter' && st.type !== 'crate') {
    // scale about the counter top without touching child positions (update() sets absolute heights)
    const tool = new THREE.Group();
    tool.position.y = COUNTER_H * (1 - 1.3);
    tool.scale.setScalar(1.3);
    for (const c of parts) tool.add(c);
    v.group.add(tool);
    v.itemAnchor.y = COUNTER_H + (v.itemAnchor.y - COUNTER_H) * 1.3;
  }
  return v;
}

function buildStation(st: Station): StationView {
  const anchor = new THREE.Vector3(0, COUNTER_H, 0);
  switch (st.type) {
    case 'counter':
      return { group: counterBase(), itemAnchor: anchor };
    case 'crate': {
      const g = new THREE.Group();
      g.add(at(rbox(0.96, COUNTER_H - 0.05, 0.96, 0.05, PAL.wood), 0, (COUNTER_H - 0.05) / 2, 0));
      for (const y of [0.2, 0.5]) g.add(at(box(1.0, 0.06, 1.0, PAL.woodDark), 0, y, 0));
      g.add(at(box(0.82, 0.02, 0.82, 0x6b4426), 0, COUNTER_H - 0.04, 0));
      // icon of contents on the lid
      const icon = foodModel(st.food!);
      icon.position.set(0, COUNTER_H - 0.02, 0.04);
      icon.scale.setScalar(1.75);
      g.add(icon);
      const lid = at(rbox(0.9, 0.06, 0.3, 0.02, PAL.wood), 0, COUNTER_H + 0.12, -0.42);
      lid.rotation.x = -1.1;
      g.add(lid);
      return { group: g, itemAnchor: new THREE.Vector3(0, COUNTER_H + 0.05, 0) };
    }
    case 'sifter': {
      const g = counterBase(0x3f8fa8, PAL.counterTop);
      const ring = at(torus(0.3, 0.04, PAL.metal), 0.0, COUNTER_H + 0.1, 0);
      ring.rotation.x = Math.PI / 2;
      const mesh = at(cyl(0.29, 0.29, 0.01, 0xdfe7ee, 20), 0, COUNTER_H + 0.08, 0);
      const handle = at(rbox(0.36, 0.05, 0.08, 0.02, PAL.wood), 0.45, COUNTER_H + 0.1, 0);
      const rim2 = at(torus(0.3, 0.015, PAL.metalDark), 0.0, COUNTER_H + 0.14, 0);
      rim2.rotation.x = Math.PI / 2;
      const wires = group();
      for (let i = -3; i <= 3; i++) wires.add(at(box(0.008, 0.008, Math.sqrt(0.29 * 0.29 - (i * 0.08) ** 2) * 2, 0xb8c2cc), i * 0.08, COUNTER_H + 0.09, 0));
      for (let i = -3; i <= 3; i++) wires.add(at(box(Math.sqrt(0.29 * 0.29 - (i * 0.08) ** 2) * 2, 0.008, 0.008, 0xb8c2cc), 0, COUNTER_H + 0.091, i * 0.08));
      const sieve = group(ring, rim2, mesh, wires, handle, at(sph(0.02, PAL.metal, 6), 0.3, COUNTER_H + 0.1, 0));
      // mixing bowl underneath catches the flour, the sieve rests on its rim
      g.add(at(cyl(0.36, 0.24, 0.22, PAL.metal, 22), 0, COUNTER_H + 0.11, 0));
      g.add(at(torus(0.36, 0.02, PAL.metal), 0, COUNTER_H + 0.22, 0).rotateX(Math.PI / 2));
      g.add(at(cyl(0.33, 0.33, 0.01, 0xf7efe0, 22), 0, COUNTER_H + 0.18, 0));
      sieve.position.set(-0.08, 0.16, 0);
      sieve.scale.setScalar(1.05);
      g.add(sieve);
      return {
        group: g,
        itemAnchor: new THREE.Vector3(0, COUNTER_H + 0.24, 0),
        update: (s, t) => {
          sieve.position.x = -0.08 + (s.busy > 0 || (s.item?.progress ?? 0) > 0 ? Math.sin(t * 30) * 0.03 : 0);
        },
      };
    }
    case 'board': {
      const g = counterBase();
      g.add(at(rbox(0.72, 0.05, 0.56, 0.02, 0xe3b67a, mat(0xe3b67a, { detail: 'wood' })), 0, COUNTER_H + 0.02, 0));
      // juice groove + hanging hole
      for (const [w, d, x, z] of [[0.62, 0.012, 0, 0.23], [0.62, 0.012, 0, -0.23], [0.012, 0.46, 0.31, 0], [0.012, 0.46, -0.31, 0]] as const)
        g.add(at(box(w, 0.01, d, 0xb98a4f), x, COUNTER_H + 0.046, z));
      g.add(at(cyl(0.025, 0.025, 0.01, 0x8a6234, 10), -0.3, COUNTER_H + 0.047, -0.2));
      const knife = group(
        at(box(0.3, 0.015, 0.08, PAL.metal), 0, 0, 0),
        at(box(0.3, 0.017, 0.012, 0xf4f7fa), 0, 0, -0.035),
        at(cone(0.04, 0.06, PAL.metal, 3), 0.17, 0, 0.01, [1, 0.2, 1]).rotateZ(-Math.PI / 2),
        at(box(0.02, 0.05, 0.09, PAL.metalDark), -0.15, 0, 0),
        at(rbox(0.16, 0.04, 0.05, 0.015, PAL.woodDark), -0.24, 0, 0),
        at(sph(0.008, PAL.metal, 6), -0.2, 0.02, 0),
        at(sph(0.008, PAL.metal, 6), -0.28, 0.02, 0),
      );
      knife.position.set(0.15, COUNTER_H + 0.06, 0.24);
      knife.rotation.y = 0.3;
      g.add(knife);
      return { group: g, itemAnchor: new THREE.Vector3(-0.05, COUNTER_H + 0.04, -0.05) };
    }
    case 'mixer': {
      const g = counterBase(0x2f9e6e);
      const bodyMat = mat(0x7bdcb5);
      const base = at(rbox(0.5, 0.1, 0.5, 0.05, 0, bodyMat), 0, COUNTER_H + 0.05, 0);
      const column = at(rbox(0.16, 0.6, 0.18, 0.06, 0, bodyMat), 0, COUNTER_H + 0.35, -0.18);
      const whisk = group(at(cyl(0.02, 0.02, 0.08, PAL.metal, 8), 0, 0, 0));
      for (let i = 0; i < 4; i++) whisk.add(at(torus(0.05, 0.005, PAL.metal), 0, -0.1, 0, [1, 1.6, 1]).rotateY((i * Math.PI) / 4));
      whisk.position.set(0, -0.14, 0.2);
      const head = group(
        at(rbox(0.22, 0.2, 0.5, 0.09, 0, bodyMat), 0, 0, 0.12),
        at(sph(0.12, 0, 14, bodyMat), 0, 0, -0.1, [0.95, 0.85, 0.8]),
        at(torus(0.1, 0.012, PAL.metal), 0, 0, 0.37).rotateY(0),
        at(cyl(0.06, 0.06, 0.02, PAL.metal, 14), 0, 0, 0.375).rotateX(Math.PI / 2),
        at(box(0.235, 0.025, 0.36, 0xfff3dc), 0, -0.03, 0.12),
        whisk,
      );
      head.position.set(0, COUNTER_H + 0.62, -0.18);
      // speed lever + tilt lock
      g.add(at(rbox(0.03, 0.03, 0.1, 0.01, PAL.metal), 0.1, COUNTER_H + 0.55, -0.2), at(sph(0.025, 0xfff3dc, 8), 0.1, COUNTER_H + 0.55, -0.14));
      const bowl = group(
        at(cyl(0.2, 0.13, 0.22, PAL.metal, 22), 0, 0, 0),
        at(torus(0.2, 0.012, PAL.metal), 0, 0.11, 0).rotateX(Math.PI / 2),
        at(torus(0.05, 0.012, PAL.metal, Math.PI), 0.21, 0.04, 0).rotateZ(-Math.PI / 2),
      );
      bowl.position.set(0, COUNTER_H + 0.21, 0.04);
      const fill = at(cyl(0.18, 0.18, 0.02, 0xffffff, 18, uniqueMat(0xffffff)), 0, COUNTER_H + 0.29, 0.04);
      fill.visible = false;
      g.add(base, column, head, bowl, fill);
      const fillMat = fill.material as THREE.MeshToonMaterial;
      return {
        group: g,
        itemAnchor: new THREE.Vector3(0, COUNTER_H + 0.3, 0.04),
        update: (s, t) => {
          const m = s.mixer!;
          const mixing = m.progress > 0 && !m.out;
          head.rotation.z = mixing ? Math.sin(t * 40) * 0.04 : 0;
          head.position.y = COUNTER_H + 0.62 + (mixing ? Math.abs(Math.sin(t * 25)) * 0.02 : 0);
          bowl.visible = !m.away;
          const n = m.out ? 3 : m.contents.length;
          fill.visible = n > 0 && !m.away;
          fill.position.y = COUNTER_H + 0.24 + n * 0.025;
          const c = m.out === 'batter' ? PAL.batter : m.out === 'cream_whipped' ? 0xfffbf2 : m.contents.includes('egg') ? 0xffe08a : 0xf3ead8;
          fillMat.color.setHex(c);
          fill.rotation.y = mixing ? t * 12 : 0;
        },
      };
    }
    case 'oven': {
      const g = new THREE.Group();
      g.add(at(rbox(0.98, COUNTER_H - 0.02, 0.98, 0.08, 0xe76f51), 0, (COUNTER_H - 0.02) / 2, 0));
      g.add(at(rbox(1.0, 0.1, 1.0, 0.04, 0x3d3d48), 0, COUNTER_H - 0.04, 0));
      // brushed-steel door frame + glass window with the rack visible behind it
      g.add(at(rbox(0.82, 0.52, 0.03, 0.03, PAL.metal), 0, 0.38, 0.49));
      const doorMat = uniqueMat(0x2a1f22, 0x000000);
      const door = at(rbox(0.6, 0.32, 0.03, 0.03, 0, doorMat), 0, 0.37, 0.505);
      g.add(door);
      g.add(at(box(0.56, 0.012, 0.01, 0x8a8f98), 0, 0.33, 0.52));
      g.add(at(box(0.56, 0.012, 0.01, 0x8a8f98), 0, 0.42, 0.52));
      g.add(at(box(0.16, 0.24, 0.005, 0xffffff, mat(0xffffff, { transparent: 0.18 })), -0.18, 0.4, 0.523).rotateZ(-0.25));
      // handle on two brackets
      g.add(at(cyl(0.022, 0.022, 0.6, PAL.metal, 10), 0, 0.6, 0.56).rotateZ(Math.PI / 2));
      for (const x of [-0.26, 0.26]) g.add(at(box(0.03, 0.03, 0.06, PAL.metalDark), x, 0.6, 0.53));
      // control strip: knobs with pointer marks + a little display
      g.add(at(rbox(0.9, 0.11, 0.03, 0.02, 0x3d3d48), 0, 0.71, 0.49));
      for (const x of [-0.34, -0.2, 0.2, 0.34]) {
        g.add(at(cyl(0.04, 0.045, 0.04, 0xfff3dc, 14), x, 0.71, 0.51).rotateX(Math.PI / 2));
        g.add(at(box(0.008, 0.035, 0.01, 0x3d3d48), x, 0.72, 0.535));
      }
      g.add(at(rbox(0.18, 0.06, 0.01, 0.01, 0x0e2a1c, uniqueMat(0x0e2a1c, 0x22ff88)), 0, 0.71, 0.51));
      // feet + steel side trims
      for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) g.add(at(cyl(0.035, 0.04, 0.04, 0x22222a, 8), x, 0.01, z));
      for (const x of [-0.495, 0.495]) g.add(at(box(0.012, 0.6, 0.9, 0xc95a3f), x, 0.36, 0));
      // grill on top
      for (const x of [-0.24, -0.08, 0.08, 0.24]) g.add(at(box(0.03, 0.02, 0.72, 0x22222a), x, COUNTER_H + 0.01, 0));
      g.add(at(box(0.62, 0.02, 0.03, 0x22222a), 0, COUNTER_H + 0.01, 0.34));
      g.add(at(box(0.62, 0.02, 0.03, 0x22222a), 0, COUNTER_H + 0.01, -0.34));
      return {
        group: g,
        itemAnchor: new THREE.Vector3(0, COUNTER_H + 0.02, 0),
        update: (s, t) => {
          const it = s.item;
          const baking = !!it && it.type === 'tin' && it.contents.length > 0;
          const f = it?.contents[0];
          const glow = baking ? (f === 'charred' ? 0x331100 : f === 'sponge' && it!.cook > 12 ? 0xff3300 : 0xff8a1f) : 0x000000;
          doorMat.emissive.setHex(glow);
          doorMat.emissiveIntensity = baking ? 0.6 + Math.sin(t * 6) * 0.15 : 0;
        },
      };
    }
    case 'sink': {
      const g = counterBase(0x2f74b5);
      // steel basin: rim + recessed floor + drain
      for (const [w, d, x, z] of [[0.74, 0.05, 0, 0.32], [0.74, 0.05, 0, -0.28], [0.05, 0.6, -0.36, 0.02], [0.05, 0.6, 0.36, 0.02]] as const)
        g.add(at(rbox(w, 0.06, d, 0.02, PAL.metal), x, COUNTER_H + 0.01, z));
      g.add(at(box(0.66, 0.02, 0.56, 0x7f8c96), 0, COUNTER_H - 0.03, 0.02));
      g.add(at(box(0.6, 0.012, 0.5, 0x9fd8ef, mat(0x9fd8ef, { transparent: 0.75 })), 0, COUNTER_H + 0.0, 0.02));
      g.add(at(torus(0.04, 0.01, PAL.metalDark), 0.12, COUNTER_H + 0.005, 0.12).rotateX(Math.PI / 2));
      // swan-neck faucet with two cross handles
      const tap = group(
        at(cyl(0.05, 0.06, 0.04, PAL.metal, 12), 0, 0.02, 0),
        at(cyl(0.025, 0.025, 0.32, PAL.metal, 10), 0, 0.18, 0),
        at(torus(0.09, 0.025, PAL.metal, Math.PI), 0, 0.34, 0.09).rotateY(Math.PI / 2),
        at(cyl(0.03, 0.022, 0.06, PAL.metal, 10), 0, 0.31, 0.18),
        at(box(0.1, 0.02, 0.02, 0xe63946), -0.13, 0.08, 0),
        at(box(0.1, 0.02, 0.02, 0x3a86ff), 0.13, 0.08, 0),
        at(cyl(0.02, 0.02, 0.06, PAL.metal, 8), -0.13, 0.04, 0),
        at(cyl(0.02, 0.02, 0.06, PAL.metal, 8), 0.13, 0.04, 0),
      );
      tap.position.set(0, COUNTER_H, -0.4);
      g.add(tap);
      // sponge + soap bottle on the rim
      g.add(at(rbox(0.12, 0.04, 0.08, 0.015, 0xffd166), 0.38, COUNTER_H + 0.06, -0.36), at(box(0.12, 0.015, 0.08, 0x2d9a6a), 0.38, COUNTER_H + 0.085, -0.36));
      g.add(at(rbox(0.07, 0.14, 0.05, 0.02, 0x7bdcb5, mat(0x7bdcb5, { transparent: 0.85 })), -0.38, COUNTER_H + 0.1, -0.38), at(cyl(0.012, 0.012, 0.05, 0xffffff, 6), -0.38, COUNTER_H + 0.19, -0.38));
      const bubbles = new THREE.Group();
      for (let i = 0; i < 5; i++) bubbles.add(at(sph(0.05 + (i % 3) * 0.02, 0xffffff, 8, mat(0xffffff, { transparent: 0.85 })), Math.cos(i * 2) * 0.2, COUNTER_H + 0.1, Math.sin(i * 2) * 0.15));
      g.add(bubbles);
      return {
        group: g,
        itemAnchor: new THREE.Vector3(0, COUNTER_H + 0.04, 0),
        update: (s, t) => {
          bubbles.visible = s.dirty > 0;
          bubbles.children.forEach((b, i) => (b.position.y = COUNTER_H + 0.08 + Math.abs(Math.sin(t * 3 + i)) * 0.08));
        },
      };
    }
    case 'return': {
      const g = counterBase(0x8a5fb0);
      g.add(at(rbox(0.8, 0.06, 0.8, 0.03, 0xa98fc0), 0, COUNTER_H + 0.01, 0));
      return { group: g, itemAnchor: new THREE.Vector3(0, COUNTER_H + 0.04, 0) };
    }
    case 'serve': {
      const g = new THREE.Group();
      g.add(at(rbox(0.98, COUNTER_H - 0.1, 0.98, 0.06, PAL.yellow), 0, (COUNTER_H - 0.1) / 2, 0));
      g.add(at(rbox(1.0, 0.12, 1.0, 0.04, 0xfff0b3), 0, COUNTER_H - 0.06, 0));
      // conveyor stripes to signal "out"
      for (let i = 0; i < 4; i++) g.add(at(box(0.9, 0.02, 0.08, 0xe9b949), 0, COUNTER_H + 0.005, -0.33 + i * 0.22));
      const bell = group(at(sph(0.1, 0xffcf33, 12), 0, 0.06, 0, [1, 0.8, 1]), at(cyl(0.12, 0.12, 0.02, PAL.metalDark, 12), 0, 0.0, 0), at(sph(0.025, PAL.metalDark, 6), 0, 0.15, 0));
      bell.position.set(0.32, COUNTER_H, -0.32);
      g.add(bell);
      // pickup window: posts + striped awning so the hand-off point stands out from the counters
      for (const px of [-0.44, 0.44]) g.add(at(rbox(0.08, 1.1, 0.08, 0.03, PAL.red), px, COUNTER_H + 0.55, -0.44));
      for (let i = 0; i < 5; i++) {
        const stripe = at(box(0.2, 0.05, 0.5, i % 2 ? 0xffffff : PAL.red), -0.4 + i * 0.2, COUNTER_H + 1.12, -0.25);
        stripe.rotation.x = 0.35;
        g.add(stripe);
      }
      g.add(at(rbox(1.0, 0.1, 0.1, 0.04, 0xffffff), 0, COUNTER_H + 1.05, -0.02));
      const arrow = group(at(cone(0.14, 0.24, 0x2d9a6a, 3), 0, 0, 0));
      arrow.position.set(0, COUNTER_H + 0.55, 0);
      arrow.rotation.z = Math.PI;
      g.add(arrow);
      return {
        group: g,
        itemAnchor: anchor,
        update: (_s, t) => {
          arrow.position.y = COUNTER_H + 0.55 + Math.sin(t * 4) * 0.06;
          arrow.rotation.y = t * 2;
        },
      };
    }
    case 'plates':
      return { group: counterBase(0xd65a5a), itemAnchor: new THREE.Vector3(0, COUNTER_H, 0) };
    case 'roller': {
      const g = counterBase(0xc9961a);
      g.add(at(rbox(0.8, 0.03, 0.62, 0.02, 0xf4e3c1), 0, COUNTER_H + 0.015, 0));
      const pin = group(
        at(cyl(0.07, 0.07, 0.56, PAL.wood, 14), 0, 0, 0).rotateZ(Math.PI / 2),
        at(cyl(0.035, 0.035, 0.18, PAL.woodDark, 8), 0.36, 0, 0).rotateZ(Math.PI / 2),
        at(cyl(0.035, 0.035, 0.18, PAL.woodDark, 8), -0.36, 0, 0).rotateZ(Math.PI / 2),
      );
      pin.position.set(0, COUNTER_H + 0.1, 0.28);
      g.add(pin);
      let last = 0;
      return {
        group: g,
        itemAnchor: new THREE.Vector3(0, COUNTER_H + 0.03, -0.06),
        update: (s, _t, dt) => {
          const p = s.item?.progress ?? 0;
          if (p !== last) {
            pin.position.z = 0.1 + Math.sin(p * 2.2) * 0.18;
            pin.rotation.x += 0.8;
            last = p;
          } else pin.position.z += (0.28 - pin.position.z) * Math.min(1, dt * 4);
        },
      };
    }
    case 'turntable': {
      const g = counterBase(0x8a5fb0);
      const spin = group(at(cyl(0.06, 0.12, 0.12, PAL.metal, 12), 0, 0.06, 0), at(cyl(0.34, 0.34, 0.04, 0xffffff, 24), 0, 0.14, 0), at(torus(0.3, 0.012, 0xff8fab), 0, 0.165, 0).rotateX(Math.PI / 2));
      spin.position.y = COUNTER_H;
      g.add(spin);
      return {
        group: g,
        itemAnchor: new THREE.Vector3(0, COUNTER_H + 0.16, 0),
        update: (s, _t, dt) => {
          if ((s.item?.progress ?? 0) > 0) spin.rotation.y += dt * 6;
        },
      };
    }
    case 'pizzaOven': {
      const g = new THREE.Group();
      g.add(at(rbox(0.98, 0.5, 0.98, 0.06, 0x9d4edd), 0, 0.25, 0));
      g.add(at(sph(0.48, 0xc1440e, 16), 0, 0.5, -0.05, [1, 0.9, 1]));
      for (let i = 0; i < 6; i++) g.add(at(box(0.18, 0.08, 0.04, 0x9c2c0c), Math.cos(i) * 0.3, 0.6 + (i % 3) * 0.12, Math.sin(i) * 0.3 - 0.1));
      g.add(at(cyl(0.08, 0.1, 0.3, 0x6c757d, 10), 0.2, 1.0, -0.25));
      const mouthMat = uniqueMat(0x2b1d1a, 0x000000);
      g.add(at(sph(0.22, 0, 12, mouthMat), 0, 0.55, 0.36, [1.2, 0.8, 0.4]));
      return {
        group: g,
        itemAnchor: new THREE.Vector3(0, 0.52, 0.18),
        update: (s, t) => {
          const on = !!s.item && s.item.contents.length > 0;
          mouthMat.emissive.setHex(on ? 0xff6d00 : 0x331100);
          mouthMat.emissiveIntensity = on ? 0.7 + Math.sin(t * 9) * 0.2 : 0.4;
        },
      };
    }
    case 'stove': {
      const g = new THREE.Group();
      g.add(at(rbox(0.98, COUNTER_H - 0.02, 0.98, 0.06, 0x495057), 0, (COUNTER_H - 0.02) / 2, 0));
      g.add(at(rbox(1.0, 0.06, 1.0, 0.03, 0x343a40), 0, COUNTER_H - 0.03, 0));
      const ringMat = uniqueMat(0x222222, 0x000000);
      g.add(at(torus(0.2, 0.03, 0, Math.PI * 2, ringMat), 0, COUNTER_H + 0.01, 0).rotateX(Math.PI / 2));
      g.add(at(cyl(0.11, 0.11, 0.015, 0x22262b, 16, ringMat), 0, COUNTER_H + 0.005, 0));
      // cast-iron pan support: ring + 4 prongs
      g.add(at(torus(0.3, 0.018, 0x1b1e22), 0, COUNTER_H + 0.04, 0).rotateX(Math.PI / 2));
      for (let i = 0; i < 4; i++) {
        const prong = at(box(0.16, 0.025, 0.03, 0x1b1e22), Math.cos((i * Math.PI) / 2) * 0.24, COUNTER_H + 0.05, Math.sin((i * Math.PI) / 2) * 0.24);
        prong.rotation.y = -(i * Math.PI) / 2;
        g.add(prong);
      }
      // small rear burners + steel front strip with pointer knobs
      for (const x of [-0.36, 0.36]) g.add(at(torus(0.07, 0.015, 0x1b1e22), x, COUNTER_H + 0.01, -0.36).rotateX(Math.PI / 2));
      g.add(at(rbox(0.94, 0.14, 0.03, 0.02, PAL.metal), 0, 0.68, 0.49));
      for (const x of [-0.33, -0.11, 0.11, 0.33]) {
        g.add(at(cyl(0.045, 0.05, 0.05, 0xf8f9fa, 14), x, 0.68, 0.52).rotateX(Math.PI / 2));
        g.add(at(box(0.01, 0.04, 0.01, 0x343a40), x, 0.695, 0.55));
      }
      g.add(at(rbox(0.7, 0.36, 0.02, 0.02, 0x3a3f45), 0, 0.3, 0.49));
      g.add(at(cyl(0.02, 0.02, 0.5, PAL.metal, 8), 0, 0.46, 0.52).rotateZ(Math.PI / 2));
      return {
        group: g,
        itemAnchor: new THREE.Vector3(0, COUNTER_H, 0),
        update: (s, t) => {
          const on = !!s.item && s.item.contents.length > 0;
          ringMat.emissive.setHex(on ? 0x3a86ff : 0x000000);
          ringMat.emissiveIntensity = on ? 0.8 + Math.sin(t * 12) * 0.2 : 0;
        },
      };
    }
    case 'fryer': {
      const g = counterBase(0xe08a00);
      g.add(at(rbox(0.8, 0.1, 0.7, 0.04, 0x6c757d), 0, COUNTER_H + 0.03, 0));
      const oil = at(box(0.7, 0.02, 0.6, 0, uniqueMat(0xffd166, 0x553300)), 0, COUNTER_H + 0.08, 0);
      g.add(oil);
      const bubbles = new THREE.Group();
      for (let i = 0; i < 6; i++) bubbles.add(at(sph(0.03, 0xfff3b0, 6), Math.cos(i * 2.1) * 0.25, COUNTER_H + 0.09, Math.sin(i * 2.1) * 0.2));
      g.add(bubbles);
      return {
        group: g,
        itemAnchor: new THREE.Vector3(0, COUNTER_H + 0.06, 0),
        update: (s, t) => {
          const on = !!s.item;
          bubbles.visible = on;
          bubbles.children.forEach((b, i) => (b.position.y = COUNTER_H + 0.09 + Math.abs(Math.sin(t * 8 + i)) * 0.05));
          if (s.item && s.item.flip === 1) bubbles.rotation.y = t * 3;
        },
      };
    }
    case 'fridge':
    case 'freezer': {
      const cold = st.type === 'freezer';
      const g = new THREE.Group();
      g.add(at(rbox(0.98, COUNTER_H - 0.02, 0.98, 0.08, cold ? 0xa2d2ff : 0xf8f9fa), 0, (COUNTER_H - 0.02) / 2, 0));
      g.add(at(rbox(0.9, 0.05, 0.9, 0.03, cold ? 0xcdeffd : 0xe9ecef), 0, COUNTER_H - 0.02, 0));
      g.add(at(rbox(0.06, 0.4, 0.05, 0.02, PAL.metalDark), 0.36, 0.5, 0.5));
      g.add(at(rbox(0.7, 0.02, 0.02, 0.01, cold ? 0x4cc9f0 : 0xadb5bd), 0, 0.2, 0.5));
      if (cold) for (let i = 0; i < 5; i++) g.add(at(cone(0.03, 0.08, 0xffffff, 5), -0.35 + i * 0.17, COUNTER_H - 0.05, 0.47).rotateX(Math.PI));
      const snow = at(new THREE.Mesh(new THREE.OctahedronGeometry(0.07), mat(0x4cc9f0)), 0, 0.62, 0.52);
      g.add(snow);
      return {
        group: g,
        itemAnchor: new THREE.Vector3(0, COUNTER_H, 0),
        update: (_s, t) => {
          snow.rotation.y = t * 1.5;
        },
      };
    }
    case 'coffee': {
      const g = counterBase(0x7a4a2e);
      const body = group(
        at(rbox(0.6, 0.5, 0.35, 0.06, 0xd62828), 0, 0.25, -0.22),
        at(rbox(0.5, 0.08, 0.3, 0.03, 0x343a40), 0, 0.5, -0.05),
        at(cyl(0.04, 0.03, 0.1, PAL.metalDark, 8), 0, 0.42, 0.06),
        at(sph(0.05, 0xffd166, 8), 0.2, 0.35, -0.04),
      );
      body.position.y = COUNTER_H;
      g.add(body);
      const drip = at(cyl(0.01, 0.01, 0.15, 0x3b2416, 6), 0, COUNTER_H + 0.3, 0.06);
      g.add(drip);
      return {
        group: g,
        itemAnchor: new THREE.Vector3(0, COUNTER_H, 0.08),
        update: (s, t) => {
          drip.visible = !!s.item?.brewing;
          body.position.x = s.item?.brewing ? Math.sin(t * 50) * 0.01 : 0;
        },
      };
    }
    case 'bin': {
      const g = new THREE.Group();
      g.add(at(cyl(0.34, 0.28, 0.75, 0x52b788, 16), 0, 0.375, 0));
      g.add(at(cyl(0.37, 0.37, 0.07, 0x40916c, 16), 0, 0.78, 0));
      g.add(at(rbox(0.2, 0.06, 0.06, 0.02, 0x2d6a4f), 0, 0.84, 0));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        g.add(at(box(0.04, 0.6, 0.02, 0x40916c), Math.cos(a) * 0.32, 0.38, Math.sin(a) * 0.32).rotateY(-a));
      }
      return { group: g, itemAnchor: new THREE.Vector3(0, 0.82, 0) };
    }
  }
  return { group: counterBase(), itemAnchor: anchor };
}

// ------------------------------------------------------------------ chefs
export interface ChefView {
  group: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  handL: THREE.Object3D;
  handR: THREE.Object3D;
  footL: THREE.Object3D;
  footR: THREE.Object3D;
  eyes: THREE.Object3D[];
  ring: THREE.Mesh;
  holdAnchor: THREE.Group;
}

interface Look {
  shirt: number;
  apron: number;
  skin: number;
  hair: number;
  accent: number;
}

const LOOKS: Record<string, Look> = {
  may: { shirt: 0xff7a6b, apron: 0xfffaf0, skin: PAL.skin, hair: 0x3b2626, accent: 0xff4f6d },
  khoi: { shirt: 0xffd166, apron: 0x2ec4b6, skin: PAL.skin2, hair: 0x1f1b24, accent: 0x118ab2 },
  vy: { shirt: 0xf4a3b8, apron: 0xffffff, skin: PAL.skin, hair: 0x7b2d26, accent: 0xd4af37 },
  teo: { shirt: 0x8ac926, apron: 0x5b84c4, skin: PAL.skin, hair: 0x7a4a2a, accent: 0xff9f1c },
};

const jacketedCuff = (c: string, L: Look) => (c === 'khoi' ? L.apron : L.shirt);
const IRIS: Record<string, number> = { may: 0x6b3e26, khoi: 0x4a3424, vy: 0x5c8a3a, teo: 0x8a5a2b };
const SHOE: Record<string, number> = { may: 0x7a4a3a, khoi: 0x2ec4b6, vy: 0xe07a96, teo: 0x3a86ff };

export interface ChefSkin {
  look: { shirt?: string; apron?: string; accent?: string; hair?: string };
  hat?: string;
}

const hex = (c: string | undefined, d: number) => (c ? parseInt(c.replace('#', ''), 16) : d);

export function chefView(character: string, playerColor: number, skin?: ChefSkin): ChefView {
  const base = LOOKS[character] ?? LOOKS.may;
  const L: Look = {
    ...base,
    shirt: hex(skin?.look.shirt, base.shirt),
    apron: hex(skin?.look.apron, base.apron),
    accent: hex(skin?.look.accent, base.accent),
    hair: hex(skin?.look.hair, base.hair),
  };
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  // torso: rounded bean
  const shirtM = mat(L.shirt, { detail: 'fabric', repeat: 2 });
  const apronM = mat(L.apron, { detail: 'fabric', repeat: 1 });
  body.add(at(sph(0.3, L.shirt, 16, shirtM), 0, 0.42, 0, [1, 1.05, 0.9]));
  const jacketed = character === 'khoi';
  if (!jacketed) {
    body.add(at(cyl(0.29, 0.31, 0.12, L.apron, 16, apronM), 0, 0.3, 0.02, [1, 1, 0.92]));
    body.add(at(rbox(0.32, 0.3, 0.06, 0.03, L.apron, apronM), 0, 0.42, 0.25));
  }
  // apron details: front pocket with a stitched edge, neck strap, two buttons on the shirt
  if (!jacketed) body.add(at(rbox(0.16, 0.08, 0.02, 0.01, L.apron, mat(L.apron, { detail: 'fabric', repeat: 3 })), 0, 0.36, 0.285));
  if (!jacketed) body.add(at(box(0.15, 0.008, 0.005, 0xffffff), 0, 0.395, 0.297));
  for (const x of jacketed ? [] : [-0.12, 0.12]) {
    const strap = at(cyl(0.015, 0.015, 0.24, L.apron, 6, apronM), x, 0.62, 0.2);
    strap.rotation.z = x > 0 ? -0.5 : 0.5;
    body.add(strap);
  }
  if (!jacketed) body.add(at(sph(0.035, L.accent, 8), 0, 0.46, 0.29));
  for (const y of [0.66, 0.6]) body.add(at(sph(0.016, 0xffffff, 6), 0.0, y, 0.27));

  const head = new THREE.Group();
  head.position.set(0, 0.98, 0);
  body.add(head);
  head.add(at(sph(0.36, L.skin, 20), 0, 0, 0, [1, 0.95, 0.95]));
  // ---- face: layered anime eyes (white, coloured iris, pupil, two highlights, lash line), brows, nose, ears
  const iris = IRIS[character] ?? IRIS.may;
  const mkEye = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.03, 0.302);
    g.add(at(sph(0.058, 0xffffff, 12), 0, 0, 0, [0.85, 1.1, 0.45]));
    g.add(at(sph(0.046, iris, 12), 0, -0.006, 0.017, [0.8, 1.05, 0.42]));
    g.add(at(sph(0.026, PAL.ink, 10), 0, -0.006, 0.03, [0.8, 1, 0.4]));
    g.add(at(sph(0.015, 0xffffff, 6), x > 0 ? 0.014 : -0.014, 0.022, 0.041));
    g.add(at(sph(0.007, 0xffffff, 5), x > 0 ? -0.013 : 0.013, -0.024, 0.04));
    const lash = at(torus(0.052, 0.012, PAL.ink, Math.PI), 0, 0.004, 0.012, [0.95, 1.12, 0.5]);
    g.add(lash);
    // little outer flick
    g.add(at(box(0.03, 0.012, 0.01, PAL.ink), x > 0 ? 0.052 : -0.052, 0.035, 0.01).rotateZ(x > 0 ? 0.6 : -0.6));
    return g;
  };
  const eyeL = mkEye(-0.12);
  const eyeR = mkEye(0.12);
  head.add(eyeL, eyeR);
  const browC = new THREE.Color(L.hair).multiplyScalar(0.85).getHex();
  for (const x of [-0.12, 0.12]) head.add(at(rbox(0.09, 0.018, 0.015, 0.008, browC), x, 0.135, 0.3).rotateZ(x > 0 ? -0.12 : 0.12));
  head.add(at(sph(0.016, new THREE.Color(L.skin).multiplyScalar(0.85).getHex(), 6), 0, -0.04, 0.336));
  for (const x of [-0.34, 0.34]) head.add(at(sph(0.07, L.skin, 10), x, -0.01, 0, [0.45, 1, 0.75]));
  head.add(at(sph(0.05, 0xff9aa2, 8), -0.21, -0.07, 0.27, [1, 0.6, 0.4]));
  head.add(at(sph(0.05, 0xff9aa2, 8), 0.21, -0.07, 0.27, [1, 0.6, 0.4]));
  const mouth = at(torus(0.05, 0.012, 0x7a2e3b, Math.PI), 0, -0.1, 0.32);
  mouth.rotation.z = Math.PI;
  head.add(mouth);
  head.add(at(sph(0.028, 0xff6f86, 8), 0, -0.13, 0.31, [1, 0.5, 0.4]));
  // hair gloss: a lighter arc across the crown
  const gloss = at(torus(0.3, 0.018, new THREE.Color(L.hair).lerp(new THREE.Color(0xffffff), 0.35).getHex(), Math.PI * 0.55), 0, 0.12, 0.05);
  gloss.rotation.set(-0.6, 0, Math.PI * 0.22);

  // ---- clothes: sleeve caps, collar, apron bow at the back
  for (const x of [-0.27, 0.27]) body.add(at(sph(0.115, L.shirt, 10, shirtM), x, 0.58, 0, [1, 0.85, 1]));
  if (character !== 'khoi') {
    for (const x of [-0.06, 0.06]) body.add(at(sph(0.07, L.apron, 8, apronM), x, 0.33, -0.29, [1.2, 0.7, 0.5]).rotateZ(x > 0 ? -0.5 : 0.5));
    body.add(at(sph(0.03, L.apron, 6, apronM), 0, 0.33, -0.29));
  }

  if (character === 'khoi') {
    // messy spiky hair + backwards cap with its strap on the forehead
    head.add(at(sph(0.37, L.hair, 16), 0, 0.08, -0.04, [1, 0.8, 1]));
    for (let i = 0; i < 6; i++) {
      const a = -0.9 + i * 0.36;
      const s = at(cone(0.07, 0.18, L.hair, 6), Math.sin(a) * 0.3, 0.14, Math.cos(a) * 0.3 * 0.9);
      s.rotation.set(0.9, 0, -Math.sin(a) * 0.9);
      head.add(s);
    }
    head.add(at(sph(0.36, L.accent, 16), 0, 0.16, -0.03, [1.06, 0.64, 1.06]));
    const bill = at(rbox(0.36, 0.04, 0.24, 0.02, L.accent), 0, 0.17, -0.36);
    bill.rotation.x = -0.2;
    head.add(bill);
    head.add(at(sph(0.04, 0xffffff, 8), 0, 0.37, -0.02));
    head.add(at(rbox(0.12, 0.05, 0.03, 0.01, new THREE.Color(L.accent).multiplyScalar(0.7).getHex()), 0, 0.2, 0.3).rotateX(-0.4));
    head.add(at(sph(0.03, 0x5a4a50, 6), 0.2, -0.12, 0.27, [1.4, 0.6, 0.3]));
    // open jacket (the "apron" colour) over the tee, with a collar and a gear print on the tee
    const jacket = new THREE.Mesh(new THREE.SphereGeometry(0.315, 18, 12, Math.PI / 2 + 0.42, Math.PI * 2 - 0.84), apronM.clone());
    (jacket.material as THREE.Material).side = THREE.DoubleSide;
    body.add(at(jacket, 0, 0.42, 0, [1, 1.05, 0.92]));
    for (const x of [-0.1, 0.1]) body.add(at(rbox(0.1, 0.06, 0.03, 0.015, L.apron, apronM), x, 0.7, 0.18).rotateZ(x > 0 ? 0.5 : -0.5));
    body.add(at(torus(0.045, 0.014, 0x3a2b3f), 0, 0.5, 0.275));
    body.add(at(sph(0.016, 0x3a2b3f, 6), 0, 0.5, 0.28));
    for (const x of [-0.27, 0.27]) body.add(at(sph(0.12, L.apron, 10, apronM), x, 0.58, 0, [1, 0.85, 1]));
  } else if (character === 'vy') {
    // Vy: auburn hair in a long side ponytail with a curl, two gold clips, side-parted bangs
    head.add(at(sph(0.37, L.hair, 16), 0, 0.08, -0.05, [1.02, 0.88, 1.02]));
    head.add(at(sph(0.14, L.hair, 12), 0.3, -0.12, -0.12, [0.8, 1.2, 0.8]));
    head.add(at(cyl(0.09, 0.05, 0.34, L.hair, 10), 0.34, -0.36, -0.1));
    head.add(at(sph(0.06, L.hair, 10), 0.32, -0.55, -0.06));
    head.add(at(torus(0.07, 0.025, L.accent), 0.32, -0.2, -0.11).rotateX(Math.PI / 2));
    head.add(at(rbox(0.1, 0.03, 0.03, 0.01, L.accent), -0.22, 0.22, 0.22).rotateZ(0.5));
    head.add(at(rbox(0.1, 0.03, 0.03, 0.01, L.accent), -0.26, 0.15, 0.2).rotateZ(0.5));
    const fringe = at(sph(0.2, L.hair, 12), -0.1, 0.22, 0.2, [1.2, 0.55, 0.6]);
    fringe.rotation.z = 0.35;
    head.add(fringe);
    head.add(at(sph(0.11, L.hair, 10), 0.14, 0.2, 0.22, [1, 0.55, 0.55]));
    head.add(gloss);
    // ruffled apron hem, heart pocket, gold necklace
    for (let i = 0; i < 9; i++) {
      const a = -1.2 + i * 0.3;
      body.add(at(sph(0.045, L.apron, 6, apronM), Math.sin(a) * 0.3, 0.24, Math.cos(a) * 0.28, [1, 0.6, 0.6]));
    }
    for (const x of [-0.022, 0.022]) body.add(at(sph(0.03, 0xff6f91, 8), x, 0.375, 0.3, [1, 1, 0.4]));
    body.add(at(cone(0.042, 0.05, 0xff6f91, 8), 0, 0.345, 0.3).rotateZ(Math.PI));
    body.add(at(torus(0.12, 0.008, L.accent), 0, 0.7, 0.11).rotateX(Math.PI / 2 - 0.5));
    body.add(at(sph(0.022, L.accent, 6), 0, 0.66, 0.235));
  } else if (character === 'teo') {
    // Tèo: the kid helper — bowl cut, orange sweatband, freckles, a cowlick and a band-aid
    head.add(at(sph(0.38, L.hair, 16), 0, 0.1, -0.02, [1.02, 0.82, 1.02]));
    head.add(at(cyl(0.37, 0.39, 0.06, L.accent, 18), 0, 0.12, 0.0));
    const lick = at(cone(0.05, 0.2, L.hair, 6), 0.05, 0.44, -0.05);
    lick.rotation.z = -0.5;
    head.add(lick);
    for (const fx of [-0.17, -0.13, 0.13, 0.17]) head.add(at(sph(0.012, 0xc47a4a, 5), fx, -0.02 + Math.abs(fx) * 0.1, 0.31));
    head.add(at(rbox(0.09, 0.035, 0.02, 0.012, 0xf6d7b0), -0.2, -0.02, 0.27).rotateZ(0.4).rotateY(-0.5));
    // overall buttons + leaf print on the tee
    for (const x of [-0.12, 0.12]) body.add(at(sph(0.025, 0xffd166, 8), x, 0.55, 0.27));
    for (const [x, y, z] of [[-0.2, 0.5, 0.17], [0.22, 0.45, 0.16], [0.0, 0.6, -0.26], [-0.15, 0.4, -0.22]])
      body.add(at(sph(0.035, 0x2d6a4f, 6), x, y, z, [1.4, 0.6, 0.5]).rotateZ(0.6));
  } else {
    // Mây: dark hair with a high bun (scrunchie), coral headband with a bow, earrings, striped tee, cloud pocket
    head.add(at(sph(0.37, L.hair, 16), 0, 0.1, -0.05, [1, 0.85, 1]));
    head.add(at(sph(0.17, L.hair, 12), 0, 0.42, -0.15));
    head.add(at(torus(0.12, 0.035, L.accent), 0, 0.32, -0.12).rotateX(Math.PI / 2 - 0.3));
    head.add(at(torus(0.1, 0.012, new THREE.Color(L.hair).multiplyScalar(1.6).getHex(), Math.PI), 0, 0.46, -0.06).rotateY(Math.PI / 2));
    const band = at(torus(0.335, 0.04, L.accent), 0, 0.16, -0.02);
    band.rotation.x = Math.PI / 2 - 0.25;
    head.add(band);
    head.add(at(sph(0.07, L.accent, 8), 0.26, 0.3, -0.1, [1.3, 0.8, 0.6]));
    head.add(at(sph(0.07, L.accent, 8), 0.36, 0.26, -0.12, [1.3, 0.8, 0.6]));
    for (let i = 0; i < 3; i++) head.add(at(sph(0.1, L.hair, 10), -0.14 + i * 0.14, 0.2, 0.25, [1, 0.6, 0.6]));
    for (const x of [-0.33, 0.33]) head.add(at(cyl(0.04, 0.022, 0.24, L.hair, 8), x, -0.02, 0.1).rotateZ(x > 0 ? 0.12 : -0.12));
    for (const x of [-0.345, 0.345]) head.add(at(sph(0.022, 0xffffff, 6), x, -0.1, 0.03));
    head.add(gloss);
    for (const y of [0.5, 0.58, 0.66]) {
      const dy = (y - 0.42) / 0.315;
      body.add(at(torus(0.3 * Math.sqrt(1 - dy * dy) + 0.004, 0.012, 0xffffff), 0, y, 0, [1, 1, 0.9]).rotateX(Math.PI / 2));
    }
    for (const [x, y] of [[-0.035, 0.365], [0, 0.375], [0.035, 0.365]]) body.add(at(sph(0.028, L.accent, 8), x, y, 0.3, [1, 0.8, 0.4]));
    for (const x of [-0.07, 0.07]) body.add(at(sph(0.06, 0xffffff, 8), x, 0.71, 0.17, [1, 0.45, 0.8]).rotateZ(x > 0 ? -0.3 : 0.3));
  }

  if (skin?.hat) head.add(hatModel(skin.hat, L));

  const handL = at(sph(0.1, L.skin, 10), -0.36, 0.45, 0.08);
  const handR = at(sph(0.1, L.skin, 10), 0.36, 0.45, 0.08);
  const footL = at(sph(0.11, SHOE[character] ?? 0x4a3b47, 10), -0.13, 0.06, 0.03, [1, 0.6, 1.3]);
  const footR = at(sph(0.11, SHOE[character] ?? 0x4a3b47, 10), 0.13, 0.06, 0.03, [1, 0.6, 1.3]);
  // cuffs on the floating hands, soles + toe caps on the shoes
  for (const h of [handL, handR]) h.add(at(cyl(0.085, 0.095, 0.06, jacketedCuff(character, L), 10), 0, 0.085, 0));
  for (const f of [footL, footR]) {
    f.add(at(cyl(0.105, 0.105, 0.05, 0xf5efe6, 12), 0, -0.07, 0));
    f.add(at(sph(0.06, SHOE[character] ?? 0x4a3b47, 8), 0, 0.02, 0.06, [1, 0.6, 0.7]));
  }
  root.add(handL, handR, footL, footR);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.38, 0.46, 28),
    new THREE.MeshBasicMaterial({ color: playerColor, transparent: true, opacity: 0.85, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  root.add(ring);

  const holdAnchor = new THREE.Group();
  holdAnchor.position.set(0, 0.5, 0.42);
  root.add(holdAnchor);
  return { group: root, body, head, handL, handR, footL, footR, eyes: [eyeL, eyeR], ring, holdAnchor };
}

/** Skin accessories sitting on the head group (head radius ~0.36). */
function hatModel(kind: string, L: Look): THREE.Object3D {
  switch (kind) {
    case 'chefhat':
      return group(at(cyl(0.22, 0.2, 0.22, 0xffffff, 16), 0, 0.42, -0.02), at(sph(0.26, 0xffffff, 14), 0, 0.6, -0.02, [1, 0.7, 1]));
    case 'beanie':
      return group(at(sph(0.38, L.accent, 16), 0, 0.14, -0.02, [1.02, 0.75, 1.02]), at(torus(0.34, 0.05, 0xffffff), 0, 0.12, -0.02).rotateX(Math.PI / 2), at(sph(0.08, 0xffffff, 8), 0, 0.44, -0.02));
    case 'leaf': {
      const leaf = at(sph(0.1, 0x4caf50, 8), 0.05, 0.42, 0, [1.6, 0.4, 0.8]);
      leaf.rotation.z = 0.5;
      return group(leaf, at(cyl(0.015, 0.015, 0.12, 0x2d6a4f, 6), -0.06, 0.4, 0));
    }
    case 'star': {
      const st = at(cone(0.09, 0.05, 0xffd166, 5), 0.24, 0.3, 0.12);
      st.rotation.x = Math.PI / 2;
      return group(st, at(sph(0.04, 0xffd166, 8), 0.24, 0.3, 0.14));
    }
    case 'glasses':
      return group(
        at(torus(0.075, 0.018, 0x2b2234), -0.12, 0.03, 0.33),
        at(torus(0.075, 0.018, 0x2b2234), 0.12, 0.03, 0.33),
        at(box(0.08, 0.02, 0.02, 0x2b2234), 0, 0.04, 0.34),
      );
    default:
      return new THREE.Group();
  }
}

/** Flickering flame cluster used for fires. */
export function flameView(): THREE.Group {
  const g = new THREE.Group();
  const cols = [0xff4d00, 0xff9500, 0xffd000];
  for (let i = 0; i < 5; i++) {
    const c = cone(0.16 - (i % 3) * 0.03, 0.5 - (i % 3) * 0.1, cols[i % 3], 7, mat(cols[i % 3], { emissive: cols[i % 3] }));
    c.castShadow = false;
    const a = (i / 5) * Math.PI * 2;
    c.position.set(Math.cos(a) * 0.18, 0.25, Math.sin(a) * 0.18);
    g.add(c);
  }
  return g;
}
