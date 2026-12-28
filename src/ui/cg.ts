// Full-screen story illustrations ("CG") for key moments, drawn in SVG at 1600×900.
// Characters reuse the dialogue portraits, so faces and outfits match the conversation.
import { getLang } from '../core/i18n';
import { portrait, shade, tint, type Emotion } from './portraits';

const INK = '#2b1d2f';

/** A portrait placed into the scene: centre-top at (x, y), `s` = scale (1 → 200 px wide). */
function who(char: string, e: Emotion, x: number, y: number, s: number, rot = 0, extra = ''): string {
  const svg = portrait(char, e).replace('<svg ', '<svg width="200" height="250" ');
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s}) translate(-100 0)" ${extra}>${svg}</g>`;
}

const vignette = (id: string, k = 0.55) =>
  `<defs><radialGradient id="${id}" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${k}"/></radialGradient></defs><rect width="1600" height="900" fill="url(#${id})"/>`;

// ------------------------------------------------------------------ 3 a.m. at the office desk
function office(): string {
  const windows = Array.from({ length: 22 }, (_, i) => {
    const x = 1130 + (i % 11) * 38;
    const h = 120 + ((i * 37) % 160);
    return `<rect x="${x}" y="${420 - h}" width="30" height="${h}" fill="#232a45"/>` +
      Array.from({ length: Math.floor(h / 22) }, (_, k) => ((i + k) % 3 ? '' : `<rect x="${x + 8}" y="${430 - h + k * 22}" width="6" height="8" fill="#ffd166" opacity=".8"/>`)).join('');
  }).join('');
  const emails = Array.from({ length: 7 }, (_, i) => `<rect x="560" y="${300 + i * 34}" width="${i % 3 ? 300 : 220}" height="12" rx="6" fill="#5c6b8a" opacity="${i < 3 ? 0.85 : 0.45}"/><circle cx="540" cy="${306 + i * 34}" r="7" fill="${i < 3 ? '#4dabf7' : '#8aa0c0'}"/>`).join('');
  return `
    <defs>
      <linearGradient id="of-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14172a"/><stop offset="1" stop-color="#22263c"/></linearGradient>
      <radialGradient id="of-glow" cx=".42" cy=".42" r=".42"><stop offset="0" stop-color="#bde0fe" stop-opacity=".45"/><stop offset="1" stop-color="#bde0fe" stop-opacity="0"/></radialGradient>
      <linearGradient id="of-desk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4350"/><stop offset="1" stop-color="#2e2230"/></linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#of-bg)"/>
    <g><rect x="1100" y="110" width="460" height="330" rx="16" fill="#0d1124" stroke="#3a3f5c" stroke-width="14"/>${windows}
      <circle cx="1470" cy="190" r="34" fill="#fff3b0"/><circle cx="1484" cy="180" r="30" fill="#0d1124"/>
      <path d="M1330 110 V440 M1100 270 H1560" stroke="#3a3f5c" stroke-width="10"/></g>
    <rect x="60" y="150" width="170" height="120" rx="8" fill="#2b2f48"/><path d="M80 176 H210 M80 204 H190 M80 232 H200" stroke="#465074" stroke-width="8" stroke-linecap="round"/>
    <rect width="1600" height="900" fill="url(#of-glow)"/>
    <rect x="0" y="640" width="1600" height="260" fill="url(#of-desk)"/><rect x="0" y="630" width="1600" height="22" fill="#6d5562"/>
    <g>
      <rect x="470" y="250" width="520" height="330" rx="18" fill="#22243a" stroke="#0b0c16" stroke-width="10"/>
      <rect x="490" y="270" width="480" height="290" rx="8" fill="#dbeafe"/><rect x="490" y="270" width="480" height="30" rx="8" fill="#93c5fd"/>
      ${emails}<circle cx="944" cy="285" r="18" fill="#e63946"/><text x="944" y="292" text-anchor="middle" font-size="20" font-weight="800" fill="#fff" font-family="inherit">47</text>
      <rect x="700" y="580" width="60" height="60" fill="#14151f"/><rect x="640" y="626" width="180" height="14" rx="6" fill="#14151f"/>
      <rect x="480" y="236" width="70" height="62" rx="4" fill="#ffe066" transform="rotate(-8 515 267)"/><path d="M490 258 h44 M492 272 h36" stroke="#b08900" stroke-width="3" transform="rotate(-8 515 267)"/>
      <rect x="930" y="236" width="64" height="58" rx="4" fill="#ffadc6" transform="rotate(7 962 265)"/><path d="M942 256 h36 M942 270 h28" stroke="#c2185b" stroke-width="3" transform="rotate(7 962 265)"/>
    </g>
    <g transform="translate(300 520)">
      <rect x="0" y="0" width="120" height="150" rx="10" fill="#e9c46a" stroke="#8a6a1f" stroke-width="5" transform="rotate(-7 60 75)"/>
      <g transform="rotate(-7 60 75)"><rect x="14" y="14" width="92" height="110" rx="4" fill="#fbe7c6"/>
        <circle cx="44" cy="62" r="16" fill="#e9e4ea"/><path d="M30 120 Q44 82 58 120Z" fill="#a8c9a0"/>
        <circle cx="78" cy="78" r="12" fill="#3d2723"/><circle cx="74" cy="84" r="3" fill="#fff"/><circle cx="82" cy="72" r="3" fill="#fff"/><path d="M66 120 Q78 92 90 120Z" fill="#ff7a6b"/></g>
      <path d="M60 150 L40 200 M60 150 L84 200" stroke="#8a6a1f" stroke-width="5" opacity="0"/></g>
    <g transform="translate(1090 560)"><path d="M0 0 h70 l-8 84 h-54z" fill="#f1f1f1" stroke="#9a8f98" stroke-width="4"/><path d="M70 20 q26 0 24 22 q-2 18 -26 18" stroke="#9a8f98" stroke-width="6" fill="none"/><ellipse cx="35" cy="4" rx="32" ry="7" fill="#5a3a2a"/></g>
    <g transform="translate(1200 610) rotate(78)"><path d="M0 0 h64 l-8 76 h-48z" fill="#fff" stroke="#9a8f98" stroke-width="4"/></g><path d="M1210 640 q40 10 90 4" stroke="#5a3a2a" stroke-width="10" stroke-linecap="round" opacity=".7"/>
    <rect x="150" y="610" width="120" height="40" rx="8" fill="#1b1d2b"/><text x="210" y="640" text-anchor="middle" font-size="26" font-weight="800" fill="#ff6b6b" font-family="monospace">03:00</text>
    <g>
      ${who('may', 'tender', 830, 318, 1.45, -12)}
      <path d="M560 720 Q560 640 640 618 Q760 596 830 612 Q900 596 1020 618 Q1100 640 1100 720 Q1000 704 830 708 Q660 704 560 720Z" fill="#ff7a6b" stroke="${shade('#ff7a6b', 0.5)}" stroke-width="5"/>
      ${[0, 1, 2, 3].map((i) => `<path d="M${590 + i * 8} ${650 + i * 16} Q830 ${626 + i * 16} ${1070 - i * 8} ${650 + i * 16}" stroke="${tint('#ff7a6b', 0.7)}" stroke-width="8" fill="none" opacity=".9"/>`).join('')}
      <path d="M700 640 q20 18 6 40 M960 640 q-20 18 -6 40" stroke="${shade('#ff7a6b', 0.35)}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M560 690 q-30 -6 -36 20 q20 18 46 6z" fill="#f7cfaa" stroke="${shade('#f7cfaa', 0.5)}" stroke-width="4"/>
      <path d="M1100 690 q30 -6 36 20 q-20 18 -46 6z" fill="#f7cfaa" stroke="${shade('#f7cfaa', 0.5)}" stroke-width="4"/>
    </g>
    <g opacity=".7" fill="#bde0fe"><text x="1010" y="250" font-size="44" font-weight="800" font-family="inherit">z</text><text x="1050" y="200" font-size="34" font-weight="800" font-family="inherit">z</text></g>
    ${vignette('of-v', 0.7)}`;
}

// ------------------------------------------------------------------ arriving home
function gate(): string {
  const flowers = (cx: number, cy: number, n: number, r: number) =>
    Array.from({ length: n }, (_, i) => {
      const a = i * 2.39996;
      const d = Math.sqrt(i) * r;
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d * 0.7;
      return i % 4 === 0
        ? `<ellipse cx="${x}" cy="${y}" rx="14" ry="9" fill="#4f9d4a" transform="rotate(${(i * 47) % 180} ${x} ${y})"/>`
        : `<g transform="translate(${x} ${y}) rotate(${(i * 61) % 360})"><path d="M0 0 l9 -12 l9 12 l-9 6z" fill="${i % 3 ? '#e5007e' : '#ff4fa3'}"/><path d="M0 0 l-9 -12 l-9 12 l9 6z" fill="${i % 3 ? '#d40074' : '#ff74b8'}"/><circle r="3" fill="#fff3b0"/></g>`;
    }).join('');
  const tiles = Array.from({ length: 22 }, (_, i) => `<path d="M${180 + i * 58} 210 q29 22 58 0" stroke="#a23b2a" stroke-width="5" fill="none"/>`).join('');
  return `
    <defs>
      <linearGradient id="gt-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd8a8"/><stop offset="1" stop-color="#fff1d6"/></linearGradient>
      <linearGradient id="gt-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe8c8"/><stop offset="1" stop-color="#ecd0a4"/></linearGradient>
      <linearGradient id="gt-door" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf8a"/><stop offset="1" stop-color="#e09a4f"/></linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#gt-sky)"/>
    <circle cx="1380" cy="140" r="70" fill="#fff3b0" opacity=".9"/>
    <path d="M140 230 L800 110 L1460 230Z" fill="#c8553d" stroke="#8c3324" stroke-width="8" stroke-linejoin="round"/>${tiles}
    <rect x="180" y="226" width="1240" height="520" fill="url(#gt-wall)" stroke="#c9a77a" stroke-width="6"/>
    <rect x="180" y="226" width="1240" height="40" fill="#e9caa0"/>
    <g><rect x="300" y="340" width="230" height="190" rx="10" fill="#5ba3b8" stroke="#7a5a3a" stroke-width="12"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="${318 + i * 42}" y="350" width="14" height="170" fill="#7a5a3a"/>`).join('')}
      <rect x="1070" y="340" width="230" height="190" rx="10" fill="#5ba3b8" stroke="#7a5a3a" stroke-width="12"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="${1088 + i * 42}" y="350" width="14" height="170" fill="#7a5a3a"/>`).join('')}</g>
    <rect x="640" y="300" width="320" height="446" fill="#3a2a22"/><rect x="660" y="320" width="280" height="426" fill="url(#gt-door)" opacity=".55"/>
    <path d="M640 300 L560 330 L560 746 L640 746Z" fill="#8a5a36" stroke="#5a3a22" stroke-width="6"/><path d="M960 300 L1040 330 L1040 746 L960 746Z" fill="#8a5a36" stroke="#5a3a22" stroke-width="6"/>
    ${who('suong', 'happy', 800, 380, 1.5)}
    <rect x="600" y="744" width="400" height="34" fill="#bfa58a"/><rect x="560" y="776" width="480" height="34" fill="#a88f75"/><rect x="520" y="808" width="560" height="40" fill="#917a63"/>
    <g transform="translate(760 742)"><ellipse cx="60" cy="40" rx="96" ry="30" fill="#f4a259" stroke="${INK}" stroke-width="4"/>
      <circle cx="-20" cy="24" r="34" fill="#f4a259" stroke="${INK}" stroke-width="4"/><path d="M-44 0 L-38 -28 L-18 -6Z M4 -4 L0 -30 L-16 -8Z" fill="#f4a259" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M-34 24 q8 -6 14 0 M-12 24 q8 -6 14 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M-20 34 l-4 4 h8z" fill="#ff8fa3"/>
      <path d="M140 46 q50 -4 46 -40" stroke="#f4a259" stroke-width="18" fill="none" stroke-linecap="round"/>
      <g stroke="#d9772b" stroke-width="6" stroke-linecap="round"><path d="M40 16 l6 22"/><path d="M70 14 l4 24"/><path d="M100 18 l2 22"/></g>
      <path d="M-50 40 q20 6 40 0" stroke="#e63946" stroke-width="7" fill="none"/></g>
    <g transform="translate(990 300)"><path d="M0 0 V40" stroke="#5a3a22" stroke-width="3"/><rect x="-26" y="40" width="52" height="8" rx="3" fill="#8a5a36"/>
      ${[-20, -8, 4, 16].map((x, i) => `<path d="M${x} 48 V${70 + i * 14}" stroke="#5a3a22" stroke-width="1.5"/><rect x="${x - 4}" y="${70 + i * 14}" width="8" height="${44 - i * 4}" rx="3" fill="#d4b483" stroke="#8a6a3a" stroke-width="2"/>`).join('')}</g>
    ${flowers(260, 250, 110, 26)}${flowers(1340, 260, 110, 26)}${flowers(800, 200, 60, 20)}
    <path d="M150 260 Q170 520 230 760" stroke="#6b4a2a" stroke-width="12" fill="none"/>${flowers(200, 520, 40, 18)}
    <g transform="translate(250 690)"><path d="M-50 0 h100 l-14 90 h-72z" fill="#c8553d" stroke="#7a2e22" stroke-width="5"/><ellipse cx="0" cy="-10" rx="70" ry="40" fill="#4f9d4a"/><ellipse cx="-30" cy="-30" rx="40" ry="26" fill="#5fb85a"/></g>
    <g transform="translate(1360 690)"><path d="M-50 0 h100 l-14 90 h-72z" fill="#c8553d" stroke="#7a2e22" stroke-width="5"/><ellipse cx="0" cy="-10" rx="70" ry="40" fill="#4f9d4a"/><ellipse cx="30" cy="-30" rx="40" ry="26" fill="#5fb85a"/></g>
    <g transform="translate(380 650)">
      <rect x="150" y="80" width="120" height="170" rx="16" fill="#3d6fb6" stroke="${INK}" stroke-width="5"/><rect x="190" y="56" width="40" height="30" rx="8" fill="none" stroke="${INK}" stroke-width="6"/>
      <path d="M150 140 h120" stroke="${tint('#3d6fb6', 0.3)}" stroke-width="6"/><circle cx="168" cy="252" r="10" fill="${INK}"/><circle cx="252" cy="252" r="10" fill="${INK}"/>
      <path d="M-30 260 Q-20 150 70 140 Q160 150 170 260Z" fill="#ff7a6b" stroke="${shade('#ff7a6b', 0.5)}" stroke-width="5"/>
      ${[0, 1, 2, 3].map((i) => `<path d="M${-18 + i * 4} ${190 + i * 18} Q70 ${172 + i * 18} ${158 - i * 4} ${190 + i * 18}" stroke="${tint('#ff7a6b', 0.7)}" stroke-width="8" fill="none"/>`).join('')}
      <path d="M40 150 L36 260 M100 150 L104 260" stroke="#fffaf0" stroke-width="10"/>
      <circle cx="70" cy="80" r="62" fill="#3d2723"/><circle cx="70" cy="16" r="26" fill="#4a302a"/><ellipse cx="70" cy="40" rx="30" ry="9" fill="#ff4f6d"/>
      <path d="M30 60 Q70 40 110 60" stroke="#6b4a40" stroke-width="5" fill="none" stroke-dasharray="16 8"/>
    </g>
    ${vignette('gt-v', 0.35)}`;
}

// ------------------------------------------------------------------ the wish list on the fridge
const WISHES = {
  vi: ['Những điều bà chưa làm', 'Làm lại cái bánh bông lan cho ông', 'Đi biển một lần nữa', 'Gặp lại con Hạnh, bạn thân hồi xưa', 'Mặc áo dài, chụp một tấm hình đẹp', 'Dạy ai đó món bánh của bà'],
  en: ["Things I haven't done yet", 'Bake that sponge cake for Grandpa again', 'See the sea one more time', 'Meet Hạnh again, my old best friend', 'Wear an áo dài, take a lovely photo', 'Teach someone my secret cake'],
};

function fridge(done: number): string {
  const W = getLang() === 'vi' ? WISHES.vi : WISHES.en;
  const items = W.slice(1)
    .map((w, i) => {
      const y = 330 + i * 72;
      const struck = i < done;
      return `<text x="640" y="${y}" font-size="28" font-weight="600" fill="${struck ? '#8a8190' : '#2f3a8f'}" font-family="inherit" font-style="italic">${i + 1}. ${w}</text>` +
        (struck ? `<path d="M632 ${y - 11} Q800 ${y - 18} ${650 + w.length * 14} ${y - 9}" stroke="#d62828" stroke-width="5" fill="none" stroke-linecap="round"/>` : '');
    })
    .join('');
  const lines = Array.from({ length: 8 }, (_, i) => `<path d="M600 ${280 + i * 72} H1180" stroke="#a9c7e8" stroke-width="2"/>`).join('');
  const tile = Array.from({ length: 64 }, (_, i) => `<rect x="${(i % 16) * 100 + 3}" y="${Math.floor(i / 16) * 100 + 3}" width="94" height="94" rx="8" fill="${i % 3 ? '#fff6e6' : '#ffeccc'}"/>`).join('');
  return `
    <defs><linearGradient id="fr-door" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8fd3c1"/><stop offset=".85" stop-color="#b5e6d8"/><stop offset="1" stop-color="#7cc4b0"/></linearGradient></defs>
    <rect width="1600" height="900" fill="#f2dcb8"/>${tile}
    <rect x="360" y="40" width="1000" height="900" rx="60" fill="url(#fr-door)" stroke="#4e9c86" stroke-width="10"/>
    <rect x="1290" y="140" width="30" height="300" rx="15" fill="#e8f7f2" stroke="#4e9c86" stroke-width="6"/>
    <g transform="rotate(-2 890 520)">
      <rect x="560" y="200" width="660" height="620" rx="6" fill="#fffdf6" stroke="#d8ccb6" stroke-width="3"/>${lines}
      <path d="M600 200 V820" stroke="#f4a3a3" stroke-width="3"/>
      <text x="640" y="262" font-size="38" font-weight="800" fill="#2f3a8f" font-family="inherit" font-style="italic">${W[0]}</text>
      ${items}
      <rect x="840" y="182" width="120" height="38" fill="#f8e7a3" opacity=".85" transform="rotate(4 900 200)"/>
    </g>
    <g transform="translate(440 160)"><circle r="40" fill="#e63946" stroke="#9d0208" stroke-width="5"/><path d="M-6 -40 q10 -20 26 -14" stroke="#2d6a4f" stroke-width="7" fill="none"/><ellipse cx="-14" cy="-14" rx="10" ry="6" fill="#fff" opacity=".5"/></g>
    <g transform="translate(450 420) rotate(-6)"><rect x="-70" y="-90" width="140" height="170" fill="#fff" stroke="#d8ccb6" stroke-width="3"/><rect x="-58" y="-78" width="116" height="116" fill="#e9d8b8"/>
      <circle cx="-22" cy="-30" r="18" fill="#e9e4ea"/><path d="M-44 38 Q-22 -10 0 38Z" fill="#a8c9a0"/><circle cx="24" cy="-34" r="18" fill="#6b6570"/><path d="M2 38 Q24 -14 46 38Z" fill="#5a6b8c"/>
      <text x="0" y="66" text-anchor="middle" font-size="18" fill="#6b5d55" font-family="inherit" font-style="italic">1972</text></g>
    <g transform="translate(470 700) rotate(5)"><rect x="-80" y="-70" width="160" height="130" fill="#fff" stroke="#d8ccb6" stroke-width="3"/>
      <path d="M-50 30 V-10 L-20 -36 L10 -10 V30Z" fill="none" stroke="#e63946" stroke-width="5" stroke-linejoin="round"/><circle cx="44" cy="-30" r="16" fill="none" stroke="#ffb703" stroke-width="5"/><path d="M-70 40 H70" stroke="#4caf50" stroke-width="6"/>
      <path d="M30 0 l6 22 M24 10 h16" stroke="#3d6fb6" stroke-width="4"/></g>
    <g transform="translate(1250 760)"><rect x="-34" y="-34" width="68" height="68" rx="14" fill="#ffd166" stroke="#c9961a" stroke-width="5"/><text x="0" y="12" text-anchor="middle" font-size="36" font-weight="800" fill="#7a5a00" font-family="inherit">♥</text></g>
    ${vignette('fr-v', 0.35)}`;
}

// ------------------------------------------------------------------ incense for Grandpa
function altar(): string {
  const smoke = [0, 1, 2]
    .map((i) => `<path d="M${786 + i * 14} 350 q-30 -40 0 -80 q30 -40 0 -80 q-24 -30 6 -70" stroke="#fff" stroke-width="${5 - i}" fill="none" opacity="${0.45 - i * 0.1}" stroke-linecap="round"/>`)
    .join('');
  return `
    <defs>
      <radialGradient id="al-light" cx=".5" cy=".38" r=".6"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".55"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
      <linearGradient id="al-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9b3b2a"/><stop offset="1" stop-color="#5e1f16"/></linearGradient>
      <linearGradient id="al-photo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8d5b0"/><stop offset="1" stop-color="#c9ab7c"/></linearGradient>
    </defs>
    <rect width="1600" height="900" fill="#3b2420"/>
    <rect x="0" y="0" width="1600" height="620" fill="#4a2c26"/>${Array.from({ length: 9 }, (_, i) => `<rect x="${i * 180}" y="0" width="8" height="620" fill="#3b2420"/>`).join('')}
    <rect width="1600" height="900" fill="url(#al-light)"/>
    <g transform="translate(400 70)"><rect width="70" height="420" rx="8" fill="#c1121f" stroke="#7a0b12" stroke-width="5"/><text x="35" y="90" text-anchor="middle" font-size="23" font-weight="800" fill="#ffd166" font-family="inherit">Uống</text><text x="35" y="210" text-anchor="middle" font-size="23" font-weight="800" fill="#ffd166" font-family="inherit">nước</text></g>
    <g transform="translate(1130 70)"><rect width="70" height="420" rx="8" fill="#c1121f" stroke="#7a0b12" stroke-width="5"/><text x="35" y="90" text-anchor="middle" font-size="23" font-weight="800" fill="#ffd166" font-family="inherit">nhớ</text><text x="35" y="210" text-anchor="middle" font-size="23" font-weight="800" fill="#ffd166" font-family="inherit">nguồn</text></g>
    <g transform="translate(680 90)"><rect width="240" height="300" rx="14" fill="#7a4a1f" stroke="#d4af37" stroke-width="10"/><rect x="22" y="22" width="196" height="256" rx="6" fill="url(#al-photo)"/>
      <ellipse cx="120" cy="130" rx="54" ry="62" fill="#d9b88f"/><path d="M66 112 Q72 62 120 60 Q168 62 174 112 Q150 90 120 92 Q90 90 66 112Z" fill="#8c8790"/>
      <path d="M96 130 q8 -6 16 0 M128 130 q8 -6 16 0" stroke="#5a4636" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M104 164 Q120 176 136 164" stroke="#5a4636" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M90 116 L112 116 M128 116 L150 116" stroke="#6b6570" stroke-width="5" stroke-linecap="round"/><path d="M46 278 Q120 186 194 278Z" fill="#5a6b8c"/>
      <path d="M0 0 L60 0 L0 60Z" fill="#2b1d2f" opacity=".85"/><path d="M14 0 L0 14" stroke="#fff" stroke-width="3" opacity=".6"/></g>
    <rect x="300" y="480" width="1000" height="60" rx="8" fill="url(#al-wood)" stroke="#3b120c" stroke-width="5"/>
    <rect x="340" y="540" width="920" height="300" fill="#6e2418"/><path d="M340 540 H1260 V610 L800 640 L340 610Z" fill="#c1121f"/>${Array.from({ length: 8 }, (_, i) => `<circle cx="${380 + i * 120}" cy="600" r="10" fill="#d4af37"/>`).join('')}
    <g transform="translate(800 420)"><path d="M-70 0 Q-70 58 0 60 Q70 58 70 0Z" fill="#d4af37" stroke="#8a6a1f" stroke-width="5"/><ellipse cx="0" cy="0" rx="70" ry="14" fill="#5a4636"/>
      ${[-16, 0, 16].map((x) => `<path d="M${x} 0 L${x * 1.6} -70" stroke="#a23b2a" stroke-width="5"/><circle cx="${x * 1.6}" cy="-72" r="4" fill="#ff6b35"/>`).join('')}</g>
    ${smoke}
    <g transform="translate(520 470)"><path d="M-70 0 h140 l-20 16 h-100z" fill="#f2f2f2" stroke="#b9b0a8" stroke-width="4"/>
      <path d="M-40 -2 Q-50 -60 -10 -70 Q-30 -40 -20 -2Z" fill="#ffd60a" stroke="#c9a200" stroke-width="3"/><path d="M-20 -2 Q-20 -64 20 -68 Q0 -40 0 -2Z" fill="#ffe14d" stroke="#c9a200" stroke-width="3"/>
      <circle cx="34" cy="-22" r="22" fill="#fb8500" stroke="#b35c00" stroke-width="3"/><circle cx="52" cy="-10" r="16" fill="#ffa62b" stroke="#b35c00" stroke-width="3"/></g>
    <g transform="translate(1070 470)"><ellipse cx="0" cy="6" rx="62" ry="12" fill="#f2f2f2" stroke="#b9b0a8" stroke-width="4"/>
      <path d="M-40 0 L40 0 L28 -46 L-28 -46Z" fill="#f6c66b" stroke="#a8742a" stroke-width="4" stroke-linejoin="round"/><path d="M-28 -46 L28 -46 L22 -54 L-22 -54Z" fill="#7a3b12"/><path d="M-36 -12 L36 -12" stroke="#fff4c2" stroke-width="5"/></g>
    ${[600, 1000].map((x) => `<g transform="translate(${x} 470)"><rect x="-12" y="-60" width="24" height="60" fill="#c1121f"/><path d="M0 -60 q-10 -18 0 -34 q10 16 0 34z" fill="#ffd166"/><circle cx="0" cy="-74" r="26" fill="#ffd166" opacity=".25"/></g>`).join('')}
    ${who('suong', 'tender', 300, 330, 2.1)}
    <g transform="translate(300 790)"><path d="M-6 30 Q-30 -10 -10 -52 Q0 -60 2 -40 L2 30Z" fill="#f3d0b2" stroke="${shade('#f3d0b2', 0.5)}" stroke-width="4"/><path d="M6 30 Q30 -10 10 -52 Q0 -60 -2 -40 L-2 30Z" fill="#f6d9be" stroke="${shade('#f3d0b2', 0.5)}" stroke-width="4"/>
      <circle cx="0" cy="34" r="9" fill="#3aa17e" stroke="#256b52" stroke-width="3"/></g>
    ${who('may', 'sad', 1330, 380, 1.8, 0, 'opacity=".92"')}
    ${vignette('al-v', 0.7)}`;
}

/** Illustration by id, or '' if unknown. */
export function cg(id: string): string {
  switch (id) {
    case 'office':
      return office();
    case 'gate':
      return gate();
    case 'fridge':
      return fridge(0);
    case 'fridge-1':
      return fridge(1);
    case 'altar':
      return altar();
    default:
      return '';
  }
}
export const CG_IDS = ['office', 'gate', 'fridge', 'fridge-1', 'altar'];
