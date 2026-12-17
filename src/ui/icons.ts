// Hand-made SVG icons for foods, recipes and tools. Original artwork, inline strings.
import { RECIPES } from '../game/data';
import { FOOD_LOOK } from '../render/foodLook';
import { foodSvg, recipeSvg } from './foodIcons';
const S = (body: string, vb = '0 0 64 64') =>
  `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;

const OUT = 'stroke="#3a2b3f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

const sponge = (y = 30) =>
  `<rect x="10" y="${y}" width="44" height="18" rx="6" fill="#f2c46d" ${OUT}/><rect x="12" y="${y + 12}" width="40" height="4" rx="2" fill="#d99a3f"/>`;
const cream = (y = 22) =>
  `<path d="M10 ${y + 10} q4 -8 8 0 q4 -8 8 0 q4 -8 8 0 q4 -8 8 0 q4 -8 10 0 v4 h-42z" fill="#fffbf2" ${OUT}/>`;
const berry = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -8 C9 -8 9 4 0 10 C-9 4 -9 -8 0 -8z" fill="#e8304a" ${OUT}/><path d="M-5 -9 L0 -5 L5 -9 L0 -12z" fill="#4caf50"/><circle cx="-2" cy="-1" r="1" fill="#ffd9de"/><circle cx="2" cy="3" r="1" fill="#ffd9de"/></g>`;

export const ICONS: Record<string, string> = {
  flour: S(`<path d="M16 18 q16 -8 32 0 l4 34 q-20 6 -40 0z" fill="#f3ead8" ${OUT}/><rect x="15" y="32" width="34" height="8" fill="#6aa9e9"/><path d="M24 14 q8 -6 16 0" fill="none" ${OUT}/>`),
  flour_sifted: S(`<ellipse cx="32" cy="48" rx="24" ry="7" fill="#d9e8f5" ${OUT}/><path d="M12 46 Q32 8 52 46z" fill="#fff" ${OUT}/><circle cx="22" cy="20" r="2" fill="#fff"/><circle cx="44" cy="16" r="2" fill="#fff"/>`),
  egg: S(`<ellipse cx="26" cy="36" rx="13" ry="17" fill="#fff6e6" ${OUT}/><ellipse cx="42" cy="38" rx="12" ry="15" fill="#f8e3c4" ${OUT}/>`),
  strawberry: S(berry(32, 34, 2.2)),
  strawberry_sliced: S(`<path d="M10 40 a12 12 0 0 1 24 0z" fill="#e8304a" ${OUT}/><path d="M14 40 a8 8 0 0 1 16 0z" fill="#ffb3c0"/><path d="M30 44 a12 12 0 0 1 24 0z" fill="#e8304a" ${OUT}/><path d="M34 44 a8 8 0 0 1 16 0z" fill="#ffb3c0"/>`),
  cream: S(`<path d="M18 22 L32 10 L46 22 V54 H18z" fill="#fff" ${OUT}/><path d="M18 22 L32 10 L46 22z" fill="#5aa9e6" ${OUT}/><rect x="18" y="32" width="28" height="9" fill="#5aa9e6"/>`),
  cream_whipped: S(`<path d="M14 50 h36 l-4 -10 h-28z" fill="#fffbf2" ${OUT}/><path d="M18 40 h28 l-5 -10 h-18z" fill="#fffbf2" ${OUT}/><path d="M23 30 h18 l-9 -16z" fill="#fffbf2" ${OUT}/>`),
  batter: S(`<path d="M8 28 h48 l-6 22 h-36z" fill="#c9d3dc" ${OUT}/><ellipse cx="32" cy="28" rx="24" ry="6" fill="#f7dc94" ${OUT}/>`),
  sponge: S(sponge(26)),
  charred: S(`<path d="M12 44 q4 -16 14 -14 q4 -10 14 -4 q12 -2 12 18z" fill="#2f2a28" ${OUT}/><path d="M26 18 q2 -6 0 -10 M36 16 q3 -5 0 -9" fill="none" stroke="#999" stroke-width="3" stroke-linecap="round"/>`),
  plate: S(`<ellipse cx="32" cy="40" rx="26" ry="10" fill="#fff" ${OUT}/><ellipse cx="32" cy="38" rx="16" ry="5" fill="#eef3f8"/>`),
  tin: S(`<path d="M10 28 h44 v14 q-22 8 -44 0z" fill="#aab4be" ${OUT}/><ellipse cx="32" cy="28" rx="22" ry="6" fill="#c9d3dc" ${OUT}/>`),
  // recipes
  strawberry_cake: S(`<ellipse cx="32" cy="52" rx="28" ry="7" fill="#fff" ${OUT}/>${sponge(30)}${cream(20)}${berry(22, 20, 0.9)}${berry(32, 16, 1.1)}${berry(42, 20, 0.9)}`),
  cream_cake: S(`<ellipse cx="32" cy="52" rx="28" ry="7" fill="#fff" ${OUT}/>${sponge(30)}${cream(20)}<circle cx="32" cy="18" r="4" fill="#fffbf2" ${OUT}/>`),
  // tools
  t_sifter: S(`<circle cx="28" cy="32" r="18" fill="#dfe7ee" ${OUT}/><path d="M16 26 h24 M14 32 h28 M16 38 h24" stroke="#aab" stroke-width="2"/><rect x="44" y="29" width="16" height="6" rx="3" fill="#c98b54" ${OUT}/>`),
  t_board: S(`<rect x="8" y="22" width="40" height="28" rx="6" fill="#e3b67a" ${OUT}/><path d="M30 14 l24 24 l-6 2 l-22 -20z" fill="#c9d3dc" ${OUT}/>`),
  t_mixer: S(`<rect x="14" y="48" width="36" height="8" rx="3" fill="#7bdcb5" ${OUT}/><rect x="40" y="14" width="10" height="36" rx="4" fill="#7bdcb5" ${OUT}/><rect x="16" y="10" width="34" height="12" rx="6" fill="#7bdcb5" ${OUT}/><path d="M16 30 h26 l-4 16 h-18z" fill="#c9d3dc" ${OUT}/>`),
  t_oven: S(`<rect x="8" y="10" width="48" height="46" rx="8" fill="#e76f51" ${OUT}/><rect x="16" y="26" width="32" height="20" rx="4" fill="#ff9e40" ${OUT}/><circle cx="20" cy="17" r="3" fill="#fff3dc"/><circle cx="30" cy="17" r="3" fill="#fff3dc"/>`),
  t_plate: S(`<ellipse cx="32" cy="40" rx="26" ry="10" fill="#fff" ${OUT}/><path d="M32 8 v18 M24 18 l8 8 l8 -8" stroke="#3a2b3f" stroke-width="4" fill="none" stroke-linecap="round"/>`),
  t_serve: S(`<path d="M14 44 a18 18 0 0 1 36 0z" fill="#ffcf33" ${OUT}/><rect x="10" y="44" width="44" height="6" rx="3" fill="#8a97a3" ${OUT}/><circle cx="32" cy="22" r="3" fill="#8a97a3"/>`),
  coin: S(`<circle cx="32" cy="32" r="24" fill="#ffcf33" ${OUT}/><circle cx="32" cy="32" r="16" fill="#ffe27a"/><path d="M32 22 v20 M26 26 h10 a4 4 0 0 1 0 8 h-8 a4 4 0 0 0 0 8 h10" stroke="#c98b00" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  clock: S(`<circle cx="32" cy="34" r="22" fill="#fff" ${OUT}/><path d="M32 20 v14 l9 6" stroke="#3a2b3f" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="26" y="6" width="12" height="6" rx="2" fill="#e76f51" ${OUT}/>`),
  star: S(`<path d="M32 6 l8 17 l18 2 l-13 12 l4 18 l-17 -9 l-17 9 l4 -18 l-13 -12 l18 -2z" fill="#ffcf33" ${OUT}/>`),
  starEmpty: S(`<path d="M32 6 l8 17 l18 2 l-13 12 l4 18 l-17 -9 l-17 9 l4 -18 l-13 -12 l18 -2z" fill="#e9dccb" ${OUT}/>`),
  fire: S(`<path d="M32 6 q14 16 12 30 q8 -4 8 -12 q8 20 -6 32 q-14 8 -28 0 q-14 -12 -4 -30 q2 8 8 10 q-4 -18 10 -30z" fill="#ff7b00" ${OUT}/><path d="M32 36 q8 8 4 16 q-4 4 -8 0 q-4 -8 4 -16z" fill="#ffd000"/>`),
};

// tools added in M2
Object.assign(ICONS, {
  t_roller: S(`<rect x="8" y="40" width="48" height="10" rx="4" fill="#f4e3c1" ${OUT}/><rect x="14" y="22" width="36" height="12" rx="6" fill="#c98b54" ${OUT}/><path d="M6 28 h8 M50 28 h8" stroke="#8d5a34" stroke-width="5" stroke-linecap="round"/>`),
  t_turntable: S(`<ellipse cx="32" cy="26" rx="24" ry="7" fill="#fff" ${OUT}/><path d="M28 32 h8 l4 18 h-16z" fill="#c9d3dc" ${OUT}/><path d="M18 14 a16 8 0 0 1 28 0" fill="none" stroke="#ff8fab" stroke-width="3" stroke-dasharray="4 4"/>`),
  t_pizzaOven: S(`<path d="M8 52 V36 a24 24 0 0 1 48 0 V52z" fill="#c1440e" ${OUT}/><path d="M22 52 V42 a10 10 0 0 1 20 0 V52z" fill="#ff6d00" ${OUT}/>`),
  t_stove: S(`<rect x="8" y="30" width="48" height="24" rx="5" fill="#495057" ${OUT}/><ellipse cx="32" cy="30" rx="16" ry="5" fill="#3a86ff" ${OUT}/><path d="M24 20 q2 -6 0 -10 M32 22 q2 -6 0 -12 M40 20 q2 -6 0 -10" fill="none" stroke="#aaa" stroke-width="3" stroke-linecap="round"/>`),
  t_fryer: S(`<path d="M8 26 h48 l-4 26 h-40z" fill="#6c757d" ${OUT}/><ellipse cx="32" cy="26" rx="24" ry="6" fill="#ffd166" ${OUT}/><circle cx="24" cy="25" r="3" fill="#fff3b0"/><circle cx="38" cy="27" r="2" fill="#fff3b0"/><path d="M44 12 a8 8 0 1 1 -6 -2" fill="none" stroke="#3a2b3f" stroke-width="3"/><path d="M38 6 l0 6 l6 0" fill="none" stroke="#3a2b3f" stroke-width="3"/>`),
  t_fridge: S(`<rect x="14" y="8" width="36" height="50" rx="6" fill="#f8f9fa" ${OUT}/><path d="M14 26 h36" ${OUT}/><rect x="40" y="14" width="4" height="8" rx="2" fill="#8a97a3"/><rect x="40" y="32" width="4" height="12" rx="2" fill="#8a97a3"/>`),
  t_freezer: S(`<rect x="14" y="8" width="36" height="50" rx="6" fill="#a2d2ff" ${OUT}/><path d="M32 18 v26 M21 24 l22 14 M43 24 l-22 14" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`),
  t_coffee: S(`<rect x="12" y="8" width="40" height="24" rx="5" fill="#d62828" ${OUT}/><rect x="22" y="38" width="20" height="16" rx="3" fill="#fff" ${OUT}/><path d="M32 32 v6" stroke="#3b2416" stroke-width="3"/><path d="M42 42 a5 5 0 0 1 0 8" fill="none" ${OUT}/>`),
  t_torch: S(`<rect x="12" y="30" width="16" height="24" rx="5" fill="#3a86ff" ${OUT}/><rect x="10" y="22" width="22" height="10" rx="3" fill="#22223b" ${OUT}/><path d="M32 26 h10" ${OUT}/><path d="M44 26 q10 -8 14 0 q-4 8 -14 0z" fill="#ff7b00" ${OUT}/>`),
  t_piping: S(`<path d="M10 16 l34 12 l-34 12z" fill="#ffe5ec" ${OUT}/><path d="M44 28 l10 0" stroke="#8a97a3" stroke-width="6" stroke-linecap="round"/><path d="M50 40 q4 4 0 8 q-4 4 0 8" fill="none" stroke="#ffb3c6" stroke-width="4"/>`),
  t_combine: S(`<path d="M10 40 h44 l-4 12 h-36z" fill="#cdeffd" ${OUT}/><path d="M22 16 v18 M42 16 v18 M16 28 l6 6 l6 -6 M36 28 l6 6 l6 -6" fill="none" ${OUT}/>`),
  cup: S(`<path d="M16 22 h28 l-4 30 h-20z" fill="#fff" ${OUT}/><path d="M44 28 a7 7 0 0 1 0 14" fill="none" ${OUT}/>`),
  tray: S(`<rect x="6" y="34" width="52" height="10" rx="4" fill="#aab4be" ${OUT}/>`),
  pot: S(`<path d="M12 26 h40 v20 a8 8 0 0 1 -8 8 h-24 a8 8 0 0 1 -8 -8z" fill="#5c677d" ${OUT}/><path d="M6 28 h6 M52 28 h6" ${OUT}/>`),
  peel: S(`<circle cx="26" cy="32" r="18" fill="#d4a373" ${OUT}/><rect x="42" y="28" width="18" height="8" rx="3" fill="#bc8a5f" ${OUT}/>`),
  dish: S(`<rect x="8" y="26" width="48" height="22" rx="6" fill="#cdeffd" ${OUT}/>`),
});

for (const f of Object.keys(FOOD_LOOK)) if (!ICONS[f]) ICONS[f] = S(foodSvg(f)!);
for (const [id, r] of Object.entries(RECIPES)) if (!ICONS[id]) ICONS[id] = S(recipeSvg(r.parts.map((p) => (Array.isArray(p) ? (p.find(Boolean) ?? '') : p)).filter(Boolean)));

/** Icon for a station/tool id used in recipe chains. */
export const toolIcon = (id: string): string => (ICONS[`t_${id}`] ? `t_${id}` : 't_plate');

export const icon = (name: string, cls = 'icon'): string =>
  `<span class="${cls}">${ICONS[name] ?? ICONS.charred}</span>`;
