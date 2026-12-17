// Procedural surface detail: small greyscale canvas textures (white = untouched) that the
// toon material multiplies with its colour. Adds grout, grain, weave, pores… to flat colours.
import * as THREE from 'three';

export type Detail = 'tile' | 'paving' | 'wood' | 'plank' | 'stone' | 'fabric' | 'knit' | 'sponge' | 'seeds' | 'metal' | 'soil' | 'grass' | 'plaster' | 'speckle' | 'cream' | 'crust' | 'leaf' | 'wicker';

const cache = new Map<string, THREE.CanvasTexture>();
const S = 128;

/** deterministic noise so textures are the same every load */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function shade(g: CanvasRenderingContext2D, v: number, a = 1) {
  const c = Math.round(255 * v);
  g.fillStyle = g.strokeStyle = `rgba(${c},${c},${c},${a})`;
}

function draw(kind: Detail, g: CanvasRenderingContext2D) {
  const r = rng(kind.length * 977 + kind.charCodeAt(0));
  shade(g, 1);
  g.fillRect(0, 0, S, S);
  const dots = (n: number, min: number, max: number, v0: number, v1: number, a = 1) => {
    for (let i = 0; i < n; i++) {
      shade(g, v0 + r() * (v1 - v0), a);
      g.beginPath();
      g.arc(r() * S, r() * S, min + r() * (max - min), 0, Math.PI * 2);
      g.fill();
    }
  };
  switch (kind) {
    case 'tile':
    case 'paving': {
      // bevel: light top-left edge, dark bottom-right edge, grout around, faint speckle
      dots(kind === 'paving' ? 90 : 40, 0.6, 1.6, 0.86, 0.95, 0.6);
      const grout = kind === 'paving' ? 7 : 5;
      shade(g, 1, 0.9);
      g.fillRect(grout, grout, S - grout * 2, 4);
      g.fillRect(grout, grout, 4, S - grout * 2);
      shade(g, 0.8, 0.9);
      g.fillRect(grout, S - grout - 4, S - grout * 2, 4);
      g.fillRect(S - grout - 4, grout, 4, S - grout * 2);
      shade(g, 0.66);
      g.fillRect(0, 0, S, grout);
      g.fillRect(0, 0, grout, S);
      g.fillRect(0, S - grout, S, grout);
      g.fillRect(S - grout, 0, grout, S);
      if (kind === 'paving') {
        // a hairline crack on some stones
        shade(g, 0.78);
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(30, 40);
        g.lineTo(52, 58);
        g.lineTo(60, 80);
        g.stroke();
      }
      break;
    }
    case 'wood':
    case 'plank': {
      for (let y = 0; y < S; y += 4 + r() * 6) {
        shade(g, kind === 'plank' ? 0.9 + r() * 0.07 : 0.84 + r() * 0.12, 0.6);
        g.beginPath();
        g.moveTo(0, y);
        for (let x = 0; x <= S; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 2);
        g.lineWidth = 1 + r() * 1.5;
        g.stroke();
      }
      // knots
      for (let i = 0; i < 2; i++) {
        const x = 20 + r() * 88;
        const y = 20 + r() * 88;
        shade(g, 0.7, 0.8);
        g.beginPath();
        g.ellipse(x, y, 6, 3, 0, 0, Math.PI * 2);
        g.lineWidth = 2;
        g.stroke();
      }
      if (kind === 'plank') {
        // vertical board gaps with a highlight beside each
        for (let x = 0; x < S; x += 43) {
          shade(g, 0.78);
          g.fillRect(x, 0, 2, S);
          shade(g, 1, 0.8);
          g.fillRect(x + 2, 0, 2, S);
        }
      }
      break;
    }
    case 'stone':
      // soft marble: a few faint veins and very light flecks
      dots(70, 0.4, 1.0, 0.9, 0.97, 0.5);
      for (let i = 0; i < 3; i++) {
        shade(g, 0.9, 0.6);
        g.lineWidth = 1;
        g.beginPath();
        let x = r() * S;
        let y = 0;
        g.moveTo(x, y);
        while (y < S) {
          x += (r() - 0.5) * 18;
          y += 10;
          g.lineTo(x, y);
        }
        g.stroke();
      }
      // light bevel on the slab edge
      shade(g, 0.9, 0.7);
      g.fillRect(0, S - 4, S, 4);
      break;
    case 'plaster':
      dots(400, 0.5, 1.4, 0.88, 0.97, 0.6);
      break;
    case 'fabric': {
      // fine weave + one stitched seam
      for (let i = 0; i < S; i += 3) {
        shade(g, 0.9, 0.5);
        g.fillRect(i, 0, 1, S);
        shade(g, 0.93, 0.5);
        g.fillRect(0, i, S, 1);
      }
      shade(g, 0.7);
      for (let x = 0; x < S; x += 8) g.fillRect(x, S * 0.82, 5, 2);
      break;
    }
    case 'knit':
      for (let y = 0; y < S; y += 8)
        for (let x = 0; x < S; x += 8) {
          shade(g, 0.82, 0.8);
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + 4, y + 7);
          g.lineTo(x + 8, y);
          g.lineWidth = 1.5;
          g.stroke();
        }
      break;
    case 'sponge':
      dots(160, 0.8, 2.6, 0.72, 0.88, 0.9);
      dots(60, 0.5, 1.2, 1, 1, 0.9);
      break;
    case 'crust': {
      // golden baked top: darker blotches towards the edges
      const grd = g.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S * 0.7);
      grd.addColorStop(0, 'rgb(255,255,255)');
      grd.addColorStop(1, 'rgb(190,190,190)');
      g.fillStyle = grd;
      g.fillRect(0, 0, S, S);
      dots(50, 2, 5, 0.8, 0.9, 0.5);
      break;
    }
    case 'seeds':
      // strawberry: little pale seeds in pits
      for (let y = 6; y < S; y += 12)
        for (let x = (y / 12) % 2 ? 6 : 12; x < S; x += 12) {
          shade(g, 0.72);
          g.beginPath();
          g.ellipse(x, y, 2.6, 3.4, 0, 0, Math.PI * 2);
          g.fill();
          shade(g, 1);
          g.beginPath();
          g.ellipse(x, y - 0.6, 1.2, 1.8, 0, 0, Math.PI * 2);
          g.fill();
        }
      break;
    case 'speckle':
      dots(70, 0.6, 1.8, 0.75, 0.9, 0.7);
      break;
    case 'cream':
      for (let i = 0; i < 14; i++) {
        shade(g, 0.9, 0.5);
        g.beginPath();
        g.arc(r() * S, r() * S, 8 + r() * 14, r() * 6, r() * 6 + 2);
        g.lineWidth = 2;
        g.stroke();
      }
      break;
    case 'metal':
      for (let y = 0; y < S; y++) {
        shade(g, 0.86 + r() * 0.12, 0.6);
        g.fillRect(0, y, S, 1);
      }
      shade(g, 1, 0.5);
      g.fillRect(0, S * 0.2, S, 6);
      break;
    case 'soil':
      dots(220, 1, 3.5, 0.6, 0.9, 0.9);
      dots(40, 0.8, 1.6, 1, 1, 0.5);
      break;
    case 'grass':
      for (let i = 0; i < 300; i++) {
        shade(g, 0.78 + r() * 0.22, 0.8);
        const x = r() * S;
        const y = r() * S;
        g.fillRect(x, y, 1.4, 4 + r() * 3);
      }
      break;
    case 'leaf':
      shade(g, 0.8);
      g.fillRect(S / 2 - 1, 0, 2, S);
      for (let y = 10; y < S; y += 14) {
        g.beginPath();
        g.moveTo(S / 2, y);
        g.lineTo(S * 0.15, y - 10);
        g.moveTo(S / 2, y);
        g.lineTo(S * 0.85, y - 10);
        g.lineWidth = 1.2;
        g.stroke();
      }
      break;
    case 'wicker':
      for (let y = 0; y < S; y += 8)
        for (let x = 0; x < S; x += 16) {
          shade(g, 0.74);
          g.fillRect(x + ((y / 8) % 2) * 8, y, 8, 3);
          shade(g, 0.9);
          g.fillRect(x + ((y / 8) % 2 ? 0 : 8), y + 3, 8, 3);
        }
      break;
  }
}

export function detailTexture(kind: Detail, repeat = 1): THREE.CanvasTexture {
  const key = `${kind}|${repeat}`;
  let t = cache.get(key);
  if (t) return t;
  const base = cache.get(`${kind}|1`);
  if (base && repeat !== 1) {
    t = base.clone();
  } else {
    const c = document.createElement('canvas');
    c.width = c.height = S;
    draw(kind, c.getContext('2d')!);
    t = new THREE.CanvasTexture(c);
  }
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  cache.set(key, t);
  return t;
}

export const hasCanvas = (): boolean => typeof document !== 'undefined' && !!document.createElement('canvas').getContext?.('2d');

/** Kitchen floor: checkered tiles, each with grout, a bevelled edge and a little speckle. */
export function floorTexture(w: number, h: number, a: THREE.Color, b: THREE.Color): THREE.Texture {
  const P = 64;
  const c = document.createElement('canvas');
  c.width = w * P;
  c.height = h * P;
  const g = c.getContext('2d')!;
  const r = rng(12345);
  const css = (col: THREE.Color, k = 1) => `rgb(${Math.round(col.r * 255 * k)},${Math.round(col.g * 255 * k)},${Math.round(col.b * 255 * k)})`;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const col = (x + y) % 2 === 0 ? a : b;
      const X = x * P;
      const Y = y * P;
      g.fillStyle = css(col, 0.78); // grout
      g.fillRect(X, Y, P, P);
      g.fillStyle = css(col);
      g.fillRect(X + 3, Y + 3, P - 6, P - 6);
      g.fillStyle = css(col, 1.04);
      g.fillRect(X + 3, Y + 3, P - 6, 3);
      g.fillRect(X + 3, Y + 3, 3, P - 6);
      g.fillStyle = css(col, 0.9);
      g.fillRect(X + 3, Y + P - 6, P - 6, 3);
      g.fillRect(X + P - 6, Y + 3, 3, P - 6);
      for (let i = 0; i < 10; i++) {
        g.fillStyle = css(col, 0.9 + r() * 0.06);
        g.fillRect(X + 6 + r() * (P - 12), Y + 6 + r() * (P - 12), 1.5, 1.5);
      }
      // soft scuff in some tiles
      if (r() < 0.25) {
        g.fillStyle = css(col, 0.95);
        g.beginPath();
        g.ellipse(X + P / 2 + (r() - 0.5) * 20, Y + P / 2 + (r() - 0.5) * 20, 9, 4, r() * 3, 0, Math.PI * 2);
        g.fill();
      }
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
