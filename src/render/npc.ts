// Market folk: vendors, shoppers and a cat. Same chunky proportions as the chefs, own looks.
import * as THREE from 'three';
import { PAL, at, box, cone, cyl, mat, rbox, sph, torus } from './kit';

export interface NpcLook {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  /** nonla (conical hat), scarf, cap, bun, short, grey (elder bun), none */
  hat: string;
  glasses?: boolean;
  basket?: boolean;
  apron?: string;
}

export interface NpcView {
  group: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  handL: THREE.Object3D;
  handR: THREE.Object3D;
  footL: THREE.Object3D;
  footR: THREE.Object3D;
  eyes: THREE.Object3D[];
  scale: number;
}

const c = (h: string) => new THREE.Color(h).getHex();

export function npcView(look: NpcLook, scale = 1): NpcView {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const shirt = c(look.shirt);
  body.add(at(sph(0.3, shirt, 14, mat(shirt, { detail: 'fabric', repeat: 2 })), 0, 0.44, 0, [1, 1.1, 0.9]));
  body.add(at(cyl(0.27, 0.3, 0.2, c(look.pants), 14, mat(c(look.pants), { detail: 'knit', repeat: 2 })), 0, 0.22, 0));
  // shirt buttons + a little breast pocket
  for (const y of [0.62, 0.52, 0.42]) body.add(at(sph(0.015, 0xfaf3e0, 6), 0, y, 0.275));
  body.add(at(box(0.09, 0.07, 0.01, shirt, mat(shirt, { detail: 'fabric', repeat: 3 })), 0.12, 0.6, 0.255));
  if (look.apron) {
    const am = mat(c(look.apron), { detail: 'fabric' });
    body.add(at(rbox(0.34, 0.4, 0.06, 0.03, c(look.apron), am), 0, 0.36, 0.25));
    body.add(at(rbox(0.2, 0.09, 0.02, 0.01, c(look.apron), am), 0, 0.28, 0.285));
  }
  // collar
  body.add(at(torus(0.14, 0.035, shirt), 0, 0.72, 0.02, [1, 1, 0.6]));

  const head = new THREE.Group();
  head.position.set(0, 1.0, 0);
  body.add(head);
  const skin = c(look.skin);
  head.add(at(sph(0.34, skin, 18), 0, 0, 0, [1, 0.95, 0.95]));
  const eyeL = at(sph(0.045, PAL.ink, 8), -0.11, 0.03, 0.3, [0.8, 1.15, 0.6]);
  const eyeR = at(sph(0.045, PAL.ink, 8), 0.11, 0.03, 0.3, [0.8, 1.15, 0.6]);
  head.add(eyeL, eyeR);
  head.add(at(sph(0.045, 0xff9aa2, 8), -0.2, -0.07, 0.26, [1, 0.6, 0.4]), at(sph(0.045, 0xff9aa2, 8), 0.2, -0.07, 0.26, [1, 0.6, 0.4]));
  const mouth = at(torus(0.045, 0.012, 0x7a2e3b, Math.PI), 0, -0.1, 0.31);
  mouth.rotation.z = Math.PI;
  head.add(mouth);
  const hair = c(look.hair);
  switch (look.hat) {
    case 'nonla': {
      head.add(at(sph(0.35, hair, 14), 0, 0.08, -0.04, [1, 0.8, 1]));
      const hat = at(cone(0.62, 0.42, 0xf1dca7, 24, mat(0xf1dca7, { detail: 'wicker', repeat: 3 })), 0, 0.42, 0);
      head.add(hat);
      head.add(at(torus(0.5, 0.015, 0xd4b26a), 0, 0.27, 0, [1, 1, 1]).rotateX(Math.PI / 2));
      break;
    }
    case 'scarf': {
      head.add(at(sph(0.37, c(look.apron ?? '#e76f51'), 14), 0, 0.1, -0.05, [1.02, 0.9, 1.02]));
      head.add(at(sph(0.1, c(look.apron ?? '#e76f51'), 8), 0, 0.02, -0.36));
      break;
    }
    case 'cap': {
      head.add(at(sph(0.35, hair, 14), 0, 0.06, -0.03, [1, 0.8, 1]));
      head.add(at(sph(0.34, c(look.apron ?? '#457b9d'), 14), 0, 0.15, 0, [1.02, 0.6, 1.02]));
      head.add(at(rbox(0.34, 0.04, 0.22, 0.02, c(look.apron ?? '#457b9d')), 0, 0.15, 0.36));
      break;
    }
    case 'bun':
    case 'grey': {
      head.add(at(sph(0.36, hair, 14), 0, 0.09, -0.05, [1, 0.85, 1]));
      head.add(at(sph(0.15, hair, 10), 0, 0.22, -0.32));
      break;
    }
    case 'short':
      head.add(at(sph(0.36, hair, 14), 0, 0.1, -0.04, [1, 0.78, 1]));
      for (let i = 0; i < 3; i++) head.add(at(sph(0.09, hair, 8), -0.12 + i * 0.12, 0.2, 0.24, [1, 0.55, 0.6]));
      break;
    default:
      head.add(at(sph(0.35, hair, 14), 0, 0.12, -0.05, [1, 0.7, 1]));
  }
  if (look.glasses) {
    head.add(at(torus(0.07, 0.012, PAL.ink), -0.11, 0.03, 0.32), at(torus(0.07, 0.012, PAL.ink), 0.11, 0.03, 0.32));
    head.add(at(box(0.08, 0.015, 0.015, PAL.ink), 0, 0.04, 0.33));
  }
  const handL = at(sph(0.09, skin, 8), -0.34, 0.45, 0.06);
  const handR = at(sph(0.09, skin, 8), 0.34, 0.45, 0.06);
  const footL = at(sph(0.1, 0x4a3b47, 8), -0.12, 0.06, 0.03, [1, 0.6, 1.3]);
  const footR = at(sph(0.1, 0x4a3b47, 8), 0.12, 0.06, 0.03, [1, 0.6, 1.3]);
  root.add(handL, handR, footL, footR);
  if (look.basket) {
    // woven shopping basket with produce peeking out, hangs off the right hand
    const b = new THREE.Group();
    b.add(at(cyl(0.17, 0.13, 0.2, 0xc98b54, 12, mat(0xc98b54, { detail: 'wicker', repeat: 2 })), 0, 0, 0));
    b.add(at(torus(0.16, 0.02, 0x8d5a34, Math.PI), 0, 0.1, 0));
    b.add(at(sph(0.07, 0xe8304a, 8), -0.05, 0.1, 0.02), at(sph(0.07, 0x80b918, 8), 0.06, 0.11, -0.02));
    b.position.set(0.05, -0.2, 0);
    handR.add(b);
  }
  root.scale.setScalar(scale);
  return { group: root, body, head, handL, handR, footL, footR, eyes: [eyeL, eyeR], scale };
}

/** Walk / idle / wave animation shared by every NPC. */
export function animateNpc(v: NpcView, t: number, walk: number, wave = 0, seed = 0): void {
  const phase = t * 10 + seed;
  const bob = Math.abs(Math.sin(phase)) * 0.06 * walk;
  v.body.position.y = bob + Math.sin(t * 2 + seed) * 0.01;
  v.footL.position.z = 0.03 + Math.sin(phase) * 0.13 * walk;
  v.footR.position.z = 0.03 - Math.sin(phase) * 0.13 * walk;
  v.footL.position.y = 0.06 + Math.max(0, Math.sin(phase)) * 0.05 * walk;
  v.footR.position.y = 0.06 + Math.max(0, -Math.sin(phase)) * 0.05 * walk;
  v.handL.position.set(-0.34, 0.45 + bob, 0.06 - Math.sin(phase) * 0.1 * walk);
  if (wave > 0) v.handR.position.set(0.38, 0.95 + Math.sin(t * 12) * 0.08 * wave, 0.1);
  else v.handR.position.set(0.34, 0.45 + bob, 0.06 + Math.sin(phase) * 0.1 * walk);
  v.head.rotation.z = Math.sin(t * 1.3 + seed) * 0.04 + Math.sin(phase * 0.5) * 0.05 * walk;
  // blink every few seconds
  const blink = (t + seed * 0.37) % 3.7 < 0.12;
  v.eyes.forEach((e) => (e.scale.y = blink ? 0.15 : 1.15));
}

export interface CatView {
  group: THREE.Group;
  tail: THREE.Object3D;
  legs: THREE.Object3D[];
}

export function catView(color = 0xf2a65a): CatView {
  const g = new THREE.Group();
  g.add(at(sph(0.22, color, 12), 0, 0.28, 0, [0.8, 0.75, 1.3]));
  g.add(at(sph(0.17, color, 12), 0, 0.42, 0.3));
  for (const x of [-0.09, 0.09]) {
    const ear = at(cone(0.06, 0.11, color, 4), x, 0.58, 0.3);
    g.add(ear);
    g.add(at(sph(0.025, PAL.ink, 6), x * 0.7, 0.45, 0.45));
  }
  g.add(at(sph(0.03, 0xff8fab, 6), 0, 0.41, 0.47));
  const legs: THREE.Object3D[] = [];
  for (const [x, z] of [[-0.09, 0.17], [0.09, 0.17], [-0.09, -0.17], [0.09, -0.17]]) {
    const l = at(cyl(0.04, 0.04, 0.2, color, 6), x, 0.1, z);
    legs.push(l);
    g.add(l);
  }
  const tail = new THREE.Group();
  tail.position.set(0, 0.35, -0.28);
  const tm = at(cyl(0.03, 0.04, 0.35, color, 6), 0, 0.15, -0.05);
  tm.rotation.x = -0.5;
  tail.add(tm);
  g.add(tail);
  return { group: g, tail, legs };
}
