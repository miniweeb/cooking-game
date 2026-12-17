// Generates SVG icon bodies from the same FOOD_LOOK spec used by the 3D models.
import { FOOD_LOOK, hex, type Look } from '../render/foodLook';

const O = 'stroke="#3a2b3f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

export function shapeSvg(l: Look): string {
  const a = hex(l.c1);
  const b = hex(l.c2 ?? l.c1);
  const c = hex(l.c3 ?? l.c1);
  switch (l.shape) {
    case 'sack':
      return `<path d="M16 18 q16 -8 32 0 l4 34 q-20 6 -40 0z" fill="${a}" ${O}/><rect x="15" y="32" width="34" height="8" fill="${b}"/>`;
    case 'carton':
      return `<path d="M18 22 L32 10 L46 22 V54 H18z" fill="${a}" ${O}/><path d="M18 22 L32 10 L46 22z" fill="${b}" ${O}/><rect x="18" y="32" width="28" height="9" fill="${b}"/>`;
    case 'block':
      return `<path d="M10 30 l22 -10 l22 10 v14 l-22 10 l-22 -10z" fill="${a}" ${O}/><path d="M10 30 l22 10 l22 -10" fill="none" ${O}/><path d="M32 40 v14" ${O}/>`;
    case 'balls': {
      const n = l.n ?? 2;
      if (n === 1) return `<circle cx="32" cy="36" r="18" fill="${a}" ${O}/><path d="M32 18 q4 -8 10 -6" fill="none" stroke="#4caf50" stroke-width="4" stroke-linecap="round"/>`;
      const pts = n === 2 ? [[24, 36], [42, 38]] : n === 3 ? [[22, 40], [42, 40], [32, 24]] : [[18, 40], [32, 42], [46, 40], [25, 26], [40, 26]];
      const r = n <= 3 ? 12 : 9;
      return pts.map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${n === 2 ? r * 1.3 : r}" fill="${i % 2 ? b : a}" ${O}/>`).join('');
    }
    case 'berry':
      return `<g transform="translate(32 34) scale(2.2)"><path d="M0 -8 C9 -8 9 4 0 10 C-9 4 -9 -8 0 -8z" fill="${a}" ${O}/><path d="M-5 -9 L0 -5 L5 -9 L0 -12z" fill="${b}"/></g>`;
    case 'pile': {
      const dots = l.c3 ? [[24, 34, b], [36, 30, c], [30, 40, b], [40, 40, c]].map(([x, y, col]) => `<circle cx="${x}" cy="${y}" r="3" fill="${col}"/>`).join('') : '';
      return `<ellipse cx="32" cy="48" rx="24" ry="7" fill="#d9e8f5" ${O}/><path d="M12 46 Q32 10 52 46z" fill="${a}" ${O}/>${dots}`;
    }
    case 'bowl':
      return `<path d="M8 28 h48 l-6 22 h-36z" fill="${l.c2 && l.c2 !== l.c1 ? b : '#c9d3dc'}" ${O}/><ellipse cx="32" cy="28" rx="24" ry="6" fill="${a}" ${O}/>`;
    case 'swirl':
      return `<path d="M14 50 h36 l-4 -10 h-28z" fill="${a}" ${O}/><path d="M18 40 h28 l-5 -10 h-18z" fill="${a}" ${O}/><path d="M23 30 h18 l-9 -16z" fill="${a}" ${O}/>`;
    case 'cake': {
      const frosted = l.c3 !== undefined;
      const body = frosted ? b : a;
      const top = frosted ? a : b;
      const drips = frosted ? `<path d="M10 30 q4 8 8 0 q4 8 8 0 q4 8 8 0 q4 8 8 0 q4 8 10 0" fill="${a}" ${O}/>` : '';
      return `<rect x="10" y="26" width="44" height="24" rx="7" fill="${body}" ${O}/><rect x="10" y="22" width="44" height="9" rx="4" fill="${top}" ${O}/>${drips}`;
    }
    case 'cupcake':
      return `<path d="M18 36 h28 l-4 18 h-20z" fill="${b}" ${O}/><path d="M16 36 q0 -18 16 -18 q16 0 16 18z" fill="${a}" ${O}/>`;
    case 'donut':
      return `<ellipse cx="32" cy="36" rx="22" ry="16" fill="${a}" ${O}/><path d="M14 32 q18 -14 36 0 q-4 6 -8 2 q-6 4 -10 0 q-6 4 -10 0 q-4 4 -8 -2z" fill="${b}"/><ellipse cx="32" cy="34" rx="7" ry="5" fill="#fff8ec" ${O}/>`;
    case 'croissant':
      return `<path d="M8 40 q4 -20 24 -22 q20 2 24 22 q-6 4 -10 -2 q-4 6 -8 0 q-6 6 -12 0 q-4 6 -8 0 q-4 6 -10 2z" fill="${a}" ${O}/>`;
    case 'puff':
      return `<circle cx="22" cy="38" r="12" fill="${a}" ${O}/><circle cx="42" cy="38" r="12" fill="${a}" ${O}/><circle cx="32" cy="26" r="12" fill="${a}" ${O}/>`;
    case 'macaron':
      return `<rect x="14" y="20" width="36" height="10" rx="5" fill="${a}" ${O}/><rect x="16" y="30" width="32" height="6" rx="3" fill="${b}" ${O}/><rect x="14" y="36" width="36" height="10" rx="5" fill="${a}" ${O}/>`;
    case 'pizza':
      return `<circle cx="32" cy="34" r="22" fill="${a}" ${O}/><circle cx="32" cy="34" r="17" fill="${b}"/><circle cx="26" cy="28" r="4" fill="${c}"/><circle cx="39" cy="31" r="4" fill="${c}"/><circle cx="30" cy="41" r="4" fill="${c}"/>`;
    case 'blob':
      return `<path d="M12 44 q-2 -18 20 -20 q22 2 20 20 q-20 6 -40 0z" fill="${a}" ${O}/>`;
    case 'sheet':
      return `<rect x="8" y="28" width="48" height="16" rx="6" fill="${a}" ${O}/>${l.c2 ? `<rect x="12" y="24" width="40" height="8" rx="4" fill="${b}" ${O}/>` : ''}`;
    case 'rings':
      return `<circle cx="22" cy="34" r="11" fill="none" stroke="${a}" stroke-width="8"/><circle cx="42" cy="34" r="11" fill="none" stroke="${a}" stroke-width="8"/><circle cx="22" cy="34" r="11" fill="none" ${O}/><circle cx="42" cy="34" r="11" fill="none" ${O}/>`;
    case 'slices':
      return `<path d="M10 40 a12 12 0 0 1 24 0z" fill="${a}" ${O}/><path d="M14 40 a8 8 0 0 1 16 0z" fill="${b}"/><path d="M30 44 a12 12 0 0 1 24 0z" fill="${a}" ${O}/><path d="M34 44 a8 8 0 0 1 16 0z" fill="${b}"/>`;
    case 'cubes':
      return [[14, 34], [30, 38], [44, 32], [22, 22], [38, 20]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="12" height="12" rx="3" fill="${i % 2 ? b : a}" ${O}/>`).join('');
    case 'bar':
      return `<rect x="10" y="20" width="44" height="28" rx="4" fill="${a}" ${O}/><path d="M25 20 v28 M39 20 v28 M10 34 h44" stroke="${b}" stroke-width="3"/>`;
    case 'sticks': {
      const n = l.n ?? 3;
      return Array.from({ length: n }, (_, i) => `<rect x="${14 + i * (36 / n)}" y="14" width="${30 / n}" height="38" rx="${15 / n}" fill="${i % 2 ? b : a}" ${O}/>`).join('');
    }
    case 'layers':
      return `<rect x="10" y="20" width="44" height="10" rx="3" fill="${a}" ${O}/><rect x="10" y="30" width="44" height="10" rx="3" fill="${c}" ${O}/><rect x="10" y="40" width="44" height="10" rx="3" fill="${b}" ${O}/>`;
    case 'charred':
      return `<path d="M12 44 q4 -16 14 -14 q4 -10 14 -4 q12 -2 12 18z" fill="${a}" ${O}/><path d="M26 18 q2 -6 0 -10 M36 16 q3 -5 0 -9" fill="none" stroke="#999" stroke-width="3" stroke-linecap="round"/>`;
  }
}

export function foodSvg(food: string): string | null {
  const l = FOOD_LOOK[food];
  return l ? shapeSvg(l) : null;
}

/** Recipe icon: the main part sitting on a plate, with a small topping badge. */
export function recipeSvg(parts: string[]): string {
  const main = parts[0];
  const top = parts[1];
  const mainSvg = foodSvg(main) ?? '';
  const topSvg = top ? (foodSvg(top) ?? '') : '';
  return `<ellipse cx="32" cy="52" rx="28" ry="7" fill="#fff" ${O}/><g transform="translate(6 2) scale(0.82)">${mainSvg}</g>${topSvg ? `<g transform="translate(34 0) scale(0.45)">${topSvg}</g>` : ''}`;
}
