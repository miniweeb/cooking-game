// Visual-novel style dialogue scenes: layered backdrop with ambient particles and light, parallax, title cards,
// speaker portraits with manga emotes, a per-glyph text reveal with voice blips, auto mode and a backlog.
import { audio } from '../audio/audio';
import { getLang, t } from '../core/i18n';
import { padLabel, type Input } from '../core/input';
import { SCENES, type StoryLine } from '../game/story';
import { cg } from './cg';
import { portrait, type Emotion } from './portraits';

const SIDE_LEFT = new Set(['may', 'khoi', 'teo']);

/** Shared shop interior pieces: wall tiles, oven, counter with a cake display, hanging lamps. */
function interior(dark: number): string {
  const tint = (c: string) => (dark ? `${c}" opacity="${1 - dark}` : c);
  const tiles = Array.from({ length: 16 }, (_, i) => `<rect x="${i * 100 + 4}" y="420" width="92" height="44" rx="6" fill="${tint('#fff3dc')}"/>`).join('');
  return `${tiles}
    <g transform="translate(120 300)"><rect width="240" height="300" rx="22" fill="${tint('#e76f51')}"/><rect x="30" y="120" width="180" height="120" rx="16" fill="#3a2b3f"/><rect x="40" y="130" width="160" height="40" rx="8" fill="${dark ? '#1b1820' : '#ffb703'}" opacity=".6"/>
      ${[0, 1, 2].map((i) => `<circle cx="${60 + i * 60}" cy="60" r="16" fill="${tint('#fff3dc')}"/>`).join('')}</g>
    <rect x="0" y="600" width="1600" height="70" fill="${tint('#f4a259')}"/><rect x="0" y="590" width="1600" height="22" rx="8" fill="${tint('#fff3dc')}"/>
    <g transform="translate(560 470)"><path d="M0 120 Q0 0 160 0 Q320 0 320 120Z" fill="#a8dadc" opacity=".35" stroke="#fff" stroke-width="6"/>
      <rect x="100" y="70" width="120" height="44" rx="10" fill="#f2c46d"/><rect x="100" y="58" width="120" height="18" rx="9" fill="#fff8ec"/><circle cx="130" cy="52" r="9" fill="#e8304a"/><circle cx="160" cy="50" r="9" fill="#e8304a"/><circle cx="190" cy="52" r="9" fill="#e8304a"/></g>
    ${[420, 1100].map((x) => `<path d="M${x} 0 V120" stroke="#6b4c3b" stroke-width="5"/><path d="M${x - 50} 120 Q${x} 70 ${x + 50} 120Z" fill="${tint('#ffd166')}"/>`).join('')}`;
}

function backdrop(bg: string): string {
  const shelf = (y: number, c: string) =>
    `<rect x="80" y="${y}" width="360" height="14" rx="6" fill="${c}"/>` +
    [0, 1, 2, 3, 4].map((i) => `<rect x="${100 + i * 66}" y="${y - 40}" width="40" height="40" rx="10" fill="${['#ffd6a5', '#ffadad', '#caffbf', '#fdffb6', '#bdb2ff'][i]}" opacity=".9"/>`).join('');
  const win = (x: number, sky: string) =>
    `<rect x="${x}" y="90" width="220" height="170" rx="18" fill="${sky}" stroke="#fff" stroke-width="12"/><path d="M${x + 110} 90 V260 M${x} 175 H${x + 220}" stroke="#fff" stroke-width="10"/>`;
  if (bg === 'burnt')
    return `<rect width="1600" height="900" fill="#6d5a5a"/><rect y="600" width="1600" height="300" fill="#4a3c3c"/>
      ${win(1180, '#b8c4cc')}${shelf(330, '#3b2f2f').replace(/opacity=".9"/g, 'opacity=".35"')}
      <path d="M0 0 Q300 260 120 600 L0 600Z" fill="#2b2222" opacity=".6"/><path d="M700 0 Q820 200 760 420 Q900 260 980 0Z" fill="#2b2222" opacity=".45"/>
      ${[0, 1, 2, 3].map((i) => `<circle cx="${500 + i * 160}" cy="${200 - i * 30}" r="${70 + i * 10}" fill="#9a8f8f" opacity=".25"/>`).join('')}
      ${interior(0.55)}`;
  if (bg === 'office')
    // 3 a.m. at the desk: dark room, monitor glow, city lights through the window
    return `<rect width="1600" height="900" fill="#1c1f2e"/><rect y="620" width="1600" height="280" fill="#151724"/>
      ${win(1180, '#0f1424')}${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${1200 + i * 32}" y="${200 - (i % 3) * 30}" width="18" height="${60 + (i % 3) * 30}" fill="#2a3150"/><rect x="${1204 + i * 32}" y="${210 - (i % 3) * 30}" width="4" height="4" fill="#ffd166"/>`).join('')}
      <circle cx="600" cy="470" r="360" fill="#8ecae6" opacity=".08"/>
      <rect x="420" y="330" width="360" height="230" rx="14" fill="#2b2d42" stroke="#0d0f1a" stroke-width="10"/><rect x="438" y="348" width="324" height="194" rx="6" fill="#bde0fe" opacity=".85"/>
      ${[0, 1, 2, 3, 4].map((i) => `<rect x="462" y="${372 + i * 32}" width="${260 - (i % 2) * 90}" height="12" rx="6" fill="#5c6b8a" opacity=".6"/>`).join('')}
      <rect x="580" y="560" width="40" height="60" fill="#0d0f1a"/><rect x="320" y="620" width="620" height="22" rx="8" fill="#3a2e39"/>
      <rect x="840" y="540" width="70" height="80" rx="10" fill="#e9c46a" transform="rotate(-6 875 580)"/><rect x="850" y="552" width="50" height="40" rx="6" fill="#f4a261" transform="rotate(-6 875 580)"/>`;
  if (bg === 'night')
    return `<rect width="1600" height="900" fill="#2b2d52"/><rect y="600" width="1600" height="300" fill="#22223b"/>
      ${win(1180, '#1b1f3b')}<circle cx="1330" cy="140" r="34" fill="#fff3b0"/>
      ${shelf(330, '#4a4e69')}
      <defs><radialGradient id="lampGlow"><stop offset="0" stop-color="#ffd166" stop-opacity=".45"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></radialGradient></defs><circle cx="800" cy="120" r="420" fill="url(#lampGlow)"/><path d="M800 0 V70" stroke="#c9ada7" stroke-width="6"/><path d="M760 70 H840 L820 110 H780Z" fill="#ffd166"/>
      ${interior(0.4)}`;
  return `<rect width="1600" height="900" fill="#ffe3c2"/><rect y="600" width="1600" height="300" fill="#f4a259"/>
    ${win(1180, '#a8dadc')}${shelf(330, '#c98b54')}
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${i * 200} 0 L${i * 200 + 100} 60 L${i * 200 + 200} 0" fill="${i % 2 ? '#ff8fab' : '#ffd166'}"/>`).join('')}
    ${interior(0)}`;
}

/** Speaker accent colours (name plate, box trim, voice pitch). */
const VOICE: Record<string, { c: string; hz: number }> = {
  may: { c: '#ff7a6b', hz: 640 },
  khoi: { c: '#22a699', hz: 420 },
  vy: { c: '#e56b8f', hz: 760 },
  teo: { c: '#6fae1f', hz: 880 },
  suong: { c: '#6f9a7c', hz: 330 },
  bot: { c: '#f08a24', hz: 1150 },
};
const voice = (s: string) => VOICE[s] ?? VOICE.may;

/** Ambient particle + light preset per backdrop / illustration. */
type Amb = 'dust' | 'firefly' | 'smoke' | 'petal' | 'ember' | 'sparkle' | 'office';
const AMB_BG: Record<string, Amb> = { shop: 'dust', night: 'firefly', burnt: 'smoke', office: 'office' };
const AMB_CG: Record<string, Amb> = { office: 'office', gate: 'petal', altar: 'ember', fridge: 'sparkle', 'fridge-1': 'sparkle' };
const MOOD: Record<Amb, string> = { dust: 'warm', petal: 'warm', sparkle: 'warm', firefly: 'cool', office: 'cold', smoke: 'dark', ember: 'candle' };

/** Manga-style emote bubbles that pop over a portrait when the emotion changes. */
const EMOTE: Partial<Record<Emotion, string>> = {
  happy: `<path d="M20 44 V14 L40 9 V38" fill="none" stroke="#3a2b3f" stroke-width="4" stroke-linecap="round"/><ellipse cx="15" cy="45" rx="7" ry="5.5" fill="#ffd166" stroke="#3a2b3f" stroke-width="3"/><ellipse cx="35" cy="39" rx="7" ry="5.5" fill="#ffd166" stroke="#3a2b3f" stroke-width="3"/><path d="M52 12 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#fff3b0" stroke="#3a2b3f" stroke-width="2"/>`,
  shock: `<path d="M30 2 L37 18 L55 10 L46 27 L62 34 L45 39 L52 58 L35 46 L26 62 L22 44 L4 50 L15 34 L0 22 L19 20 L14 4 Z" fill="#ffd166" stroke="#3a2b3f" stroke-width="3" stroke-linejoin="round"/><path d="M31 18 L30 36" stroke="#e63946" stroke-width="6" stroke-linecap="round"/><circle cx="30" cy="45" r="3.6" fill="#e63946"/>`,
  sad: `<path d="M14 26 a10 10 0 0 1 12 -12 a13 13 0 0 1 24 4 a9 9 0 0 1 0 18 H16 a9 9 0 0 1 -2 -10z" fill="#cfe3f2" stroke="#3a2b3f" stroke-width="3"/><path d="M22 42 l-3 8 M34 42 l-3 8 M46 42 l-3 8" stroke="#5aa9e6" stroke-width="3.5" stroke-linecap="round"/>`,
  angry: `<g stroke="#e63946" stroke-width="5" fill="none" stroke-linecap="round"><path d="M10 26 Q26 26 26 10"/><path d="M36 10 Q36 26 52 26"/><path d="M52 36 Q36 36 36 52"/><path d="M26 52 Q26 36 10 36"/></g>`,
  tender: `<path d="M31 54 C8 38 4 24 12 16 C19 9 28 12 31 20 C34 12 43 9 50 16 C58 24 54 38 31 54Z" fill="#ff8fab" stroke="#3a2b3f" stroke-width="3"/><path d="M18 22 q3 -5 8 -4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  smug: `<path d="M31 4 l6 17 18 2 -14 11 5 18 -15 -10 -15 10 5 -18 -14 -11 18 -2z" fill="#fff3b0" stroke="#3a2b3f" stroke-width="3" stroke-linejoin="round"/>`,
  tired: `<path d="M6 14 h50 a6 6 0 0 1 6 6 v18 a6 6 0 0 1 -6 6 h-30 l-10 10 v-10 h-10 a6 6 0 0 1 -6 -6 v-18 a6 6 0 0 1 6 -6z" fill="#fff" stroke="#3a2b3f" stroke-width="3"/><circle cx="20" cy="29" r="3.5" fill="#3a2b3f"/><circle cx="31" cy="29" r="3.5" fill="#3a2b3f"/><circle cx="42" cy="29" r="3.5" fill="#3a2b3f"/>`,
};

/** Title shown when a scene starts: big card for month open/close, a small corner chip for weekly scenes. */
function sceneTitle(id: string): { big: boolean; kicker: string; title: string; sub: string } | null {
  let m = /^w(\d+)-(open|close)$/.exec(id);
  if (m) return { big: true, kicker: t('levels.world', { n: m[1] }), title: t(`world.${m[1]}`), sub: t(m[2] === 'open' ? 'story.open' : 'story.close') };
  m = /^(\d+)-(\d+)-pre$/.exec(id);
  if (m) return { big: false, kicker: t('levels.world', { n: m[1] }), title: t('brief.day', { n: m[2] }), sub: t(`world.${m[1]}`) };
  return null;
}

const CORNER = `<path d="M2 26 Q2 2 26 2" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="10" cy="10" r="4" fill="currentColor"/><path d="M2 40 Q8 34 4 30 M40 2 Q34 8 30 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`;
const NEXT_ICON = `<svg viewBox="0 0 40 30"><path d="M8 24 a7 7 0 0 1 1 -14 a10 10 0 0 1 19 -2 a8 8 0 0 1 4 16z" fill="#fff" stroke="currentColor" stroke-width="3"/><path d="M15 15 l5 4 5 -4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;

const reduceMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

interface LogEntry {
  s: string;
  text: string;
}

export class StoryView {
  private el: HTMLElement;
  private queue: string[] = [];
  private lines: StoryLine[] = [];
  private bgId = '';
  private cgId = '';
  private ambId = '';
  private i = 0;
  private shown = 0;
  private revealed = 0;
  private full = '';
  private glyphs: HTMLElement[] = [];
  private card = 0;
  private auto = false;
  private autoWait = 0;
  private log: LogEntry[] = [];
  private logOpen = false;
  private lastEmo: Record<string, string> = {};
  private done: () => void = () => {};
  active = false;

  constructor(
    parent: HTMLElement,
    private input: Input,
  ) {
    this.el = document.createElement('div');
    this.el.className = 'story hidden';
    parent.appendChild(this.el);
    this.el.addEventListener('click', (e) => {
      const tg = e.target as HTMLElement;
      if (tg.closest('.ctl .skip')) return this.finishScene();
      if (tg.closest('.ctl .auto')) return this.toggleAuto();
      if (tg.closest('.ctl .logb')) return this.toggleLog();
      if (this.logOpen) return this.toggleLog();
      this.advance();
    });
    // parallax: layers drift against the pointer
    this.el.addEventListener('pointermove', (e) => {
      if (reduceMotion()) return;
      const r = this.el.getBoundingClientRect();
      this.el.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      this.el.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    });
    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (e.code === 'KeyA') this.toggleAuto();
      else if (e.code === 'KeyL') this.toggleLog();
    });
  }

  /** Play scenes in order, then call `done`. Unknown ids are ignored. */
  play(ids: string[], done: () => void): void {
    this.queue = ids.filter((id) => SCENES[id]);
    this.done = done;
    if (!this.queue.length) {
      done();
      return;
    }
    this.active = true;
    this.log = [];
    this.lastEmo = {};
    this.el.classList.remove('hidden');
    this.nextScene();
  }

  private nextScene() {
    const id = this.queue.shift();
    if (!id) {
      this.active = false;
      this.logOpen = false;
      this.el.classList.add('hidden');
      this.done();
      return;
    }
    const sc = SCENES[id];
    this.lines = sc.lines;
    this.i = 0;
    this.bgId = sc.bg;
    this.cgId = '-';
    this.ambId = '';
    this.el.classList.remove('cg');
    this.el.innerHTML = `<div class="stage">
        <svg class="bgblur" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"></svg>
        <div class="lbg"><svg class="bg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"></svg></div>
        <div class="amb"></div>
        <div class="light"></div>
        <div class="lpor"><div class="por left"><div class="pic"></div><div class="emote"></div></div><div class="por right"><div class="pic"></div><div class="emote"></div></div></div>
      </div>
      <div class="bars"><i></i><i></i></div>
      <div class="flash"></div>
      <div class="box">
        ${['tl', 'tr', 'bl', 'br'].map((c) => `<svg class="orn ${c}" viewBox="0 0 42 42">${CORNER}</svg>`).join('')}
        <div class="name"><b></b></div>
        <p class="text"></p>
        <div class="next">${NEXT_ICON}</div>
        <div class="foot"><span class="hint"></span>
          <div class="ctl"><button class="btn auto">▶ ${t('story.auto')}</button><button class="btn logb">☰ ${t('story.log')}</button><button class="btn skip">${t('story.skip')} ⏭</button></div></div>
      </div>
      <div class="chip"></div>
      <div class="card"></div>
      <div class="backlog"><h3>${t('story.log')}</h3><div class="entries"></div></div>`;
    this.el.querySelector('.auto')!.classList.toggle('on', this.auto);
    this.showTitle(id);
    this.showLine();
  }

  private showTitle(id: string) {
    const ti = sceneTitle(id);
    this.card = 0;
    if (!ti) return;
    if (ti.big) {
      const c = this.el.querySelector('.card') as HTMLElement;
      c.innerHTML = `<div class="k">${ti.kicker}</div><div class="t">${ti.title}</div>
        <svg class="rule" viewBox="0 0 300 24"><path d="M10 12 H120 M180 12 H290" stroke="currentColor" stroke-width="2"/><path d="M134 16 a6 6 0 0 1 2 -9 a8 8 0 0 1 15 -1 a6 6 0 0 1 4 11z" fill="currentColor"/></svg>
        <div class="s">${ti.sub}</div>`;
      c.classList.add('show');
      this.el.classList.add('carding');
      this.card = 2.6;
      audio.play('star');
    } else {
      const c = this.el.querySelector('.chip') as HTMLElement;
      c.innerHTML = `<span>${ti.kicker}</span><b>${ti.title}</b><em>${ti.sub}</em>`;
      c.classList.add('show');
      setTimeout(() => c.classList.remove('show'), 3200);
    }
  }

  private closeCard() {
    this.card = 0;
    this.el.querySelector('.card')?.classList.remove('show');
    this.el.classList.remove('carding');
  }

  private setAmbience() {
    const amb: Amb = (this.cgId && AMB_CG[this.cgId]) || AMB_BG[this.bgId] || 'dust';
    if (amb === this.ambId) return;
    this.ambId = amb;
    const box = this.el.querySelector('.amb') as HTMLElement;
    box.className = `amb ${amb}`;
    (this.el.querySelector('.light') as HTMLElement).className = `light ${MOOD[amb]}`;
    if (reduceMotion()) return (box.innerHTML = '');
    const n = amb === 'firefly' ? 22 : amb === 'smoke' ? 10 : amb === 'petal' ? 26 : 30;
    let h = '';
    for (let k = 0; k < n; k++) {
      const r = (a: number, b: number) => (a + Math.random() * (b - a)).toFixed(2);
      h += `<i style="left:${r(0, 100)}%;top:${r(0, 100)}%;--s:${r(0.5, 1.4)};--d:${r(6, 16)}s;--dl:-${r(0, 16)}s;--sx:${r(-60, 60)}px;--rot:${r(-200, 200)}deg"></i>`;
    }
    box.innerHTML = h;
  }

  private showLine() {
    const ln = this.lines[this.i];
    // full-screen illustration for this line (portraits hide while it shows)
    const want = ln.cg ?? '';
    if (want !== this.cgId) {
      const bg = this.el.querySelector('.bg') as SVGElement;
      bg.innerHTML = want ? cg(want) : backdrop(this.bgId);
      // blurred copy of the illustration fills the letterbox gutters
      (this.el.querySelector('.bgblur') as SVGElement).innerHTML = want ? bg.innerHTML : '';
      // illustrations show whole (letterboxed above the text box); plain backdrops fill the screen
      bg.setAttribute('preserveAspectRatio', want ? 'xMidYMid meet' : 'xMidYMid slice');
      bg.classList.remove('swap');
      void (bg as unknown as HTMLElement).getBoundingClientRect();
      bg.classList.add('swap');
      this.el.classList.toggle('cg', !!want);
      this.cgId = want;
      this.setAmbience();
    }
    const narr = ln.s === 'narr';
    const left = SIDE_LEFT.has(ln.s);
    const box = this.el.querySelector('.box') as HTMLElement;
    box.classList.toggle('narr', narr);
    box.classList.toggle('from-right', !narr && !left);
    if (!narr) box.style.setProperty('--sc', voice(ln.s).c);
    const name = this.el.querySelector('.name') as HTMLElement;
    if (!narr && name.dataset.s !== ln.s) {
      name.querySelector('b')!.textContent = t(`char.${ln.s}`);
      name.dataset.s = ln.s;
      name.classList.remove('in');
      void name.offsetWidth;
      name.classList.add('in');
    }
    if (narr) name.dataset.s = '';
    const slot = this.el.querySelector(left ? '.por.left' : '.por.right') as HTMLElement;
    const other = this.el.querySelector(left ? '.por.right' : '.por.left') as HTMLElement;
    const emo = (ln.e ?? 'neutral') as Emotion;
    if (!narr) {
      const key = `${ln.s}:${emo}`;
      if (slot.dataset.key !== key) {
        const changed = !slot.dataset.key?.startsWith(ln.s + ':');
        (slot.querySelector('.pic') as HTMLElement).innerHTML = portrait(ln.s, emo);
        slot.dataset.key = key;
        slot.style.setProperty('--sc', voice(ln.s).c);
        this.restart(slot, changed ? 'enter' : 'bump');
      }
      if (this.lastEmo[ln.s] !== emo) {
        this.lastEmo[ln.s] = emo;
        const em = slot.querySelector('.emote') as HTMLElement;
        em.innerHTML = EMOTE[emo] ? `<svg viewBox="0 0 64 64">${EMOTE[emo]}</svg>` : '';
        if (EMOTE[emo]) this.restart(em, 'pop');
      }
      slot.classList.add('talk');
      slot.classList.remove('dim');
      other.classList.remove('talk');
      other.classList.add('dim');
    } else {
      slot.classList.add('dim');
      other.classList.add('dim');
      slot.classList.remove('talk');
      other.classList.remove('talk');
    }
    this.full = (getLang() === 'vi' ? ln.vi : ln.en).normalize('NFC');
    this.log.push({ s: ln.s, text: this.full });
    // one span per glyph so each can fade/rise in; spaces stay text so lines still wrap at words
    const text = this.el.querySelector('.text') as HTMLElement;
    text.innerHTML = Array.from(this.full)
      .map((ch) => (ch === ' ' ? ' ' : `<span class="ch">${ch.replace(/[<&]/g, (c) => (c === '<' ? '&lt;' : '&amp;'))}</span>`))
      .join('');
    this.glyphs = Array.from(text.querySelectorAll('.ch'));
    this.shown = 0;
    this.revealed = 0;
    this.autoWait = 0;
    this.renderText();
    this.renderHint();
    if (emo === 'shock' || emo === 'angry') {
      this.restart(this.el.querySelector('.stage') as HTMLElement, 'shake');
      this.restart(this.el.querySelector('.flash') as HTMLElement, emo === 'shock' ? 'white' : 'red');
    }
  }

  private restart(el: HTMLElement, cls: string) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  /** Glyph count revealed so far (spaces don't count, matching this.glyphs). */
  private renderText() {
    const target = Math.min(this.glyphs.length, Math.floor(this.shown));
    const ln = this.lines[this.i];
    for (let k = this.revealed; k < target; k++) {
      this.glyphs[k].classList.add('on');
      // voice blip every other letter, pitch per speaker (narration stays silent)
      if (ln.s !== 'narr' && k % 2 === 0 && /\p{L}/u.test(this.glyphs[k].textContent ?? '')) audio.blip(voice(ln.s).hz * (0.94 + Math.random() * 0.12));
    }
    this.revealed = Math.max(this.revealed, target);
    const finished = this.revealed >= this.glyphs.length;
    this.el.querySelector('.box')!.classList.toggle('done', finished);
  }

  private renderHint() {
    const pad = this.input.lastDevice === 'gamepad';
    const st = this.input.lastPadStyle;
    (this.el.querySelector('.hint') as HTMLElement).innerHTML = t('story.hint', {
      next: `<kbd>${pad ? padLabel(st, 0) : 'Enter'}</kbd>`,
      skip: `<kbd>${pad ? padLabel(st, 1) : 'Esc'}</kbd>`,
    });
  }

  private toggleAuto() {
    this.auto = !this.auto;
    this.el.querySelector('.auto')?.classList.toggle('on', this.auto);
    audio.play('ui');
  }

  private toggleLog() {
    this.logOpen = !this.logOpen;
    const b = this.el.querySelector('.backlog') as HTMLElement;
    if (this.logOpen) {
      b.querySelector('.entries')!.innerHTML = this.log
        .map((e) => (e.s === 'narr' ? `<p class="n">${e.text}</p>` : `<p><b style="color:${voice(e.s).c}">${t(`char.${e.s}`)}</b>${e.text}</p>`))
        .join('');
      requestAnimationFrame(() => {
        const en = b.querySelector('.entries') as HTMLElement;
        en.scrollTop = en.scrollHeight;
      });
    }
    b.classList.toggle('show', this.logOpen);
    audio.play('ui');
  }

  private advance() {
    if (!this.active || this.logOpen) return;
    if (this.card > 0) return this.closeCard();
    if (this.revealed < this.glyphs.length) {
      this.shown = this.glyphs.length;
      this.glyphs.forEach((g) => g.classList.add('on', 'fast'));
      this.revealed = this.glyphs.length;
      this.renderText();
      return;
    }
    audio.play('ui');
    this.i++;
    if (this.i >= this.lines.length) this.nextScene();
    else this.showLine();
  }

  /** Skip the rest of the current scene. */
  private finishScene() {
    audio.play('ui');
    this.closeCard();
    this.nextScene();
  }

  /** Call every frame while active. */
  update(dt: number): void {
    if (!this.active) return;
    if (this.card > 0) {
      this.card -= dt;
      if (this.card <= 0) this.closeCard();
    } else if (this.revealed < this.glyphs.length) {
      this.shown = Math.min(this.glyphs.length, this.shown + dt * 42);
      this.renderText();
    } else if (this.auto && !this.logOpen) {
      this.autoWait += dt;
      if (this.autoWait > 1.2 + this.full.length * 0.035) this.advance();
    }
    if (this.input.menu('confirm')) {
      if (this.logOpen) this.toggleLog();
      else this.advance();
    } else if (this.input.menu('back')) {
      if (this.logOpen) this.toggleLog();
      else this.finishScene();
    }
  }
}
