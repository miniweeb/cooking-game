// Character portraits for story scenes and menus: hand-built SVG in a dress-up-game style.
// One face rig (layered eyes with lashes, iris gradient and highlights, tapered brows, lips,
// blush hatching, hair shadow on the forehead) plus per-character hair, clothes and accessories.
// Colours of shirt / apron / accent / hair come from the equipped outfit, so shop skins recolour it.
export type Emotion = 'neutral' | 'happy' | 'angry' | 'sad' | 'shock' | 'smug' | 'tired' | 'tender';
export const EMOTIONS: Emotion[] = ['neutral', 'happy', 'angry', 'sad', 'shock', 'smug', 'tired', 'tender'];

export interface PortraitSkin {
  look: { shirt?: string; apron?: string; accent?: string; hair?: string };
  hat?: string;
}

const INK = '#2b1d2f';

// ------------------------------------------------------------------ colour helpers
function rgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  const n = parseInt(h.slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: string, b: string, k: number): string {
  const x = rgb(a);
  const y = rgb(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('');
}
export const shade = (c: string, k: number): string => mix(c, '#24142a', k);
export const tint = (c: string, k: number): string => mix(c, '#ffffff', k);

/** Colours one portrait is drawn with (base look + outfit overrides). */
interface Pal {
  skin: string;
  hair: string;
  shirt: string;
  apron: string;
  accent: string;
  iris: string;
  lip: string;
  /** unique id suffix for gradients / clips / patterns in this SVG */
  u: number;
}

interface Look {
  skin: string;
  hair: string;
  shirt: string;
  apron: string;
  accent: string;
  iris: string;
  lip: string;
  /** behind the head: back hair, buns, cap bill */
  back: (c: Pal) => string;
  /** clothes over the shoulders */
  body: (c: Pal) => string;
  /** between the body and the face (ponytail over the shoulder, khăn rằn…) */
  mid?: (c: Pal) => string;
  /** outline of the fringe, used both for the hair and for its shadow on the forehead */
  fringe: string;
  /** over the face: side locks, strands, shine, accessories */
  front: (c: Pal) => string;
  /** extra face details (freckles, wrinkles, glasses, smudges) */
  face?: (c: Pal, e: Emotion) => string;
  /** eye style */
  lash?: 'long' | 'short' | 'soft';
  irisR?: number;
  brow?: number;
}

const ln = (c: string, w = 2.6) => `stroke="${shade(c, 0.5)}" stroke-width="${w}" stroke-linejoin="round"`;
const hairFill = (c: Pal) => `url(#hg${c.u})`;
/** anime-style "shine ring" across the hair */
const shine = (c: Pal, d: string, w = 6) => `<path d="${d}" stroke="${tint(c.hair, 0.55)}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-dasharray="16 6 9 6" opacity=".7"/>`;
const strands = (c: Pal, ds: string[], w = 1.8) => ds.map((d) => `<path d="${d}" stroke="${shade(c.hair, 0.35)}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`).join('');
const stitch = (c: string, d: string) => `<path d="${d}" stroke="${shade(c, 0.3)}" stroke-width="1.4" fill="none" stroke-dasharray="3 3"/>`;

/** shoulders / torso silhouette shared by everyone */
const TORSO = 'M14 240 Q18 206 60 197 L84 192 Q100 199 116 192 L140 197 Q182 206 186 240Z';
const FACE = 'M42 110 Q42 52 100 50 Q158 52 158 110 Q158 146 137 166 Q119 182 100 183 Q81 182 63 166 Q42 146 42 110Z';

// ------------------------------------------------------------------ characters
const LOOKS: Record<string, Look> = {
  may: {
    skin: '#f7cfaa',
    hair: '#3d2723',
    shirt: '#ff7a6b',
    apron: '#fffaf0',
    accent: '#ff4f6d',
    iris: '#7a4630',
    lip: '#e0707e',
    lash: 'long',
    back: (c) => `
      <path d="M36 124 Q30 44 100 36 Q170 44 164 124Z" fill="${hairFill(c)}" ${ln(c.hair)}/>
      <circle cx="100" cy="24" r="23" fill="${hairFill(c)}" ${ln(c.hair)}/>
      ${strands(c, ['M84 14 Q96 6 112 12', 'M80 26 Q98 34 118 26', 'M114 6 Q128 0 132 10'])}
      <path d="M118 8 Q132 -6 140 6" stroke="${c.hair}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <ellipse cx="100" cy="44" rx="28" ry="9" fill="${c.accent}" ${ln(c.accent, 2.2)}/>
      ${[0, 1, 2, 3, 4].map((i) => `<circle cx="${78 + i * 11}" cy="${44 + (i % 2 ? 3 : -2)}" r="5" fill="${tint(c.accent, 0.25)}" ${ln(c.accent, 1.6)}/>`).join('')}`,
    body: (c) => `
      <defs><pattern id="st${c.u}" width="200" height="11" patternUnits="userSpaceOnUse"><rect width="200" height="11" fill="${c.shirt}"/><rect y="7" width="200" height="4" fill="${tint(c.shirt, 0.7)}"/></pattern></defs>
      <path d="${TORSO}" fill="url(#st${c.u})" ${ln(c.shirt)}/>
      <path d="M40 240 Q44 220 52 206" stroke="${shade(c.shirt, 0.25)}" stroke-width="2" fill="none"/><path d="M160 240 Q156 220 148 206" stroke="${shade(c.shirt, 0.25)}" stroke-width="2" fill="none"/>
      <path d="M76 195 Q88 212 100 199 Q112 212 124 195 Q112 190 100 196 Q88 190 76 195Z" fill="#fff" ${ln('#e8dcd0', 2)}/>
      <path d="M62 240 L68 214 Q100 207 132 214 L138 240Z" fill="${c.apron}" ${ln(c.apron)}/>
      <path d="M70 215 L58 199" stroke="${c.apron}" stroke-width="7" stroke-linecap="round"/><path d="M130 215 L142 199" stroke="${c.apron}" stroke-width="7" stroke-linecap="round"/>
      ${stitch(c.apron, 'M70 218 Q100 212 130 218')}
      <rect x="86" y="222" width="28" height="18" rx="4" fill="${shade(c.apron, 0.06)}" ${ln(c.apron, 1.8)}/>${stitch(c.apron, 'M89 226 L111 226')}
      <path d="M93 232 q0 -5 5 -5 q2 -4 7 -2 q5 0 4 5 q3 2 0 4 h-14 q-3 -1 -2 -2z" fill="${c.accent}" opacity=".85"/>`,
    fringe:
      'M40 120 Q36 60 70 46 Q100 36 132 46 Q164 60 160 120 Q156 98 146 84 L141 102 Q133 82 118 72 L115 94 Q104 76 92 72 Q84 88 68 97 L72 80 Q56 92 50 110 Z',
    front: (c) => `
      <path d="M44 100 Q34 140 40 176 Q46 166 52 152 Q48 128 54 110Z" fill="${hairFill(c)}" ${ln(c.hair, 2.2)}/>
      <path d="M156 100 Q166 140 160 176 Q154 166 148 152 Q152 128 146 110Z" fill="${hairFill(c)}" ${ln(c.hair, 2.2)}/>
      ${strands(c, ['M72 52 Q88 60 92 72', 'M122 48 Q130 60 132 76', 'M100 40 Q106 56 104 74', 'M46 120 Q42 146 44 166', 'M154 120 Q158 146 156 166'])}
      ${shine(c, 'M62 66 Q100 46 138 62')}
      <circle cx="41" cy="140" r="3.4" fill="#fff" stroke="${INK}" stroke-width="1.5"/><circle cx="159" cy="140" r="3.4" fill="#fff" stroke="${INK}" stroke-width="1.5"/>`,
  },

  khoi: {
    skin: '#e3ae86',
    hair: '#201b26',
    shirt: '#ffd166',
    apron: '#2ec4b6',
    accent: '#118ab2',
    iris: '#3e2b22',
    lip: '#c9776f',
    lash: 'short',
    irisR: 10,
    brow: 5.5,
    back: (c) => `
      <path d="M38 118 Q34 46 100 40 Q166 46 162 118Z" fill="${hairFill(c)}" ${ln(c.hair)}/>
      <path d="M62 44 Q100 18 138 44 L132 30 Q100 10 68 30Z" fill="${shade(c.accent, 0.25)}" ${ln(c.accent, 2.2)}/>`,
    body: (c) => `
      <path d="${TORSO}" fill="${c.shirt}" ${ln(c.shirt)}/>
      <path d="M84 192 Q100 206 116 192" stroke="${shade(c.shirt, 0.25)}" stroke-width="4" fill="none"/>
      <circle cx="100" cy="224" r="13" fill="${tint(c.accent, 0.15)}" ${ln(c.accent, 2)}/>
      <circle cx="100" cy="224" r="8" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="3 2.2"/><circle cx="100" cy="224" r="3" fill="#fff"/>
      <path d="M16 240 Q20 206 60 197 L80 194 L94 240Z" fill="${c.apron}" ${ln(c.apron)}/>
      <path d="M184 240 Q180 206 140 197 L120 194 L106 240Z" fill="${c.apron}" ${ln(c.apron)}/>
      <path d="M80 194 L68 214 L90 224Z" fill="${shade(c.apron, 0.15)}" ${ln(c.apron, 2)}/><path d="M120 194 L132 214 L110 224Z" fill="${shade(c.apron, 0.15)}" ${ln(c.apron, 2)}/>
      ${stitch(c.apron, 'M84 200 L96 238')}${stitch(c.apron, 'M116 200 L104 238')}
      <rect x="132" y="214" width="22" height="18" rx="3" fill="${shade(c.apron, 0.08)}" ${ln(c.apron, 1.8)}/><circle cx="143" cy="218" r="2" fill="#fff"/>
      <path d="M138 212 L138 202" stroke="#e63946" stroke-width="3" stroke-linecap="round"/>`,
    fringe: 'M 42 103 Q 40 85 46 77 Q 58 85 62 101 Q 66 85 78 77 Q 90 87 92 99 Q 98 83 110 77 Q 120 87 118 99 Q 128 83 140 79 Q 146 89 146 101 Q 152 87 154 81 Q 160 89 158 103 Q 150 89 100 87 Q 50 89 42 103Z',
    front: (c) => `
      <path d="M42 112 L46 136 L52 118Z" fill="${c.hair}"/><path d="M158 112 L154 136 L148 118Z" fill="${c.hair}"/>
      <path d="M38 94 Q38 32 100 30 Q162 32 162 94 Q132 78 100 78 Q68 78 38 94Z" fill="url(#cg${c.u})" ${ln(c.accent)}/>
      <defs><linearGradient id="cg${c.u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tint(c.accent, 0.25)}"/><stop offset="1" stop-color="${shade(c.accent, 0.15)}"/></linearGradient></defs>
      <path d="M100 30 L100 78 M100 30 Q68 46 60 84 M100 30 Q132 46 140 84" stroke="${shade(c.accent, 0.35)}" stroke-width="1.8" fill="none"/>
      <path d="M78 82 Q100 62 122 82 Z" fill="${c.hair}"/><path d="M84 82 L90 72 L96 82 L102 70 L108 82 L114 74 L118 82" fill="${c.hair}" stroke="${shade(c.hair, 0.3)}" stroke-width="1"/>
      <path d="M78 82 Q100 62 122 82" stroke="${shade(c.accent, 0.4)}" stroke-width="3" fill="none"/>
      <rect x="92" y="66" width="16" height="6" rx="2" fill="#f1f1f1" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="100" cy="30" r="5" fill="${tint(c.accent, 0.4)}" ${ln(c.accent, 1.8)}/>
      <path d="M58 52 Q76 40 92 38" stroke="#fff" stroke-width="5" opacity=".35" fill="none" stroke-linecap="round"/>`,
    face: () => `<path d="M134 152 q7 -5 15 0" stroke="#5c4b51" stroke-width="3" opacity=".35" fill="none" stroke-linecap="round"/><path d="M138 158 q5 -2 9 1" stroke="#5c4b51" stroke-width="2" opacity=".3" fill="none" stroke-linecap="round"/>`,
  },

  vy: {
    skin: '#f9d6b8',
    hair: '#7b2d26',
    shirt: '#f4a3b8',
    apron: '#ffffff',
    accent: '#d4af37',
    iris: '#8a5634',
    lip: '#e27b8b',
    lash: 'soft',
    back: (c) => `<path d="M34 130 Q26 48 100 38 Q174 48 166 130 L168 186 Q150 176 148 142 L52 142 Q50 176 32 186Z" fill="${hairFill(c)}" ${ln(c.hair)}/>`,
    body: (c) => `
      <path d="${TORSO}" fill="${c.shirt}" ${ln(c.shirt)}/>
      <path d="M44 240 Q46 220 54 208" stroke="${shade(c.shirt, 0.2)}" stroke-width="2" fill="none"/>
      <path d="M62 240 L66 212 Q100 204 134 212 L138 240Z" fill="${c.apron}" ${ln('#e5ddd6')}/>
      ${Array.from({ length: 7 }, (_, i) => `<path d="M${66 + i * 10} 212 q5 -7 10 0" fill="${c.apron}" ${ln('#e5ddd6', 1.6)}/>`).join('')}
      <path d="M100 232 q-6 -7 -1 -10 q3 -2 5 2 q2 -4 5 -2 q5 3 -1 10 l-4 4z" fill="${tint(c.shirt, 0.2)}" ${ln(c.shirt, 1.4)}/>
      <path d="M74 195 Q84 214 100 200 Q86 190 74 195Z" fill="#fff" ${ln('#e5ddd6', 2)}/><path d="M126 195 Q116 214 100 200 Q114 190 126 195Z" fill="#fff" ${ln('#e5ddd6', 2)}/>
      <path d="M84 194 Q100 210 116 194" stroke="${c.accent}" stroke-width="1.4" fill="none"/><circle cx="100" cy="204" r="2.6" fill="${c.accent}"/>`,
    mid: (c) => `
      <path d="M146 132 Q180 150 174 198 Q170 224 150 238 Q160 214 158 196 Q154 174 138 158Z" fill="${hairFill(c)}" ${ln(c.hair)}/>
      ${strands(c, ['M152 150 Q168 172 162 206', 'M146 166 Q158 190 154 220'])}
      <ellipse cx="148" cy="142" rx="8" ry="6" fill="${c.accent}" ${ln(c.accent, 1.8)}/>`,
    fringe: 'M40 122 Q34 58 80 44 Q120 36 150 56 Q166 74 160 122 Q152 92 130 78 Q120 92 104 98 Q110 82 106 72 Q92 88 74 94 Q82 78 80 62 Q60 76 54 102 Q46 108 40 122Z',
    front: (c) => `
      <path d="M44 104 Q36 144 44 176 Q50 160 54 146 Q50 126 56 112Z" fill="${hairFill(c)}" ${ln(c.hair, 2.2)}/>
      ${strands(c, ['M82 48 Q96 64 98 82', 'M110 44 Q126 58 128 78', 'M60 70 Q58 86 62 96'])}
      ${shine(c, 'M64 64 Q102 44 142 64')}
      <rect x="138" y="76" width="18" height="5" rx="2.5" fill="${c.accent}" transform="rotate(-24 147 78)" ${ln(c.accent, 1.4)}/>
      <rect x="140" y="85" width="16" height="5" rx="2.5" fill="${tint(c.accent, 0.3)}" transform="rotate(-24 148 87)" ${ln(c.accent, 1.4)}/>`,
  },

  teo: {
    skin: '#f6c9a0',
    hair: '#7a4a2a',
    shirt: '#8ac926',
    apron: '#4f7cac',
    accent: '#ff9f1c',
    iris: '#5a3a22',
    lip: '#d77a6c',
    lash: 'short',
    irisR: 11,
    back: (c) => `<path d="M38 116 Q34 46 100 40 Q166 46 162 116Z" fill="${hairFill(c)}" ${ln(c.hair)}/>
      <path d="M104 44 Q112 14 132 20 Q118 26 112 44Z" fill="${hairFill(c)}" ${ln(c.hair, 2)}/>`,
    body: (c) => `
      <path d="${TORSO}" fill="${c.shirt}" ${ln(c.shirt)}/>
      ${[[46, 214], [150, 220], [128, 236], [60, 236]].map(([x, y]) => `<path d="M${x} ${y} q8 -10 16 0 q-8 6 -16 0z" fill="${tint(c.shirt, 0.45)}"/><path d="M${x} ${y} l14 -2" stroke="${shade(c.shirt, 0.3)}" stroke-width="1.2"/>`).join('')}
      <path d="M84 192 Q100 204 116 192" stroke="#fff3dc" stroke-width="5" fill="none"/>
      <path d="M68 240 L72 226 L128 226 L132 240Z" fill="${c.apron}" ${ln(c.apron)}/>
      <path d="M74 228 L66 198" stroke="${c.apron}" stroke-width="11" stroke-linecap="round"/><path d="M126 228 L134 198" stroke="${c.apron}" stroke-width="11" stroke-linecap="round"/>
      ${stitch(c.apron, 'M70 202 L77 226')}${stitch(c.apron, 'M130 202 L123 226')}
      <circle cx="73" cy="224" r="4.5" fill="#ffd166" stroke="${INK}" stroke-width="1.5"/><circle cx="127" cy="224" r="4.5" fill="#ffd166" stroke="${INK}" stroke-width="1.5"/>`,
    fringe: 'M38 112 Q36 48 100 42 Q164 48 162 112 Q158 100 154 94 L148 100 L142 92 L134 98 L126 90 L118 97 L110 89 L100 96 L90 89 L82 97 L74 90 L66 98 L58 92 L52 100 L46 94 Q40 100 38 112Z',
    front: (c) => `
      <path d="M40 82 Q100 60 160 82 L161 95 Q100 74 39 95Z" fill="${c.accent}" ${ln(c.accent, 2.2)}/>
      <path d="M40 89 Q100 67 160 89" stroke="#fff" stroke-width="2.4" fill="none" opacity=".8"/>
      ${strands(c, ['M70 50 Q76 60 74 70', 'M128 50 Q124 60 126 70'])}
      ${shine(c, 'M64 58 Q100 44 136 58', 5)}`,
    face: () => `
      <g fill="#c47a4a" opacity=".75">${[[62, 146], [70, 151], [66, 140], [130, 151], [138, 146], [134, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.1"/>`).join('')}</g>
      <g transform="rotate(-18 100 134)"><rect x="88" y="129" width="24" height="10" rx="5" fill="#ffe0b3" stroke="#c9a27a" stroke-width="1.6"/><rect x="96" y="129" width="8" height="10" fill="#f7cc90"/><circle cx="92" cy="134" r=".9" fill="#c9a27a"/><circle cx="108" cy="134" r=".9" fill="#c9a27a"/></g>`,
  },

  suong: {
    skin: '#f3d0b2',
    hair: '#d9d4dc',
    shirt: '#a8c9a0',
    apron: '#fff3dc',
    accent: '#3aa17e',
    iris: '#6b5040',
    lip: '#c98480',
    lash: 'soft',
    irisR: 9,
    brow: 3.5,
    back: (c) => `
      <path d="M58 30 L144 50" stroke="${c.accent}" stroke-width="4.5" stroke-linecap="round"/>
      <ellipse cx="100" cy="38" rx="26" ry="18" fill="${hairFill(c)}" ${ln(c.hair)}/>
      ${strands(c, ['M80 34 Q100 26 120 34', 'M82 44 Q100 50 118 42'])}
      <circle cx="58" cy="30" r="4.5" fill="${tint(c.accent, 0.3)}" ${ln(c.accent, 1.6)}/><circle cx="144" cy="50" r="3.5" fill="${tint(c.accent, 0.3)}" ${ln(c.accent, 1.6)}/>
      <path d="M40 118 Q34 52 100 44 Q166 52 160 118Z" fill="${hairFill(c)}" ${ln(c.hair)}/>`,
    body: (c) => `
      <path d="${TORSO}" fill="${c.shirt}" ${ln(c.shirt)}/>
      <path d="M80 194 Q100 214 120 194" fill="none" ${ln(c.shirt, 2.4)}/>
      ${[214, 228].map((y) => `<circle cx="100" cy="${y}" r="3" fill="${tint(c.shirt, 0.6)}" ${ln(c.shirt, 1.4)}/>`).join('')}
      <path d="M100 206 L100 240" stroke="${shade(c.shirt, 0.25)}" stroke-width="1.8"/>
      <path d="M48 240 Q50 222 58 210" stroke="${shade(c.shirt, 0.2)}" stroke-width="2" fill="none"/><path d="M152 240 Q150 222 142 210" stroke="${shade(c.shirt, 0.2)}" stroke-width="2" fill="none"/>`,
    mid: (c) => `
      <defs><pattern id="kr${c.u}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#fdf8ef"/><rect width="5" height="5" fill="#2f2a35"/><rect x="5" y="5" width="5" height="5" fill="#2f2a35"/></pattern></defs>
      <path d="M56 198 Q100 226 144 198 L152 210 Q100 242 48 210Z" fill="url(#kr${c.u})" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M130 214 L142 238 L150 236 L140 212Z" fill="url(#kr${c.u})" stroke="${INK}" stroke-width="2"/>
      <path d="M86 198 Q100 208 114 198" stroke="${c.accent}" stroke-width="1.4" fill="none"/><ellipse cx="100" cy="207" rx="3" ry="4" fill="${c.accent}" ${ln(c.accent, 1.2)}/>`,
    fringe: 'M40 118 Q36 60 100 50 Q164 60 160 118 Q154 86 134 72 Q114 64 100 68 Q86 64 66 72 Q46 86 40 118Z',
    front: (c) => `
      ${strands(c, ['M100 52 Q92 60 70 72', 'M100 52 Q108 60 130 72', 'M52 84 Q46 100 44 116', 'M148 84 Q154 100 156 116'], 1.6)}
      ${shine(c, 'M62 72 Q100 52 138 72', 5)}`,
    face: () => `
      <g stroke="#c99a7a" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".75">
        <path d="M50 120 l-7 -3 M50 125 l-8 1"/><path d="M150 120 l7 -3 M150 125 l8 1"/>
        <path d="M78 146 Q74 158 82 168"/><path d="M122 146 Q126 158 118 168"/><path d="M82 92 Q100 88 118 92"/></g>
      <g stroke="#b8902f" stroke-width="2.6" fill="rgba(255,255,255,.18)"><circle cx="74" cy="124" r="19"/><circle cx="126" cy="124" r="19"/></g>
      <path d="M93 122 Q100 117 107 122" stroke="#b8902f" stroke-width="2.6" fill="none"/><path d="M55 120 L44 116 M145 120 L156 116" stroke="#b8902f" stroke-width="2.2"/>
      <path d="M62 116 L70 108 M114 116 L122 108" stroke="#fff" stroke-width="3" opacity=".6" stroke-linecap="round"/>`,
  },
};
// Hoàng Bách from the old story is gone; any unknown speaker falls back to Mây.

// ------------------------------------------------------------------ face rig
const EY = 124;
/** One eye. side -1 = screen-left (outer corner on the left), +1 = screen-right. */
function eye(c: Pal, L: Look, x: number, side: 1 | -1, e: Emotion): string {
  const o = x + side * 16; // outer corner
  const n = x - side * 14; // inner corner
  const y = EY;
  const big = e === 'shock' ? 1.15 : 1;
  const top = y - 20 * big;
  const almond = `M${n} ${y} Q${x} ${top} ${o} ${y - 2} Q${x + side * 2} ${y + 15 * big} ${n} ${y}Z`;
  const lashW = L.lash === 'short' ? 3.6 : 4.4;
  const flick = L.lash === 'short' ? '' : L.lash === 'soft' ? ` Q${o + side * 3} ${y} ${o + side * 5} ${y + 1}` : ` L${o + side * 6} ${y - 9}`;
  // closed eyes
  if (e === 'happy')
    return `<path d="M${o} ${y + 1} Q${x} ${y - 15} ${n} ${y + 1}" stroke="${INK}" stroke-width="${lashW}" fill="none" stroke-linecap="round"/>${L.lash === 'long' ? `<path d="M${o} ${y + 1} l${side * 5} -3" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` : ''}`;
  if (e === 'tender')
    return `<path d="M${o} ${y - 3} Q${x} ${y + 7} ${n} ${y - 3}" stroke="${INK}" stroke-width="${lashW}" fill="none" stroke-linecap="round"/>${L.lash !== 'short' ? `<path d="M${o} ${y - 3} l${side * 5} -2 M${x} ${y + 4} l0 4 M${x + side * 7} ${y + 2} l${side * 2} 4" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>` : ''}`;
  // lid edge for half-closed moods: [y at inner corner, y at outer corner]
  const lid: [number, number] | null =
    e === 'angry' ? [y - 4, y - 15] : e === 'sad' ? [y - 15, y - 5] : e === 'smug' ? [y - 6, y - 7] : e === 'tired' ? [y - 4, y - 5] : null;
  const r = (L.irisR ?? 11.5) * (e === 'shock' ? 0.62 : e === 'angry' ? 0.85 : 1);
  const iy = y - 2 + (e === 'sad' || e === 'tired' ? 3 : 0);
  const ix = x + (e === 'smug' ? side * 3 : 0);
  const clip = `ec${c.u}${side < 0 ? 'l' : 'r'}`;
  const lidPoly = lid ? `<path d="M${n - side * 4} ${y - 34} L${o + side * 8} ${y - 34} L${o + side * 8} ${lid[1]} L${n - side * 4} ${lid[0]}Z" fill="${c.skin}"/>` : '';
  const lash = lid
    ? `<path d="M${n} ${lid[0]} L${o} ${lid[1]}${flick}" stroke="${INK}" stroke-width="${lashW}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<path d="M${n} ${y} Q${x} ${top} ${o} ${y - 2}${flick}" stroke="${INK}" stroke-width="${lashW}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<defs><clipPath id="${clip}"><path d="${almond}"/></clipPath></defs>
    <path d="${almond}" fill="#fffdfb"/>
    <g clip-path="url(#${clip})">
      <path d="M${n} ${y} Q${x} ${top} ${o} ${y - 2} L${o} ${y - 4} Q${x} ${top + 6} ${n} ${y - 1}Z" fill="${shade(c.skin, 0.25)}" opacity=".35"/>
      <circle cx="${ix}" cy="${iy}" r="${r}" fill="url(#ig${c.u})" stroke="${shade(c.iris, 0.5)}" stroke-width="1.4"/>
      <circle cx="${ix}" cy="${iy}" r="${r * 0.62}" fill="none" stroke="${tint(c.iris, 0.35)}" stroke-width="1" opacity=".6"/>
      <circle cx="${ix}" cy="${iy}" r="${r * 0.42}" fill="${INK}"/>
      <ellipse cx="${ix + r * 0.35}" cy="${iy - r * 0.38}" rx="${r * 0.3}" ry="${r * 0.36}" fill="#fff"/>
      <circle cx="${ix - r * 0.4}" cy="${iy + r * 0.45}" r="${r * 0.14}" fill="#fff" opacity=".9"/>
      ${lidPoly}
    </g>
    ${lash}
    <path d="M${o - side * 3} ${y + 3} Q${x} ${y + 13 * big} ${n + side * 2} ${y + 3}" stroke="${shade(c.skin, 0.55)}" stroke-width="1.5" fill="none" opacity=".55" stroke-linecap="round"/>
    ${lid ? '' : `<path d="M${n + side} ${top + 5} Q${x} ${top - 6} ${o + side * 2} ${y - 11}" stroke="${shade(c.skin, 0.3)}" stroke-width="1.8" fill="none" opacity=".7" stroke-linecap="round"/>`}
    ${e === 'tired' ? `<path d="M${o - side * 2} ${y + 9} Q${x} ${y + 17} ${n} ${y + 8}" stroke="${shade(c.skin, 0.25)}" stroke-width="2.4" fill="none" opacity=".6"/>` : ''}
    ${e === 'sad' && side > 0 ? `<path d="M${o - 2} ${y + 8} q4 9 0 13 q-4 -4 0 -13z" fill="#9fd8f5" stroke="#5fa8d3" stroke-width="1.2"/>` : ''}`;
}

/** Tapered brow. tilt > 0 pulls the inner end down (cross), < 0 lifts it (worried). */
function brow(c: Pal, L: Look, x: number, side: 1 | -1, dy: number, tilt: number): string {
  const n = x - side * 14;
  const o = x + side * 17;
  const by = EY - 27 + dy;
  const t = L.brow ?? 4.5;
  const ni = by + tilt;
  const oy = by - tilt * 0.3 + 2;
  return `<path d="M${n} ${ni} Q${x} ${by - 6} ${o} ${oy} Q${x} ${by - 6 + t} ${n} ${ni + t}Z" fill="${shade(c.hair, 0.35)}" stroke="${shade(c.hair, 0.45)}" stroke-width="1" stroke-linejoin="round"/>`;
}

function brows(c: Pal, L: Look, e: Emotion): string {
  const b = (dy: number, tilt: number, dyR = dy, tiltR = tilt) => brow(c, L, 74, -1, dy, tilt) + brow(c, L, 126, 1, dyR, tiltR);
  switch (e) {
    case 'happy':
      return b(-5, -1);
    case 'angry':
      return b(3, 7);
    case 'sad':
      return b(0, -6);
    case 'shock':
      return b(-9, -2);
    case 'smug':
      return b(-1, 1, -8, -3);
    case 'tired':
      return b(2, -2);
    case 'tender':
      return b(-2, -3);
    default:
      return b(0, 0);
  }
}

function mouth(c: Pal, e: Emotion): string {
  const y = 158;
  const line = shade(c.lip, 0.45);
  const dark = shade(c.lip, 0.6);
  switch (e) {
    case 'happy':
      return `<path d="M84 ${y - 4} Q100 ${y} 116 ${y - 4} Q113 ${y + 16} 100 ${y + 17} Q87 ${y + 16} 84 ${y - 4}Z" fill="${dark}" stroke="${line}" stroke-width="2"/>
        <path d="M87 ${y - 3} Q100 ${y + 1} 113 ${y - 3} L112 ${y + 2} Q100 ${y + 5} 88 ${y + 2}Z" fill="#fff"/>
        <ellipse cx="100" cy="${y + 12}" rx="8" ry="4" fill="#ff8fa3"/>`;
    case 'angry':
      return `<path d="M87 ${y + 4} Q100 ${y - 5} 113 ${y + 4} Q100 ${y + 9} 87 ${y + 4}Z" fill="${dark}" stroke="${line}" stroke-width="2"/><path d="M90 ${y + 2} Q100 ${y - 2} 110 ${y + 2}" stroke="#fff" stroke-width="2.6" fill="none"/>`;
    case 'sad':
      return `<path d="M89 ${y + 6} Q100 ${y - 2} 111 ${y + 6}" stroke="${line}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    case 'shock':
      return `<ellipse cx="100" cy="${y + 3}" rx="7.5" ry="10" fill="${dark}" stroke="${line}" stroke-width="2"/><ellipse cx="100" cy="${y + 9}" rx="5" ry="3" fill="#ff8fa3"/>`;
    case 'smug':
      return `<path d="M88 ${y + 1} Q103 ${y + 7} 115 ${y - 6}" stroke="${line}" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M114 ${y - 8} l3 -1" stroke="${line}" stroke-width="2" stroke-linecap="round"/>`;
    case 'tired':
      return `<path d="M90 ${y + 2} q5 -3 10 0 q5 3 10 0" stroke="${line}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;
    case 'tender':
      return `<path d="M88 ${y} Q100 ${y + 10} 112 ${y}" stroke="${line}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M93 ${y + 6} Q100 ${y + 9} 107 ${y + 6}" stroke="${c.lip}" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/>`;
    default:
      return `<path d="M89 ${y} Q100 ${y + 6} 111 ${y}" stroke="${line}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M95 ${y + 5} Q100 ${y + 7} 105 ${y + 5}" stroke="${c.lip}" stroke-width="2.6" fill="none" opacity=".55" stroke-linecap="round"/>`;
  }
}

function blush(c: Pal, e: Emotion): string {
  const a = e === 'happy' || e === 'tender' || e === 'shock' ? 0.9 : e === 'angry' ? 0.7 : 0.5;
  const hatch = (x: number) => [0, 1, 2].map((i) => `<path d="M${x - 8 + i * 6} ${150} l4 -6" stroke="#f0607a" stroke-width="1.6" stroke-linecap="round" opacity="${a * 0.8}"/>`).join('');
  return `<ellipse cx="60" cy="146" rx="13" ry="8" fill="url(#bl${c.u})" opacity="${a}"/><ellipse cx="140" cy="146" rx="13" ry="8" fill="url(#bl${c.u})" opacity="${a}"/>${a > 0.6 ? hatch(60) + hatch(140) : ''}`;
}

// ------------------------------------------------------------------ cat (Bột)
function catPortrait(e: Emotion, u: number): string {
  const fur = '#f4a259';
  const closed = e === 'happy' || e === 'tender';
  const lid = e === 'tired' || e === 'smug';
  const ey = (x: number) =>
    closed
      ? `<path d="M${x - 11} 130 Q${x} 117 ${x + 11} 130" stroke="${INK}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`
      : `<ellipse cx="${x}" cy="126" rx="11" ry="${e === 'shock' ? 15 : 12}" fill="url(#ce${u})" stroke="${INK}" stroke-width="3"/>
         <ellipse cx="${x}" cy="126" rx="${e === 'shock' ? 2.4 : 3.6}" ry="10" fill="${INK}"/>
         <circle cx="${x + 4}" cy="121" r="3" fill="#fff"/><circle cx="${x - 4}" cy="132" r="1.4" fill="#fff"/>
         ${lid ? `<path d="M${x - 13} 112 L${x + 13} 112 L${x + 13} 124 L${x - 13} 124Z" fill="${fur}"/><path d="M${x - 12} 124 L${x + 12} 124" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` : ''}`;
  return `<svg viewBox="0 -10 200 250" class="portrait cat">
    <defs>
      <radialGradient id="cf${u}" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="${tint(fur, 0.2)}"/><stop offset="1" stop-color="${shade(fur, 0.12)}"/></radialGradient>
      <radialGradient id="ce${u}" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#d8f59a"/><stop offset="1" stop-color="#7bc043"/></radialGradient>
    </defs>
    <path d="M28 240 Q30 176 100 170 Q170 176 172 240Z" fill="url(#cf${u})" stroke="${shade(fur, 0.5)}" stroke-width="3"/>
    <path d="M70 240 Q100 200 130 240Z" fill="#fff3dc"/>
    <path d="M44 88 L52 28 L90 66Z" fill="url(#cf${u})" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M56 74 L58 44 L78 64Z" fill="#ffb3c1"/>
    <path d="M156 88 L148 28 L110 66Z" fill="url(#cf${u})" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M144 74 L142 44 L122 64Z" fill="#ffb3c1"/>
    <ellipse cx="100" cy="124" rx="72" ry="62" fill="url(#cf${u})" stroke="${INK}" stroke-width="3.5"/>
    <g stroke="#d9772b" stroke-width="6" stroke-linecap="round"><path d="M100 64 L100 84"/><path d="M80 67 L84 86"/><path d="M120 67 L116 86"/><path d="M34 120 L48 122"/><path d="M36 136 L50 134"/><path d="M166 120 L152 122"/><path d="M164 136 L150 134"/></g>
    <ellipse cx="100" cy="152" rx="34" ry="24" fill="#fff3dc"/>
    ${ey(72)}${ey(128)}
    <path d="M93 145 L107 145 L100 153Z" fill="#ff8fa3" stroke="${shade('#ff8fa3', 0.4)}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M100 153 Q92 165 85 158 M100 153 Q108 165 115 158" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${e === 'shock' ? `<ellipse cx="100" cy="164" rx="6" ry="7" fill="#7a2e3b"/>` : ''}
    <g stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity=".8"><path d="M62 150 L26 142"/><path d="M62 158 L28 162"/><path d="M138 150 L174 142"/><path d="M138 158 L172 162"/></g>
    <path d="M44 188 Q100 210 156 188" stroke="#e63946" stroke-width="9" fill="none" stroke-linecap="round"/>
    <circle cx="100" cy="208" r="9" fill="#ffd166" stroke="${INK}" stroke-width="2.4"/><path d="M93 208 L107 208" stroke="${INK}" stroke-width="2"/><circle cx="103" cy="204" r="2" fill="#fff"/>
  </svg>`;
}

function hatSvg(kind: string, accent: string): string {
  const l = `stroke="${shade(accent, 0.5)}" stroke-width="2.6" stroke-linejoin="round"`;
  switch (kind) {
    case 'chefhat':
      return `<g stroke="#cfc6bd" stroke-width="2.6"><rect x="60" y="34" width="80" height="34" rx="8" fill="#fff"/><circle cx="72" cy="28" r="22" fill="#fff"/><circle cx="100" cy="18" r="26" fill="#fff"/><circle cx="128" cy="28" r="22" fill="#fff"/></g><rect x="62" y="36" width="76" height="20" fill="#fff"/><path d="M62 58 L138 58" stroke="#e8e0d8" stroke-width="2"/>`;
    case 'beanie':
      return `<path d="M36 94 Q36 26 100 24 Q164 26 164 94Z" fill="${accent}" ${l}/>${[60, 80, 100, 120, 140].map((x) => `<path d="M${x} ${34 + Math.abs(x - 100) * 0.2} L${x} 86" stroke="${shade(accent, 0.2)}" stroke-width="2"/>`).join('')}<rect x="32" y="80" width="136" height="20" rx="10" fill="${tint(accent, 0.7)}" ${l}/><circle cx="100" cy="20" r="13" fill="#fff" ${l}/>`;
    case 'leaf':
      return `<path d="M100 54 Q124 22 150 34 Q130 62 100 54Z" fill="#4caf50" stroke="#2d6a4f" stroke-width="2.6"/><path d="M104 52 Q124 40 144 36" stroke="#2d6a4f" stroke-width="1.6" fill="none"/><path d="M100 54 L96 40" stroke="#2d6a4f" stroke-width="3.5"/>`;
    case 'star':
      return `<path d="M60 70 L65 82 L78 82 L68 90 L72 103 L60 95 L48 103 L52 90 L42 82 L55 82Z" fill="#ffd166" stroke="#c9961a" stroke-width="2.6" stroke-linejoin="round"/>`;
    case 'glasses':
      return `<g stroke="${INK}" stroke-width="3.4" fill="rgba(40,30,50,.55)"><rect x="54" y="110" width="40" height="26" rx="10"/><rect x="106" y="110" width="40" height="26" rx="10"/></g><path d="M94 118 Q100 114 106 118" stroke="${INK}" stroke-width="3" fill="none"/><path d="M60 116 L70 112 M112 116 L122 112" stroke="#fff" stroke-width="2.6" opacity=".7" stroke-linecap="round"/>`;
    default:
      return '';
  }
}

let uid = 0;

/** Portrait SVG of a character with an emotion. Unknown characters fall back to Mây. */
export function portrait(character: string, e: Emotion = 'neutral', skin?: PortraitSkin): string {
  const u = ++uid;
  if (character === 'bot') return catPortrait(e, u);
  const L = LOOKS[character] ?? LOOKS.may;
  const c: Pal = {
    skin: L.skin,
    hair: skin?.look.hair ?? L.hair,
    shirt: skin?.look.shirt ?? L.shirt,
    apron: skin?.look.apron ?? L.apron,
    accent: skin?.look.accent ?? L.accent,
    iris: L.iris,
    lip: L.lip,
    u,
  };
  const skinLine = shade(c.skin, 0.5);
  return `<svg viewBox="0 -10 200 250" class="portrait" style="--skin:${c.skin}">
    <defs>
      <linearGradient id="hg${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tint(c.hair, 0.12)}"/><stop offset=".6" stop-color="${c.hair}"/><stop offset="1" stop-color="${shade(c.hair, 0.2)}"/></linearGradient>
      <radialGradient id="fg${u}" cx=".5" cy=".42" r=".62"><stop offset=".55" stop-color="${tint(c.skin, 0.06)}"/><stop offset="1" stop-color="${shade(c.skin, 0.1)}"/></radialGradient>
      <linearGradient id="ig${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c.iris, 0.45)}"/><stop offset=".55" stop-color="${c.iris}"/><stop offset="1" stop-color="${tint(c.iris, 0.45)}"/></linearGradient>
      <radialGradient id="bl${u}"><stop offset="0" stop-color="#ff8fa3"/><stop offset="1" stop-color="#ff8fa3" stop-opacity="0"/></radialGradient>
      <clipPath id="fc${u}"><path d="${FACE}"/></clipPath>
    </defs>
    ${L.back(c)}
    <path d="M84 160 L84 202 Q100 210 116 202 L116 160Z" fill="${c.skin}" stroke="${skinLine}" stroke-width="2.4"/>
    <path d="M84 176 Q100 196 116 176 L116 168 L84 168Z" fill="${shade(c.skin, 0.18)}" opacity=".55"/>
    ${L.body(c)}
    ${L.mid?.(c) ?? ''}
    <ellipse cx="43" cy="124" rx="10" ry="14" fill="${c.skin}" stroke="${skinLine}" stroke-width="2.4"/><path d="M41 118 q5 5 1 12" stroke="${shade(c.skin, 0.3)}" stroke-width="1.8" fill="none"/>
    <ellipse cx="157" cy="124" rx="10" ry="14" fill="${c.skin}" stroke="${skinLine}" stroke-width="2.4"/><path d="M159 118 q-5 5 -1 12" stroke="${shade(c.skin, 0.3)}" stroke-width="1.8" fill="none"/>
    <path d="${FACE}" fill="url(#fg${u})" stroke="${skinLine}" stroke-width="2.6"/>
    <g clip-path="url(#fc${u})"><path d="${L.fringe}" transform="translate(0 8)" fill="${shade(c.skin, 0.22)}" opacity=".5"/></g>
    ${blush(c, e)}
    ${brows(c, L, e)}
    ${eye(c, L, 74, -1, e)}${eye(c, L, 126, 1, e)}
    <path d="M100 136 q-3 6 1 9" stroke="${shade(c.skin, 0.3)}" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="102" cy="139" r="1.6" fill="#fff" opacity=".7"/>
    ${mouth(c, e)}
    ${L.face?.(c, e) ?? ''}
    <path d="${L.fringe}" fill="${hairFill(c)}" ${ln(c.hair)}/>
    ${L.front(c)}
    ${skin?.hat ? hatSvg(skin.hat, c.accent) : ''}
    ${e === 'angry' ? `<g transform="translate(154 56)" stroke="#e63946" stroke-width="4" fill="none" stroke-linecap="round"><path d="M-10 -3 Q-3 -3 -3 -10"/><path d="M3 -10 Q3 -3 10 -3"/><path d="M10 3 Q3 3 3 10"/><path d="M-3 10 Q-3 3 -10 3"/></g>` : ''}
    ${e === 'shock' ? `<g stroke="${INK}" stroke-width="3.6" stroke-linecap="round"><path d="M168 56 L184 42"/><path d="M174 72 L194 68"/><path d="M158 44 L162 24"/></g>` : ''}
    ${e === 'tired' ? `<path d="M156 52 q8 -8 16 0 q8 8 16 0" stroke="#8ecae6" stroke-width="3.6" fill="none" stroke-linecap="round"/>` : ''}
    ${e === 'happy' ? `<g fill="#ffd166" stroke="#e0a800" stroke-width="1.2"><path d="M166 64 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z"/><path d="M30 62 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z"/></g>` : ''}
  </svg>`;
}
