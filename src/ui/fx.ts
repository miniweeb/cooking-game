// Small UI juice: click ripples, particle bursts, confetti, number count-ups and a screen wipe.
// All DOM/CSS based (no canvas), cheap enough to run on top of the 3D view.
const reduce = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

let layer: HTMLElement | null = null;
function fxLayer(): HTMLElement {
  if (layer && layer.isConnected) return layer;
  layer = document.createElement('div');
  layer.className = 'fx-layer';
  document.body.appendChild(layer);
  return layer;
}

/** Ink ripple from the click point inside a button. */
export function ripple(el: HTMLElement, clientX: number, clientY: number): void {
  if (reduce()) return;
  const r = el.getBoundingClientRect();
  const s = document.createElement('span');
  s.className = 'ripple';
  const d = Math.max(r.width, r.height) * 2.2;
  s.style.cssText = `width:${d}px;height:${d}px;left:${clientX - r.left - d / 2}px;top:${clientY - r.top - d / 2}px`;
  el.appendChild(s);
  setTimeout(() => s.remove(), 600);
}

const COLORS = ['#ffd166', '#ff8fa3', '#7bdcb5', '#8ecae6', '#ff7a6b', '#cdb4db'];

/** Burst of little stars/dots flying out from a screen point. */
export function burst(x: number, y: number, n = 14, kind: 'star' | 'dot' | 'coin' = 'star', spread = 90): void {
  if (reduce()) return;
  const L = fxLayer();
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.className = `spark ${kind}`;
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
    const dist = spread * (0.6 + Math.random() * 0.6);
    p.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * dist}px;--dy:${Math.sin(a) * dist}px;--r:${Math.random() * 360}deg;--c:${COLORS[i % COLORS.length]};--t:${0.55 + Math.random() * 0.35}s`;
    L.appendChild(p);
    setTimeout(() => p.remove(), 1000);
  }
}

/** Confetti rain over the whole screen (3-star results). */
export function confetti(n = 90): void {
  if (reduce()) return;
  const L = fxLayer();
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.className = 'confetti';
    p.style.cssText = `left:${Math.random() * 100}vw;--c:${COLORS[i % COLORS.length]};--dx:${(Math.random() - 0.5) * 30}vw;--r:${Math.random() * 1080 - 540}deg;--t:${2 + Math.random() * 1.6}s;animation-delay:${Math.random() * 0.7}s;width:${6 + Math.random() * 8}px;height:${10 + Math.random() * 10}px`;
    L.appendChild(p);
    setTimeout(() => p.remove(), 4500);
  }
}

/** Animate an element's number from `from` to `to`. */
export function countUp(el: HTMLElement, to: number, ms = 900, from = 0, fmt = (v: number) => String(Math.round(v))): void {
  if (reduce()) {
    el.textContent = fmt(to);
    return;
  }
  const t0 = performance.now();
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / ms);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(from + (to - from) * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Round wipe: closes over the screen, runs `mid` while covered, then opens again. */
export function wipe(mid: () => void): void {
  if (reduce()) return mid();
  const w = document.createElement('div');
  w.className = 'wipe';
  document.body.appendChild(w);
  requestAnimationFrame(() => w.classList.add('in'));
  setTimeout(() => {
    mid();
    w.classList.remove('in');
    w.classList.add('out');
    setTimeout(() => w.remove(), 450);
  }, 380);
}

/** Pop the element (restart a CSS bump animation). */
export function bump(el: Element | null, cls = 'bump'): void {
  if (!el) return;
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
}
