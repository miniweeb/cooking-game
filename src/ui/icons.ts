// Hand-made SVG icons for foods, recipes and tools. Original artwork, inline strings.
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

export const icon = (name: string, cls = 'icon'): string =>
  `<span class="${cls}">${ICONS[name] ?? ICONS.charred}</span>`;
