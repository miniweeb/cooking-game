// Item models (ingredients, containers, plated cakes). All built from primitives.
import * as THREE from 'three';
import type { Item } from '../game/types';
import { PAL, at, box, cone, cyl, group, rbox, sph, torus } from './kit';

export function itemKey(it: Item): string {
  return `${it.type}|${it.food ?? ''}|${it.contents.join(',')}|${it.type === 'dirty' ? Math.min(it.count, 6) : ''}`;
}

export function foodModel(food: string): THREE.Group {
  switch (food) {
    case 'flour': {
      const sack = rbox(0.34, 0.36, 0.24, 0.1, 0xf3ead8);
      const band = at(box(0.35, 0.07, 0.25, 0x6aa9e9), 0, -0.02, 0);
      const top = at(cone(0.12, 0.12, 0xf3ead8, 8), 0, 0.22, 0);
      return group(at(sack, 0, 0.18, 0), at(band, 0, 0.16, 0), top);
    }
    case 'flour_sifted': {
      const dish = at(cyl(0.2, 0.17, 0.05, 0xd9e8f5, 16), 0, 0.03, 0);
      const pile = at(cone(0.17, 0.16, 0xffffff, 14), 0, 0.13, 0);
      return group(dish, pile);
    }
    case 'egg': {
      const a = at(sph(0.1, 0xfff6e6, 12), -0.07, 0.1, 0, [1, 1.25, 1]);
      const b = at(sph(0.1, 0xf8e3c4, 12), 0.08, 0.1, 0.03, [1, 1.25, 1]);
      return group(a, b);
    }
    case 'strawberry': {
      const g = new THREE.Group();
      for (const [x, z] of [
        [-0.08, 0],
        [0.08, 0.03],
        [0, -0.08],
      ]) {
        const b = at(cone(0.09, 0.17, PAL.strawberry, 10), x, 0.1, z);
        b.rotation.x = Math.PI;
        const leaf = at(cyl(0.07, 0.07, 0.03, PAL.leaf, 6), x, 0.19, z);
        g.add(b, leaf);
      }
      return g;
    }
    case 'strawberry_sliced': {
      const g = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const s = at(cyl(0.07, 0.07, 0.03, PAL.strawberry, 10), -0.12 + i * 0.08, 0.04 + i * 0.01, 0);
        s.rotation.z = Math.PI / 2 - 0.4;
        g.add(s, at(sph(0.04, 0xffb3c0, 6), -0.12 + i * 0.08 + 0.012, 0.04 + i * 0.01, 0, [0.4, 1, 1]));
      }
      return g;
    }
    case 'cream': {
      const carton = rbox(0.22, 0.32, 0.22, 0.04, 0xffffff);
      const roof = at(cone(0.17, 0.1, 0x5aa9e6, 4), 0, 0.37, 0);
      roof.rotation.y = Math.PI / 4;
      const label = at(box(0.23, 0.08, 0.23, 0x5aa9e6), 0, 0.15, 0);
      return group(at(carton, 0, 0.16, 0), roof, label);
    }
    case 'cream_whipped':
      return whippedSwirl(0xfffbf2);
    case 'batter':
      return group(at(cyl(0.2, 0.2, 0.05, PAL.batter, 16), 0, 0.03, 0));
    case 'sponge':
      return spongeModel();
    case 'charred': {
      const g = new THREE.Group();
      g.add(at(sph(0.16, PAL.char, 7), 0, 0.1, 0, [1.2, 0.6, 1]));
      g.add(at(sph(0.09, 0x423a36, 6), 0.1, 0.15, 0.05));
      g.add(at(sph(0.08, 0x1d1a19, 6), -0.08, 0.15, -0.05));
      return g;
    }
  }
  return group(sph(0.12, 0xff00ff));
}

function whippedSwirl(color: number): THREE.Group {
  const g = new THREE.Group();
  g.add(at(cyl(0.16, 0.18, 0.08, color, 14), 0, 0.04, 0));
  g.add(at(cyl(0.11, 0.15, 0.08, color, 14), 0, 0.11, 0));
  g.add(at(cone(0.1, 0.14, color, 14), 0, 0.21, 0));
  return g;
}

function spongeModel(): THREE.Group {
  const g = new THREE.Group();
  g.add(at(cyl(0.24, 0.24, 0.18, PAL.sponge, 20), 0, 0.09, 0));
  g.add(at(cyl(0.245, 0.245, 0.03, PAL.spongeDark, 20), 0, 0.17, 0));
  return g;
}

function tinModel(contents: string[]): THREE.Group {
  const g = new THREE.Group();
  g.add(at(cyl(0.29, 0.27, 0.06, 0x9aa5b1, 20), 0, 0.03, 0));
  const rim = at(torus(0.28, 0.025, 0xb8c2cc), 0, 0.12, 0);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  g.add(at(cyl(0.28, 0.27, 0.12, 0xaab4be, 20), 0, 0.06, 0, [1, 1, 1]));
  const f = contents[0];
  if (f === 'batter') g.add(at(cyl(0.25, 0.25, 0.03, PAL.batter, 20), 0, 0.11, 0));
  if (f === 'sponge') {
    const s = spongeModel();
    s.position.y = 0.04;
    s.scale.set(1.05, 1, 1.05);
    g.add(s);
  }
  if (f === 'charred') {
    const c = foodModel('charred');
    c.position.y = 0.04;
    c.scale.setScalar(1.4);
    g.add(c);
  }
  return g;
}

function plateModel(contents: string[], dirty = false): THREE.Group {
  const g = new THREE.Group();
  g.add(at(cyl(0.3, 0.22, 0.05, dirty ? 0xd8cbb8 : 0xffffff, 20), 0, 0.025, 0));
  const rim = at(torus(0.28, 0.025, dirty ? 0xcbb89f : 0xf1f6fb), 0, 0.05, 0);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  if (dirty) {
    g.add(at(sph(0.06, 0x9b7653, 6), 0.08, 0.05, 0.05, [1, 0.25, 1]));
    g.add(at(sph(0.05, 0x9b7653, 6), -0.1, 0.05, -0.04, [1, 0.25, 1]));
  }
  const has = (f: string) => contents.includes(f);
  let y = 0.05;
  if (has('sponge')) {
    const s = spongeModel();
    s.position.y = y;
    g.add(s);
    y += 0.18;
    if (has('cream_whipped')) {
      g.add(at(cyl(0.255, 0.255, 0.06, 0xfffbf2, 20), 0, y, 0));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.add(at(cone(0.045, 0.08, 0xfffbf2, 8), Math.cos(a) * 0.19, y + 0.06, Math.sin(a) * 0.19));
      }
      y += 0.03;
    }
    if (has('strawberry_sliced')) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const b = at(cone(0.05, 0.1, PAL.strawberry, 8), Math.cos(a) * 0.1, y + 0.07, Math.sin(a) * 0.1);
        b.rotation.x = Math.PI;
        g.add(b);
      }
      const top = at(cone(0.06, 0.12, PAL.strawberry, 8), 0, y + 0.1, 0);
      top.rotation.x = Math.PI;
      g.add(top, at(cyl(0.04, 0.04, 0.02, PAL.leaf, 6), 0, y + 0.16, 0));
    }
  } else {
    // loose parts arranged around the plate
    const loose = contents.filter((f) => f !== 'sponge');
    loose.forEach((f, i) => {
      const m = foodModel(f);
      const a = (i / Math.max(1, loose.length)) * Math.PI * 2;
      const r = loose.length > 1 ? 0.12 : 0;
      m.position.set(Math.cos(a) * r, y - 0.02, Math.sin(a) * r);
      m.scale.setScalar(0.75);
      g.add(m);
    });
  }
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
    case 'food':
      return foodModel(it.food!);
    case 'tin':
      return tinModel(it.contents);
    case 'plate':
      return plateModel(it.contents);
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
