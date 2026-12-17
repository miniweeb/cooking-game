// Character portraits for story scenes: hand-built SVG, one face rig, per-character hair/clothes, 8 emotions.
export type Emotion = 'neutral' | 'happy' | 'angry' | 'sad' | 'shock' | 'smug' | 'tired' | 'tender';
export const EMOTIONS: Emotion[] = ['neutral', 'happy', 'angry', 'sad', 'shock', 'smug', 'tired', 'tender'];

interface Look {
  skin: string;
  hair: string;
  shirt: string;
  trim: string;
  /** hair drawn behind the head */
  back: string;
  /** hair / accessories drawn over the head */
  front: string;
  /** extra clothing details */
  outfit?: string;
  /** extra face details (glasses, freckles, wrinkles) */
  face?: string;
  /** brow thickness */
  brow?: number;
  /** colors inside the SVG strings that a skin may recolor */
  accentHex?: string;
  apronHex?: string;
}

export interface PortraitSkin {
  look: { shirt?: string; apron?: string; accent?: string; hair?: string };
  hat?: string;
}

const INK = '#3a2b3f';

const LOOKS: Record<string, Look> = {
  may: {
    skin: '#f6c9a0',
    hair: '#3b2626',
    shirt: '#ff7a6b',
    trim: '#fffaf0',
    back: `<ellipse cx="100" cy="40" rx="30" ry="26" fill="#3b2626"/><path d="M34 112 Q30 40 100 36 Q170 40 166 112 L160 150 Q150 90 100 84 Q50 90 40 150 Z" fill="#3b2626"/>`,
    front: `<path d="M40 100 Q44 50 100 46 Q156 50 160 100 Q140 70 118 76 Q110 62 96 72 Q76 64 64 80 Q50 82 40 100 Z" fill="#3b2626"/>
      <path d="M44 86 Q100 40 156 86" stroke="#ff4f6d" stroke-width="9" fill="none" stroke-linecap="round"/>
      <ellipse cx="150" cy="62" rx="14" ry="9" fill="#ff4f6d" transform="rotate(-30 150 62)"/><ellipse cx="164" cy="52" rx="14" ry="9" fill="#ff4f6d" transform="rotate(20 164 52)"/><circle cx="156" cy="58" r="5" fill="#e03a59"/>`,
    outfit: `<path d="M70 205 L70 240 L130 240 L130 205 Q100 214 70 205Z" fill="#fffaf0"/><circle cx="100" cy="222" r="4" fill="#ff4f6d"/>`,
    accentHex: '#ff4f6d',
    apronHex: '#fffaf0',
  },
  khoi: {
    skin: '#e2ad84',
    hair: '#1f1b24',
    shirt: '#ffd166',
    trim: '#2ec4b6',
    back: `<path d="M38 110 Q36 46 100 42 Q164 46 162 110 Z" fill="#1f1b24"/>`,
    front: `<path d="M38 96 L46 60 L58 78 L66 44 L80 70 L92 38 L104 66 L118 40 L126 70 L142 50 L146 80 L162 72 L160 100 Q130 74 100 78 Q70 74 38 96Z" fill="#1f1b24"/>
      <path d="M40 74 Q100 22 160 74 Q130 60 100 60 Q70 60 40 74Z" fill="#118ab2"/><rect x="88" y="34" width="24" height="10" rx="5" fill="#118ab2" transform="rotate(180 100 39)"/><circle cx="100" cy="40" r="5" fill="#fff"/>`,
    outfit: `<path d="M62 200 L74 240 L126 240 L138 200 Q100 212 62 200Z" fill="#2ec4b6"/>`,
    accentHex: '#118ab2',
    apronHex: '#2ec4b6',
  },
  bach: {
    skin: '#f0c49b',
    hair: '#4a4550',
    shirt: '#2b3a55',
    trim: '#ffffff',
    back: `<path d="M38 104 Q38 44 100 40 Q162 44 162 104 Z" fill="#4a4550"/>`,
    front: `<path d="M38 96 Q44 50 100 46 Q156 50 162 96 Q150 70 130 66 Q100 54 60 70 Q46 78 38 96Z" fill="#4a4550"/><path d="M60 64 Q100 50 140 62" stroke="#9a96a0" stroke-width="5" fill="none"/>`,
    outfit: `<path d="M86 198 L100 240 L114 198 Z" fill="#ffffff"/><path d="M96 204 L104 204 L106 236 L100 242 L94 236Z" fill="#c1121f"/>`,
    face: `<g stroke="${INK}" stroke-width="3.5" fill="rgba(255,255,255,.25)"><rect x="56" y="106" width="36" height="26" rx="8"/><rect x="108" y="106" width="36" height="26" rx="8"/><path d="M92 116 L108 116" fill="none"/></g>
      <path d="M68 156 Q100 162 132 156" stroke="#d9a47c" stroke-width="2.5" fill="none" opacity=".6"/>`,
    brow: 6,
  },
  vy: {
    skin: '#f8d2b0',
    hair: '#7b2d26',
    shirt: '#ffffff',
    trim: '#d4af37',
    back: `<path d="M36 112 Q34 44 100 40 Q166 44 164 112 Z" fill="#7b2d26"/><path d="M150 70 Q196 90 178 170 Q170 120 150 100Z" fill="#7b2d26"/>`,
    front: `<path d="M36 100 Q40 46 100 42 Q160 46 164 100 Q150 62 110 60 Q80 62 64 76 Q50 80 36 100Z" fill="#7b2d26"/><circle cx="150" cy="76" r="7" fill="#d4af37"/>`,
    outfit: `<g fill="#d4af37"><circle cx="86" cy="214" r="4"/><circle cx="86" cy="230" r="4"/><circle cx="114" cy="214" r="4"/><circle cx="114" cy="230" r="4"/></g><path d="M94 200 L100 192 L106 200 L102 198 L100 202 L98 198Z" fill="#d4af37"/>`,
    brow: 5,
  },
  suong: {
    skin: '#f3cfae',
    hair: '#e9e4ea',
    shirt: '#a8d5ba',
    trim: '#fff3dc',
    back: `<circle cx="100" cy="40" r="28" fill="#e9e4ea"/><path d="M36 110 Q34 46 100 42 Q166 46 164 110 Z" fill="#e9e4ea"/>`,
    front: `<path d="M38 96 Q44 50 100 46 Q156 50 162 96 Q146 66 100 64 Q54 66 38 96Z" fill="#e9e4ea"/><circle cx="72" cy="36" r="6" fill="#fffdf5"/><circle cx="66" cy="32" r="4" fill="#fffdf5"/><circle cx="74" cy="30" r="4" fill="#fffdf5"/>`,
    outfit: `<path d="M64 200 Q100 230 136 200 L136 240 L64 240Z" fill="#fff3dc" opacity=".8"/>`,
    face: `<g stroke="#c99a7a" stroke-width="2.5" fill="none" opacity=".8"><path d="M50 120 Q56 126 52 132"/><path d="M150 120 Q144 126 148 132"/><path d="M84 96 Q100 92 116 96"/></g>
      <g stroke="${INK}" stroke-width="3" fill="none"><circle cx="76" cy="120" r="17"/><circle cx="124" cy="120" r="17"/><path d="M93 118 L107 118"/></g><path d="M59 124 Q50 170 70 196" stroke="#d4af37" stroke-width="2" fill="none"/>`,
  },
  teo: {
    skin: '#f6c9a0',
    hair: '#7a4a2a',
    shirt: '#8ac926',
    trim: '#fff3dc',
    back: `<path d="M36 108 Q34 44 100 40 Q166 44 164 108 Z" fill="#7a4a2a"/>`,
    front: `<path d="M36 104 Q38 46 100 42 Q162 46 164 104 L156 100 L148 92 L130 94 L100 92 L70 94 L52 92 L44 100Z" fill="#7a4a2a"/><path d="M38 92 Q100 70 162 92" stroke="#ff9f1c" stroke-width="10" fill="none"/><path d="M104 44 Q112 18 128 24" stroke="#7a4a2a" stroke-width="7" fill="none" stroke-linecap="round"/>`,
    accentHex: '#ff9f1c',
    face: `<g fill="#c47a4a"><circle cx="66" cy="146" r="2.5"/><circle cx="74" cy="150" r="2.5"/><circle cx="126" cy="150" r="2.5"/><circle cx="134" cy="146" r="2.5"/></g>`,
  },
};

function eyes(e: Emotion, brow: number): string {
  const L = 76;
  const R = 124;
  const y = 120;
  const dot = (x: number, s = 1) =>
    `<ellipse cx="${x}" cy="${y}" rx="${8 * s}" ry="${11 * s}" fill="${INK}"/><circle cx="${x + 3}" cy="${y - 4}" r="${3 * s}" fill="#fff"/>`;
  const arc = (x: number, up = true) => `<path d="M${x - 10} ${y + (up ? 3 : -3)} Q${x} ${y + (up ? -10 : 8)} ${x + 10} ${y + (up ? 3 : -3)}" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  const lid = (x: number) => `<path d="M${x - 11} ${y - 2} L${x + 11} ${y - 2}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  const browL = (tilt: number, dy = 0) => `<path d="M${L - 14} ${y - 22 + dy - tilt} L${L + 12} ${y - 22 + dy + tilt}" stroke="${INK}" stroke-width="${brow}" stroke-linecap="round"/>`;
  const browR = (tilt: number, dy = 0) => `<path d="M${R - 12} ${y - 22 + dy + tilt} L${R + 14} ${y - 22 + dy - tilt}" stroke="${INK}" stroke-width="${brow}" stroke-linecap="round"/>`;
  switch (e) {
    case 'happy':
      return arc(L) + arc(R) + browL(-2, -4) + browR(-2, -4);
    case 'angry':
      return dot(L, 0.9) + dot(R, 0.9) + browL(7, 4) + browR(7, 4);
    case 'sad':
      return dot(L, 0.85) + dot(R, 0.85) + browL(-6) + browR(-6) + `<path d="M${R + 10} ${y + 10} q3 8 0 12 q-3 -4 0 -12z" fill="#8ecae6"/>`;
    case 'shock':
      return `<circle cx="${L}" cy="${y}" r="12" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="${L}" cy="${y}" r="5" fill="${INK}"/><circle cx="${R}" cy="${y}" r="12" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="${R}" cy="${y}" r="5" fill="${INK}"/>` + browL(3, -8) + browR(3, -8);
    case 'smug':
      return dot(L, 0.8) + dot(R, 0.8) + `<path d="M${L - 11} ${y - 4} L${L + 11} ${y - 4} L${L + 11} ${y - 12} L${L - 11} ${y - 12}Z" fill="var(--skin)"/><path d="M${R - 11} ${y - 4} L${R + 11} ${y - 4} L${R + 11} ${y - 12} L${R - 11} ${y - 12}Z" fill="var(--skin)"/>` + lid(L).replace(`${y - 2}`, `${y - 4}`) + lid(R).replace(`${y - 2}`, `${y - 4}`) + browL(-3, -2) + browR(4, -8);
    case 'tired':
      return dot(L, 0.75) + dot(R, 0.75) + `<rect x="${L - 12}" y="${y - 14}" width="24" height="12" fill="var(--skin)"/><rect x="${R - 12}" y="${y - 14}" width="24" height="12" fill="var(--skin)"/>` + lid(L) + lid(R) + browL(2, 2) + browR(2, 2);
    case 'tender':
      return arc(L, false) + arc(R, false) + browL(3, -2) + browR(3, -2);
    default:
      return dot(L) + dot(R) + browL(0) + browR(0);
  }
}

function mouth(e: Emotion): string {
  const y = 160;
  switch (e) {
    case 'happy':
      return `<path d="M82 ${y - 4} Q100 ${y + 22} 118 ${y - 4} Z" fill="#7a2e3b"/><path d="M90 ${y + 6} Q100 ${y + 14} 110 ${y + 6}" fill="#ff8fa3"/>`;
    case 'angry':
      return `<path d="M84 ${y + 6} Q100 ${y - 6} 116 ${y + 6}" stroke="#7a2e3b" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    case 'sad':
      return `<path d="M88 ${y + 6} Q100 ${y - 2} 112 ${y + 6}" stroke="#7a2e3b" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    case 'shock':
      return `<ellipse cx="100" cy="${y + 2}" rx="9" ry="12" fill="#7a2e3b"/>`;
    case 'smug':
      return `<path d="M88 ${y} Q104 ${y + 8} 118 ${y - 6}" stroke="#7a2e3b" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
    case 'tired':
      return `<path d="M90 ${y + 2} L110 ${y + 2}" stroke="#7a2e3b" stroke-width="4" stroke-linecap="round"/>`;
    case 'tender':
      return `<path d="M88 ${y} Q100 ${y + 10} 112 ${y}" stroke="#7a2e3b" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    default:
      return `<path d="M88 ${y} Q100 ${y + 8} 112 ${y}" stroke="#7a2e3b" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  }
}

function catPortrait(e: Emotion): string {
  const eye = e === 'happy' || e === 'tender' ? 'arc' : e === 'tired' || e === 'smug' ? 'lid' : 'dot';
  const ey = (x: number) =>
    eye === 'arc'
      ? `<path d="M${x - 10} ${130} Q${x} ${118} ${x + 10} ${130}" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`
      : eye === 'lid'
        ? `<path d="M${x - 11} 126 L${x + 11} 126" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
        : `<ellipse cx="${x}" cy="126" rx="9" ry="${e === 'shock' ? 14 : 11}" fill="#9be564" stroke="${INK}" stroke-width="3"/><ellipse cx="${x}" cy="126" rx="3" ry="9" fill="${INK}"/>`;
  return `<svg viewBox="0 0 200 240" class="portrait cat">
    <path d="M30 240 Q30 176 100 172 Q170 176 170 240Z" fill="#f4a259"/>
    <path d="M44 86 L54 30 L88 66Z" fill="#f4a259" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M156 86 L146 30 L112 66Z" fill="#f4a259" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="100" cy="124" rx="72" ry="62" fill="#f4a259" stroke="${INK}" stroke-width="4"/>
    <g stroke="#d9772b" stroke-width="7" stroke-linecap="round"><path d="M100 64 L100 84"/><path d="M78 68 L82 86"/><path d="M122 68 L118 86"/></g>
    <ellipse cx="100" cy="152" rx="34" ry="24" fill="#fff3dc"/>
    ${ey(74)}${ey(126)}
    <path d="M94 146 L106 146 L100 153Z" fill="#ff8fa3"/>
    <path d="M100 153 Q92 164 86 158 M100 153 Q108 164 114 158" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <g stroke="${INK}" stroke-width="2.5" stroke-linecap="round"><path d="M60 150 L28 144"/><path d="M60 158 L30 162"/><path d="M140 150 L172 144"/><path d="M140 158 L170 162"/></g>
  </svg>`;
}

/** Portrait SVG of a character with an emotion. Unknown characters fall back to Mây. */
function hatSvg(kind: string, accent: string): string {
  switch (kind) {
    case 'chefhat':
      return `<rect x="62" y="30" width="76" height="40" rx="8" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="72" cy="26" r="22" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="100" cy="16" r="26" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="128" cy="26" r="22" fill="#fff" stroke="${INK}" stroke-width="4"/><rect x="64" y="34" width="72" height="20" fill="#fff"/>`;
    case 'beanie':
      return `<path d="M36 92 Q36 26 100 24 Q164 26 164 92Z" fill="${accent}" stroke="${INK}" stroke-width="4"/><rect x="32" y="80" width="136" height="20" rx="10" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="100" cy="22" r="13" fill="#fff" stroke="${INK}" stroke-width="4"/>`;
    case 'leaf':
      return `<path d="M100 54 Q124 22 150 34 Q130 62 100 54Z" fill="#4caf50" stroke="${INK}" stroke-width="3.5"/><path d="M100 54 L96 40" stroke="#2d6a4f" stroke-width="4"/>`;
    case 'star':
      return `<path d="M60 70 L65 82 L78 82 L68 90 L72 103 L60 95 L48 103 L52 90 L42 82 L55 82Z" fill="#ffd166" stroke="${INK}" stroke-width="3"/>`;
    case 'glasses':
      return `<g stroke="${INK}" stroke-width="4" fill="rgba(255,255,255,.2)"><circle cx="76" cy="120" r="17"/><circle cx="124" cy="120" r="17"/><path d="M93 118 L107 118" fill="none"/></g>`;
    default:
      return '';
  }
}

export function portrait(character: string, e: Emotion = 'neutral', skin?: PortraitSkin): string {
  if (character === 'bot') return catPortrait(e);
  const base = LOOKS[character] ?? LOOKS.may;
  const L = { ...base };
  if (skin) {
    const sw = (str: string | undefined) => {
      if (!str) return str;
      let out = str;
      if (skin.look.accent && base.accentHex) out = out.split(base.accentHex).join(skin.look.accent);
      if (skin.look.apron && base.apronHex) out = out.split(base.apronHex).join(skin.look.apron);
      return out;
    };
    L.shirt = skin.look.shirt ?? base.shirt;
    L.trim = skin.look.apron ?? base.trim;
    L.front = sw(L.front)!;
    L.outfit = sw(L.outfit);
    L.back = sw(L.back)!;
  }
  const blush = e === 'happy' || e === 'tender' || e === 'shock' ? 0.9 : e === 'angry' ? 0.6 : 0.45;
  return `<svg viewBox="0 0 200 240" class="portrait" style="--skin:${L.skin}">
    ${L.back}
    <path d="M24 240 Q26 196 100 192 Q174 196 176 240Z" fill="${L.shirt}" stroke="${INK}" stroke-width="4"/>
    <path d="M70 196 Q100 212 130 196" stroke="${L.trim}" stroke-width="8" fill="none"/>
    ${L.outfit ?? ''}
    <rect x="86" y="170" width="28" height="30" rx="10" fill="${L.skin}"/>
    <ellipse cx="38" cy="126" rx="12" ry="16" fill="${L.skin}" stroke="${INK}" stroke-width="3.5"/><ellipse cx="162" cy="126" rx="12" ry="16" fill="${L.skin}" stroke="${INK}" stroke-width="3.5"/>
    <ellipse cx="100" cy="118" rx="64" ry="64" fill="${L.skin}" stroke="${INK}" stroke-width="4"/>
    <ellipse cx="60" cy="146" rx="12" ry="7" fill="#ff8fa3" opacity="${blush}"/><ellipse cx="140" cy="146" rx="12" ry="7" fill="#ff8fa3" opacity="${blush}"/>
    ${eyes(e, L.brow ?? 4.5)}
    <path d="M98 138 Q102 142 98 144" stroke="#c98b6b" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${mouth(e)}
    ${L.face ?? ''}
    ${L.front}
    ${skin?.hat ? hatSvg(skin.hat, skin.look.accent ?? '#ff7a6b') : ''}
    ${e === 'angry' ? `<g fill="#e63946" transform="translate(150 54)"><path d="M0 -12 L4 -4 L12 0 L4 4 L0 12 L-4 4 L-12 0 L-4 -4Z"/></g>` : ''}
    ${e === 'shock' ? `<g stroke="${INK}" stroke-width="4" stroke-linecap="round"><path d="M168 54 L182 40"/><path d="M174 70 L192 66"/><path d="M160 44 L164 26"/></g>` : ''}
    ${e === 'tired' ? `<path d="M156 52 q8 -8 16 0 q8 8 16 0" stroke="#8ecae6" stroke-width="4" fill="none"/>` : ''}
  </svg>`;
}
