// Item models (ingredients, containers, plated cakes). All built from primitives.
import * as THREE from 'three';
import type { Item } from '../game/types';
import { PAL, at, box, cone, cyl, mat, rbox, sph, torus } from './kit';
import { FOOD_LOOK, type Look } from './foodLook';

export function itemKey(it: Item): string {
  return `${it.type}|${it.food ?? ''}|${it.contents.join(',')}|${it.type === 'dirty' || it.type === 'piping' ? Math.min(it.count, 6) : ''}`;
}

export function foodModel(food: string): THREE.Group {
  const look = FOOD_LOOK[food] ?? { shape: 'balls', c1: 0xff00ff, n: 1 };
  return shapeModel(look);
}

function shapeModel(l: Look): THREE.Group {
  const g = new THREE.Group();
  const c2 = l.c2 ?? l.c1;
  switch (l.shape) {
    case 'sack': {
      const burlap = mat(l.c1, { detail: 'fabric', repeat: 2 });
      g.add(at(rbox(0.34, 0.36, 0.24, 0.1, l.c1, burlap), 0, 0.18, 0));
      g.add(at(box(0.35, 0.07, 0.25, c2), 0, 0.16, 0));
      g.add(at(cone(0.12, 0.12, l.c1, 8, burlap), 0, 0.4, 0));
      g.add(at(torus(0.07, 0.015, 0x8d5a34), 0, 0.36, 0).rotateX(Math.PI / 2));
      g.add(at(cyl(0.06, 0.06, 0.01, 0xffffff, 14), 0, 0.26, 0.122).rotateX(Math.PI / 2));
      g.add(at(cyl(0.035, 0.035, 0.012, c2, 10), 0, 0.26, 0.126).rotateX(Math.PI / 2));
      break;
    }
    case 'carton': {
      g.add(at(rbox(0.22, 0.32, 0.22, 0.04, l.c1), 0, 0.16, 0));
      const roof = at(cone(0.17, 0.1, c2, 4), 0, 0.37, 0);
      roof.rotation.y = Math.PI / 4;
      g.add(roof, at(box(0.23, 0.08, 0.23, c2), 0, 0.15, 0));
      g.add(at(cyl(0.035, 0.035, 0.04, c2, 10), 0.05, 0.4, 0.04));
      g.add(at(box(0.12, 0.02, 0.005, 0xffffff), 0, 0.22, 0.113), at(box(0.08, 0.02, 0.005, 0xffffff), 0, 0.25, 0.113));
      break;
    }
    case 'block':
      g.add(at(rbox(0.34, 0.16, 0.24, 0.04, l.c1), 0, 0.08, 0));
      g.add(at(box(0.3, 0.02, 0.2, c2), 0, 0.165, 0));
      g.add(at(box(0.35, 0.16, 0.012, c2), 0, 0.08, 0.002));
      if (l.c1 === 0xffd166) for (const [x, y] of [[-0.08, 0.09], [0.06, 0.05], [0.1, 0.11]]) g.add(at(sph(0.025, 0xe9b949, 6), x, y, 0.12, [1, 1, 0.3]));
      break;
    case 'balls': {
      const n = l.n ?? 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const r = n === 1 ? 0 : n <= 3 ? 0.08 : 0.1;
        const big = n === 1 ? 0.16 : n <= 3 ? 0.1 : 0.06;
        const col = i % 2 ? c2 : l.c1;
        const egg = l.c1 === 0xfff6e6;
        g.add(at(sph(big, col, 12, egg ? mat(col, { detail: 'speckle' }) : undefined), Math.cos(a) * r, big, Math.sin(a) * r, n <= 2 ? [1, 1.2, 1] : 1));
        if (l.c1 === 0xe63946)
          for (let k = 0; k < 5; k++) {
            const leaf = at(cone(0.025, 0.07, 0x4caf50, 4), Math.cos(a) * r + Math.cos(k * 1.26) * 0.03, big * 2.15, Math.sin(a) * r + Math.sin(k * 1.26) * 0.03);
            leaf.rotation.set(Math.sin(k * 1.26) * 1.3, 0, -Math.cos(k * 1.26) * 1.3);
            g.add(leaf);
          }
        if (l.c1 === 0xffb627) g.add(at(sph(0.05, 0x4caf50, 6, mat(0x4caf50, { detail: 'leaf' })), 0.05, 0.33, 0, [1.6, 0.3, 0.8]));
      }
      if (n === 1) g.add(at(cyl(0.03, 0.03, 0.06, 0x4caf50, 6), 0, 0.33, 0));
      break;
    }
    case 'berry':
      for (const [x, z] of [
        [-0.08, 0],
        [0.08, 0.03],
        [0, -0.08],
      ]) {
        const b = at(cone(0.09, 0.17, l.c1, 10), x, 0.1, z);
        b.rotation.x = Math.PI;
        g.add(b, at(cyl(0.07, 0.07, 0.03, c2, 6), x, 0.19, z));
        for (let k = 0; k < 5; k++) {
          const sep = at(cone(0.022, 0.08, c2, 4), x + Math.cos(k * 1.26) * 0.05, 0.195, z + Math.sin(k * 1.26) * 0.05);
          sep.rotation.set(Math.sin(k * 1.26) * 1.4, 0, -Math.cos(k * 1.26) * 1.4);
          g.add(sep);
        }
        g.add(at(cyl(0.01, 0.01, 0.05, 0x2d6a4f, 4), x, 0.23, z));
      }
      break;
    case 'pile': {
      g.add(at(cyl(0.2, 0.17, 0.05, 0xd9e8f5, 16), 0, 0.03, 0));
      g.add(at(cone(0.17, 0.16, l.c1, 14), 0, 0.13, 0));
      if (l.c3) for (let i = 0; i < 6; i++) g.add(at(sph(0.025, i % 2 ? c2 : l.c3, 5), Math.cos(i) * 0.08, 0.12 + (i % 3) * 0.02, Math.sin(i) * 0.08));
      else if (l.c2) g.add(at(cone(0.08, 0.08, c2, 10), 0.06, 0.1, 0.05));
      break;
    }
    case 'bowl':
      g.add(at(cyl(0.2, 0.13, 0.16, c2 === l.c1 ? 0xc9d3dc : c2, 16), 0, 0.08, 0));
      g.add(at(cyl(0.18, 0.18, 0.02, l.c1, 16), 0, 0.15, 0));
      break;
    case 'swirl':
      g.add(at(cyl(0.16, 0.18, 0.08, l.c1, 14), 0, 0.04, 0));
      g.add(at(cyl(0.11, 0.15, 0.08, l.c1, 14), 0, 0.11, 0));
      g.add(at(cone(0.1, 0.14, l.c1, 14), 0, 0.21, 0));
      break;
    case 'cake': {
      const frosted = l.c3 !== undefined;
      g.add(at(cyl(0.24, 0.24, 0.18, frosted ? c2 : l.c1, 20), 0, 0.09, 0));
      g.add(at(cyl(0.245, 0.245, 0.03, frosted ? l.c1 : c2, 20, frosted ? undefined : mat(c2, { detail: 'crust' })), 0, 0.17, 0));
      if (frosted) {
        g.add(at(cyl(0.255, 0.255, 0.1, l.c1, 20, mat(l.c1, { detail: 'cream' })), 0, 0.14, 0));
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          g.add(at(sph(0.03, l.c1, 6), Math.cos(a) * 0.25, 0.02, Math.sin(a) * 0.25));
          if (i % 3 === 0) g.add(at(sph(0.022, l.c1, 6), Math.cos(a) * 0.256, 0.11, Math.sin(a) * 0.256, [1, 1.8, 1]));
        }
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          g.add(at(cone(0.045, 0.08, l.c3!, 8), Math.cos(a) * 0.19, 0.22, Math.sin(a) * 0.19));
        }
      }
      break;
    }
    case 'cupcake':
      for (const [x, z] of [
        [-0.1, 0],
        [0.1, 0.04],
      ]) {
        g.add(at(cyl(0.1, 0.07, 0.12, c2, 10, mat(c2, { detail: 'plank', repeat: 2 })), x, 0.06, z));
        g.add(at(sph(0.11, l.c1, 10, mat(l.c1, { detail: 'sponge' })), x, 0.13, z, [1, 0.7, 1]));
        g.add(at(sph(0.025, 0xe63946, 8), x, 0.215, z));
      }
      break;
    case 'donut':
      g.add(at(torus(0.13, 0.07, l.c1), 0, 0.07, 0).rotateX(Math.PI / 2));
      g.add(at(torus(0.13, 0.05, c2), 0, 0.1, 0).rotateX(Math.PI / 2));
      for (let i = 0; i < 10; i++) {
        const sp = at(box(0.03, 0.008, 0.008, [0xff70a6, 0x70d6ff, 0xffd670][i % 3]), Math.cos(i * 0.63) * 0.13, 0.15, Math.sin(i * 0.63) * 0.13);
        sp.rotation.y = i;
        g.add(sp);
      }
      break;
    case 'croissant':
      for (let i = -2; i <= 2; i++) {
        const seg = at(sph(0.08 - Math.abs(i) * 0.012, l.c1, 10), i * 0.08, 0.08, Math.abs(i) * 0.04, [1.1, 0.9, 1]);
        g.add(seg);
      }
      break;
    case 'puff':
      for (const [x, z] of [
        [-0.09, 0],
        [0.09, 0.03],
        [0, -0.09],
      ]) g.add(at(sph(0.1, l.c1, 10), x, 0.09, z, [1, 0.8, 1]));
      break;
    case 'macaron':
      for (const [x, z] of [
        [-0.1, 0],
        [0.1, 0.03],
      ]) {
        g.add(at(cyl(0.09, 0.09, 0.05, l.c1, 14), x, 0.03, z));
        g.add(at(cyl(0.08, 0.08, 0.03, c2, 14), x, 0.07, z));
        g.add(at(cyl(0.09, 0.09, 0.05, l.c1, 14), x, 0.11, z));
      }
      break;
    case 'pizza':
      g.add(at(cyl(0.28, 0.28, 0.04, l.c1, 18), 0, 0.02, 0));
      g.add(at(cyl(0.24, 0.24, 0.02, c2, 18), 0, 0.045, 0));
      for (let i = 0; i < 6; i++) g.add(at(cyl(0.04, 0.04, 0.02, l.c3 ?? 0xffd166, 8), Math.cos(i) * 0.14, 0.06, Math.sin(i) * 0.14));
      break;
    case 'blob':
      g.add(at(sph(0.17, l.c1, 12), 0, 0.1, 0, [1.2, 0.7, 1]));
      break;
    case 'sheet':
      g.add(at(rbox(0.42, 0.04, 0.32, 0.02, l.c1), 0, 0.02, 0));
      if (l.c2) g.add(at(rbox(0.4, 0.02, 0.3, 0.01, c2), 0, 0.045, 0));
      break;
    case 'rings':
      for (const [x, z] of [
        [-0.1, 0],
        [0.1, 0.04],
      ]) g.add(at(torus(0.08, 0.035, l.c1), x, 0.04, z).rotateX(Math.PI / 2));
      break;
    case 'slices':
      for (let i = 0; i < 4; i++) {
        const sl = at(cyl(0.07, 0.07, 0.03, l.c1, 10), -0.12 + i * 0.08, 0.04 + i * 0.01, 0);
        sl.rotation.z = Math.PI / 2 - 0.4;
        g.add(sl, at(sph(0.04, c2, 6), -0.108 + i * 0.08, 0.04 + i * 0.01, 0, [0.4, 1, 1]));
      }
      break;
    case 'cubes':
      for (let i = 0; i < 6; i++) g.add(at(rbox(0.07, 0.07, 0.07, 0.015, i % 2 ? c2 : l.c1), Math.cos(i * 1.7) * 0.1, 0.035 + (i > 3 ? 0.06 : 0), Math.sin(i * 1.7) * 0.1));
      break;
    case 'bar':
      g.add(at(rbox(0.32, 0.06, 0.2, 0.02, l.c1), 0, 0.03, 0));
      for (let i = 0; i < 3; i++) g.add(at(rbox(0.09, 0.03, 0.17, 0.01, c2), -0.1 + i * 0.1, 0.07, 0));
      break;
    case 'sticks': {
      const n = l.n ?? 3;
      for (let i = 0; i < n; i++) {
        const st = at(cyl(0.045, 0.045, 0.32, i % 2 ? c2 : l.c1, 8), -0.1 + i * 0.1, 0.05, 0);
        st.rotation.x = Math.PI / 2;
        g.add(st);
      }
      break;
    }
    case 'layers':
      g.add(at(rbox(0.36, 0.08, 0.28, 0.03, c2), 0, 0.04, 0));
      g.add(at(rbox(0.36, 0.07, 0.28, 0.03, l.c3 ?? l.c1), 0, 0.11, 0));
      g.add(at(rbox(0.36, 0.03, 0.28, 0.015, l.c1), 0, 0.16, 0));
      break;
    case 'charred':
      g.add(at(sph(0.16, l.c1, 7), 0, 0.1, 0, [1.2, 0.6, 1]));
      g.add(at(sph(0.09, 0x423a36, 6), 0.1, 0.15, 0.05));
      g.add(at(sph(0.08, 0x1d1a19, 6), -0.08, 0.15, -0.05));
      break;
  }
  return g;
}

const BASE_SHAPES = new Set(['cake', 'cupcake', 'donut', 'croissant', 'puff', 'macaron', 'pizza', 'layers', 'charred']);
const baseHeight: Record<string, number> = { cake: 0.2, cupcake: 0.2, donut: 0.12, croissant: 0.14, puff: 0.16, macaron: 0.14, pizza: 0.06, layers: 0.18, charred: 0.18 };

/** Arrange foods inside a container: a "base" in the middle, creams/toppings on top. */
function arrangeContents(g: THREE.Group, contents: string[], y0: number, spread = 0.12) {
  const looks = contents.map((f) => ({ f, l: FOOD_LOOK[f] }));
  const base = looks.find((x) => x.l && BASE_SHAPES.has(x.l.shape));
  let y = y0;
  if (base) {
    const m = foodModel(base.f);
    m.position.y = y;
    g.add(m);
    y += baseHeight[base.l.shape] ?? 0.15;
  }
  const rest = looks.filter((x) => x !== base);
  rest.forEach((x, i) => {
    const m = foodModel(x.f);
    if (base) {
      m.scale.setScalar(x.l?.shape === 'swirl' ? 0.6 : 0.5);
      const a = (i / Math.max(1, rest.length)) * Math.PI * 2;
      const r = rest.length > 1 ? 0.07 : 0;
      m.position.set(Math.cos(a) * r, y - 0.02 + i * 0.03, Math.sin(a) * r);
    } else {
      const a = (i / Math.max(1, rest.length)) * Math.PI * 2;
      const r = rest.length > 1 ? spread : 0;
      m.position.set(Math.cos(a) * r, y - 0.02, Math.sin(a) * r);
      m.scale.setScalar(rest.length > 1 ? 0.65 : 0.8);
    }
    g.add(m);
  });
}

function tinModel(contents: string[]): THREE.Group {
  const g = new THREE.Group();
  g.add(at(cyl(0.28, 0.27, 0.12, 0xaab4be, 20), 0, 0.06, 0));
  const rim = at(torus(0.28, 0.025, 0xb8c2cc), 0, 0.12, 0);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  if (contents.length) {
    const f = contents[0];
    if (FOOD_LOOK[f]?.shape === 'bowl' || contents.length > 1) {
      contents.forEach((c, i) => g.add(at(cyl(0.25, 0.25, 0.03, FOOD_LOOK[c]?.c1 ?? 0xffffff, 20), 0, 0.1 + i * 0.03, 0)));
    } else arrangeContents(g, contents, 0.04);
  }
  return g;
}

/** The mixer's steel bowl, carried around: mixed product as one smooth fill, loose ingredients as dollops. */
function bowlModel(contents: string[], mixed: boolean): THREE.Group {
  const g = new THREE.Group();
  g.add(at(cyl(0.24, 0.15, 0.24, PAL.metal, 22), 0, 0.12, 0));
  g.add(at(torus(0.24, 0.014, PAL.metal), 0, 0.24, 0).rotateX(Math.PI / 2));
  for (const sx of [-1, 1]) g.add(at(torus(0.05, 0.012, PAL.metal, Math.PI), sx * 0.26, 0.18, 0).rotateZ(sx * -Math.PI / 2));
  if (mixed && contents[0]) g.add(at(sph(0.22, FOOD_LOOK[contents[0]]?.c1 ?? 0xffffff, 16), 0, 0.21, 0, [1, 0.3, 1]));
  else
    contents.forEach((c, i) => {
      const a = (i / Math.max(1, contents.length)) * Math.PI * 2;
      g.add(at(sph(0.08, FOOD_LOOK[c]?.c1 ?? 0xffffff, 10), Math.cos(a) * 0.08, 0.2, Math.sin(a) * 0.08, [1, 0.6, 1]));
    });
  return g;
}

function trayModel(contents: string[]): THREE.Group {
  const g = new THREE.Group();
  g.add(at(rbox(0.56, 0.04, 0.42, 0.02, 0x8a97a3), 0, 0.02, 0));
  g.add(at(rbox(0.52, 0.02, 0.38, 0.01, 0xaab4be), 0, 0.045, 0));
  if (contents.length) {
    const f = contents[0];
    if (FOOD_LOOK[f]?.shape === 'bowl') {
      for (let i = 0; i < 4; i++) g.add(at(cyl(0.07, 0.06, 0.07, FOOD_LOOK[f].c1, 10), -0.15 + (i % 2) * 0.3, 0.08, -0.1 + Math.floor(i / 2) * 0.2));
    } else arrangeContents(g, contents, 0.05);
  }
  return g;
}

function potModel(contents: string[]): THREE.Group {
  const g = new THREE.Group();
  g.add(at(cyl(0.24, 0.22, 0.22, 0x5c677d, 18), 0, 0.11, 0));
  g.add(at(rbox(0.3, 0.04, 0.06, 0.02, 0x22223b), 0.32, 0.18, 0));
  const rim = at(torus(0.24, 0.025, 0x7d8597), 0, 0.22, 0);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  contents.forEach((c, i) => g.add(at(cyl(0.22, 0.22, 0.02, FOOD_LOOK[c]?.c1 ?? 0xffffff, 18), 0, 0.17 + i * 0.02, i * 0.02)));
  return g;
}

function peelModel(contents: string[]): THREE.Group {
  const g = new THREE.Group();
  g.add(at(cyl(0.3, 0.3, 0.03, 0xd4a373, 18), 0, 0.015, 0));
  g.add(at(rbox(0.36, 0.03, 0.08, 0.015, 0xbc8a5f), 0.45, 0.015, 0));
  const done = contents.find((c) => c.startsWith('pizza') || c === 'charred');
  if (done) arrangeContents(g, [done], 0.03);
  else {
    if (contents.includes('dough_sheet')) g.add(at(cyl(0.27, 0.27, 0.03, 0xf6e2b3, 18), 0, 0.045, 0));
    if (contents.includes('tomato_chopped')) g.add(at(cyl(0.23, 0.23, 0.015, 0xd62828, 18), 0, 0.065, 0));
    if (contents.includes('cheese_grated')) for (let i = 0; i < 7; i++) g.add(at(box(0.05, 0.02, 0.05, 0xffd166), Math.cos(i) * 0.13, 0.08, Math.sin(i) * 0.13));
    if (contents.includes('sausage_sliced')) for (let i = 0; i < 5; i++) g.add(at(cyl(0.035, 0.035, 0.02, 0xc1440e, 8), Math.cos(i * 1.3) * 0.08, 0.085, Math.sin(i * 1.3) * 0.08));
  }
  return g;
}

function dishModel(contents: string[]): THREE.Group {
  const g = new THREE.Group();
  g.add(at(rbox(0.46, 0.16, 0.34, 0.04, 0xcdeffd, mat(0xcdeffd, { transparent: 0.6 })), 0, 0.08, 0));
  let y = 0.03;
  for (const c of contents) {
    const l = FOOD_LOOK[c];
    if (l?.shape === 'layers') {
      const m = foodModel(c);
      m.scale.set(1.1, 0.7, 1.05);
      m.position.y = 0.02;
      g.add(m);
      continue;
    }
    g.add(at(rbox(0.4, 0.05, 0.28, 0.02, l?.c1 ?? 0xffffff), 0, y + 0.025, 0));
    y += 0.05;
  }
  return g;
}

function cupModel(contents: string[]): THREE.Group {
  const g = new THREE.Group();
  g.add(at(cyl(0.1, 0.08, 0.18, 0xffffff, 14), 0, 0.09, 0));
  g.add(at(torus(0.05, 0.015, 0xffffff), 0.11, 0.1, 0));
  if (contents.length) g.add(at(cyl(0.09, 0.09, 0.01, FOOD_LOOK[contents[0]]?.c1 ?? 0x3b2416, 14), 0, 0.17, 0));
  return g;
}

function pipingModel(contents: string[], charges: number): THREE.Group {
  const g = new THREE.Group();
  const fill = contents.length ? (FOOD_LOOK[contents[0]]?.c1 ?? 0xffffff) : 0xf1f1f1;
  const bag = at(cone(0.13, 0.42, fill, 12), 0, 0.12, 0);
  bag.rotation.z = Math.PI / 2;
  g.add(bag);
  g.add(at(cone(0.04, 0.08, 0xb8c2cc, 8), -0.25, 0.12, 0).rotateZ(Math.PI / 2));
  g.add(at(torus(0.12, 0.02, 0x2ec4b6), 0.2, 0.12, 0).rotateY(Math.PI / 2));
  for (let i = 0; i < charges; i++) g.add(at(sph(0.025, 0x2ec4b6, 6), 0.05 - i * 0.07, 0.26, 0));
  return g;
}

function torchModel(): THREE.Group {
  const g = new THREE.Group();
  g.add(at(cyl(0.08, 0.08, 0.26, 0x3a86ff, 12), 0, 0.13, 0));
  g.add(at(rbox(0.1, 0.08, 0.16, 0.02, 0x22223b), 0, 0.3, 0.04));
  g.add(at(cyl(0.025, 0.03, 0.16, 0x8a97a3, 8), 0, 0.33, 0.16).rotateX(Math.PI / 2));
  g.add(at(rbox(0.05, 0.08, 0.04, 0.01, 0xff006e), 0.06, 0.28, -0.02));
  return g;
}

function plateModel(contents: string[], dirty = false): THREE.Group {
  const g = new THREE.Group();
  g.add(at(cyl(0.3, 0.22, 0.05, dirty ? 0xd8cbb8 : 0xffffff, 20), 0, 0.025, 0));
  // blue-glazed rim (like a men-lam rice bowl) so plates read clearly on pale counters
  const rim = at(torus(0.28, 0.03, dirty ? 0x8d8f9c : 0x2f5fb3), 0, 0.05, 0);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  const line = at(torus(0.2, 0.008, dirty ? 0xa5a0a0 : 0x4f86d9), 0, 0.052, 0);
  line.rotation.x = Math.PI / 2;
  g.add(line);
  if (dirty) {
    g.add(at(sph(0.06, 0x9b7653, 6), 0.08, 0.05, 0.05, [1, 0.25, 1]));
    g.add(at(sph(0.05, 0x9b7653, 6), -0.1, 0.05, -0.04, [1, 0.25, 1]));
  }
  const has = (f: string) => contents.includes(f);
  if (has('sponge') && has('cream_whipped')) {
    // the classic layered look for the M1 cream cakes
    const cake = foodModel('cake_frosted');
    cake.position.y = 0.05;
    g.add(cake);
    if (has('strawberry_sliced')) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const b = at(cone(0.05, 0.1, PAL.strawberry, 8), Math.cos(a) * 0.1, 0.33, Math.sin(a) * 0.1);
        b.rotation.x = Math.PI;
        g.add(b);
      }
    }
    return g;
  }
  arrangeContents(g, contents, 0.05);
  return g;
}

function extinguisherModel(): THREE.Group {
  const g = new THREE.Group();
  g.add(at(cyl(0.11, 0.11, 0.42, 0xe63946, 14), 0, 0.21, 0));
  g.add(at(sph(0.11, 0xe63946, 14), 0, 0.42, 0, [1, 0.6, 1]));
  g.add(at(cyl(0.04, 0.04, 0.08, 0x333333, 8), 0, 0.5, 0));
  const hose = at(cyl(0.025, 0.025, 0.24, 0x222222, 6), 0.08, 0.5, 0);
  hose.rotation.z = -1.1;
  g.add(hose);
  g.add(at(box(0.12, 0.12, 0.005, 0xffffff), 0, 0.22, 0.111));
  return g;
}

export function itemModel(it: Item): THREE.Group {
  switch (it.type) {
    case 'food': {
      // same size as the crate's lid icon, so an ingredient doesn't shrink once picked up
      const m = foodModel(it.food!);
      m.scale.multiplyScalar(1.6);
      return m;
    }
    case 'tin':
      return tinModel(it.contents);
    case 'tray':
      return trayModel(it.contents);
    case 'pot':
      return potModel(it.contents);
    case 'peel':
      return peelModel(it.contents);
    case 'dish':
      return dishModel(it.contents);
    case 'cup':
      return cupModel(it.contents);
    case 'piping':
      return pipingModel(it.contents, it.contents.length ? it.count : 0);
    case 'torch':
      return torchModel();
    case 'plate':
      return plateModel(it.contents);
    case 'bowl':
      return bowlModel(it.contents, !!it.mix?.out);
    case 'dirty': {
      const g = new THREE.Group();
      for (let i = 0; i < Math.min(it.count, 6); i++) {
        const p = plateModel([], true);
        p.position.y = i * 0.06;
        p.rotation.y = i * 0.7;
        g.add(p);
      }
      return g;
    }
    case 'extinguisher':
      return extinguisherModel();
  }
  return new THREE.Group();
}

export function plateStack(n: number, dirty = false): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < Math.min(n, 8); i++) {
    const p = plateModel([], dirty);
    p.position.y = i * 0.06;
    p.rotation.y = i * 0.9;
    g.add(p);
  }
  return g;
}
