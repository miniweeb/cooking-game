// Illustrated dialogue scenes: backdrop + speaker portrait + 2-line text box. Skippable, keyboard/gamepad/mouse.
import { audio } from '../audio/audio';
import { getLang, t } from '../core/i18n';
import { padLabel, type Input } from '../core/input';
import { SCENES } from '../game/story';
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
      <circle cx="800" cy="120" r="300" fill="#ffd166" opacity=".12"/><path d="M800 0 V70" stroke="#c9ada7" stroke-width="6"/><path d="M760 70 H840 L820 110 H780Z" fill="#ffd166"/>
      ${interior(0.4)}`;
  return `<rect width="1600" height="900" fill="#ffe3c2"/><rect y="600" width="1600" height="300" fill="#f4a259"/>
    ${win(1180, '#a8dadc')}${shelf(330, '#c98b54')}
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${i * 200} 0 L${i * 200 + 100} 60 L${i * 200 + 200} 0" fill="${i % 2 ? '#ff8fab' : '#ffd166'}"/>`).join('')}
    ${interior(0)}`;
}

export class StoryView {
  private el: HTMLElement;
  private queue: string[] = [];
  private lines: { s: string; e?: string; vi: string; en: string; cg?: string }[] = [];
  private bgId = '';
  private cgId = '';
  private i = 0;
  private shown = 0;
  private full = '';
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
      if ((e.target as HTMLElement).closest('.skip')) this.finishScene();
      else this.advance();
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
    this.el.classList.remove('hidden');
    this.nextScene();
  }

  private nextScene() {
    const id = this.queue.shift();
    if (!id) {
      this.active = false;
      this.el.classList.add('hidden');
      this.done();
      return;
    }
    const sc = SCENES[id];
    this.lines = sc.lines;
    this.i = 0;
    this.bgId = sc.bg;
    this.cgId = '';
    this.el.classList.remove('cg');
    this.el.innerHTML = `<svg class="bg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${backdrop(sc.bg)}</svg>
      <div class="por left"></div><div class="por right"></div>
      <div class="box"><div class="name"></div><p class="text"></p><div class="foot"><span class="hint"></span><button class="btn skip">${t('story.skip')}</button></div></div>`;
    this.showLine();
  }

  private showLine() {
    const ln = this.lines[this.i];
    // full-screen illustration for this line (portraits hide while it shows)
    const want = ln.cg ?? '';
    if (want !== this.cgId) {
      const bg = this.el.querySelector('.bg') as SVGElement;
      bg.innerHTML = want ? cg(want) : backdrop(this.bgId);
      // illustrations show whole (letterboxed above the text box); plain backdrops fill the screen
      bg.setAttribute('preserveAspectRatio', want ? 'xMidYMid meet' : 'xMidYMid slice');
      bg.classList.remove('swap');
      void (bg as unknown as HTMLElement).getBoundingClientRect();
      bg.classList.add('swap');
      this.el.classList.toggle('cg', !!want);
      this.cgId = want;
    }
    const narr = ln.s === 'narr';
    const left = SIDE_LEFT.has(ln.s);
    const box = this.el.querySelector('.box')!;
    box.classList.toggle('narr', narr);
    box.classList.toggle('from-right', !narr && !left);
    const name = this.el.querySelector('.name') as HTMLElement;
    name.textContent = narr ? '' : t(`char.${ln.s}`);
    name.style.display = narr ? 'none' : '';
    const slot = this.el.querySelector(left ? '.por.left' : '.por.right') as HTMLElement;
    const other = this.el.querySelector(left ? '.por.right' : '.por.left') as HTMLElement;
    if (!narr) {
      const key = `${ln.s}:${ln.e ?? 'neutral'}`;
      if (slot.dataset.key !== key) {
        const changed = !slot.dataset.key?.startsWith(ln.s + ':');
        slot.innerHTML = portrait(ln.s, (ln.e ?? 'neutral') as Emotion);
        slot.dataset.key = key;
        if (changed) {
          slot.classList.remove('enter');
          void slot.offsetWidth;
          slot.classList.add('enter');
        } else {
          slot.classList.remove('bump');
          void slot.offsetWidth;
          slot.classList.add('bump');
        }
      }
      slot.classList.add('talk');
      slot.classList.remove('dim');
      other.classList.remove('talk');
      other.classList.add('dim');
    } else {
      slot.classList.add('dim');
      other.classList.add('dim');
    }
    this.full = getLang() === 'vi' ? ln.vi : ln.en;
    this.shown = 0;
    this.renderText();
    this.renderHint();
    if (!narr) audio.play('ui');
    if (ln.e === 'shock' || ln.e === 'angry') {
      this.el.classList.remove('shake');
      void this.el.offsetWidth;
      this.el.classList.add('shake');
    }
  }

  private renderText() {
    const el = this.el.querySelector('.text') as HTMLElement;
    el.textContent = this.full.slice(0, Math.floor(this.shown));
    el.classList.toggle('done', this.shown >= this.full.length);
  }

  private renderHint() {
    const pad = this.input.lastDevice === 'gamepad';
    const st = this.input.lastPadStyle;
    (this.el.querySelector('.hint') as HTMLElement).innerHTML = t('story.hint', {
      next: `<kbd>${pad ? padLabel(st, 0) : 'Enter'}</kbd>`,
      skip: `<kbd>${pad ? padLabel(st, 1) : 'Esc'}</kbd>`,
    });
  }

  private advance() {
    if (!this.active) return;
    if (this.shown < this.full.length) {
      this.shown = this.full.length;
      this.renderText();
      return;
    }
    this.i++;
    if (this.i >= this.lines.length) this.nextScene();
    else this.showLine();
  }

  /** Skip the rest of the current scene. */
  private finishScene() {
    audio.play('ui');
    this.nextScene();
  }

  /** Call every frame while active. */
  update(dt: number): void {
    if (!this.active) return;
    if (this.shown < this.full.length) {
      this.shown = Math.min(this.full.length, this.shown + dt * 55);
      this.renderText();
    }
    if (this.input.menu('confirm')) this.advance();
    else if (this.input.menu('back')) this.finishScene();
  }
}
