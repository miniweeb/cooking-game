// Menu screens (title, briefing, pause, results). Fully keyboard-navigable.
import { getLang, t } from '../core/i18n';
import { keyLabel, padLabel, type Device, type Input } from '../core/input';
import type { Action } from '../core/input';
import { defaultParts } from '../game/data';
import { recipeChains } from '../game/recipeSteps';
import type { LevelData } from '../game/types';
import { icon, toolIcon } from './icons';
import { audio } from '../audio/audio';
import { ripple } from './fx';


export interface MenuItem {
  label?: string | (() => string);
  /** confirm action */
  action?: () => void;
  /** left / right on a vertical list (sliders, toggles) */
  adjust?: (d: -1 | 1) => void;
  /** value shown on the right, re-read on every refresh */
  value?: () => string;
  cls?: string;
  /** custom inner HTML instead of a label */
  html?: () => string;
  title?: string;
}

export interface PanelOptions {
  horizontal?: boolean;
  /** grid navigation with this many columns */
  cols?: number;
  focus?: number;
  /** extra HTML placed after the menu */
  footer?: string;
}

/** A focusable overlay panel, fully usable by keyboard, gamepad or mouse. */
export class Panel {
  el: HTMLElement;
  private buttons: HTMLButtonElement[] = [];
  private focus = 0;
  onBack: (() => void) | null = null;
  onTab: ((d: -1 | 1) => void) | null = null;
  /** called every frame before navigation (custom per-screen input) */
  onTick: (() => void) | null = null;
  private opts: PanelOptions;

  constructor(
    parent: HTMLElement,
    cls: string,
    html: string,
    private items: MenuItem[],
    opts: PanelOptions | boolean = {},
  ) {
    this.opts = typeof opts === 'boolean' ? { horizontal: opts } : opts;
    this.el = document.createElement('div');
    this.el.className = `panel ${cls}`;
    const cols = this.opts.cols;
    this.el.innerHTML =
      html +
      `<div class="menu ${this.opts.horizontal ? 'row' : ''} ${cols ? 'grid' : ''}" ${cols ? `style="grid-template-columns:repeat(${cols},1fr)"` : ''}></div>` +
      (this.opts.footer ?? '');
    const menu = this.el.querySelector('.menu')!;
    items.forEach((it, i) => {
      const b = document.createElement('button');
      b.className = `btn ${it.cls ?? ''} ${it.value || it.adjust ? 'opt' : ''}`;
      if (it.title) b.title = it.title;
      b.style.setProperty('--i', String(i));
      b.addEventListener('pointerdown', (e) => ripple(b, e.clientX, e.clientY));
      b.addEventListener('click', (e) => {
        audio.unlock();
        if (it.adjust && !it.action) {
          const r = b.getBoundingClientRect();
          this.adjust(i, (e as MouseEvent).clientX < r.left + r.width / 2 ? -1 : 1);
          return;
        }
        if (!it.action) return;
        audio.play('confirm');
        it.action();
      });
      b.addEventListener('mouseenter', () => {
        if (this.focus !== i) audio.play('hover');
        this.setFocus(i);
      });
      menu.appendChild(b);
      this.buttons.push(b);
    });
    this.refresh();
    parent.appendChild(this.el);
    this.setFocus(this.opts.focus ?? 0);
  }

  get focused(): number {
    return this.focus;
  }

  /** Re-render labels and values (after a setting changed). */
  refresh(): void {
    this.items.forEach((it, i) => {
      const b = this.buttons[i];
      if (it.html) b.innerHTML = it.html();
      else {
        const label = (typeof it.label === 'function' ? it.label() : it.label) ?? '';
        b.innerHTML = it.value
          ? `<span class="opt-label">${label}</span><span class="opt-value">${it.adjust ? '<i>‹</i>' : ''}${it.value()}${it.adjust ? '<i>›</i>' : ''}</span>`
          : label;
      }
    });
  }

  private adjust(i: number, d: -1 | 1) {
    const it = this.items[i];
    if (!it?.adjust) return;
    it.adjust(d);
    audio.play('ui');
    this.refresh();
  }

  setFocus(i: number): void {
    if (!this.buttons.length) return;
    this.focus = (i + this.buttons.length) % this.buttons.length;
    this.buttons.forEach((b, k) => b.classList.toggle('focus', k === this.focus));
    this.buttons[this.focus].scrollIntoView?.({ block: 'nearest' });
  }

  private move(d: number) {
    this.setFocus(this.focus + d);
    audio.play('ui');
  }

  private setFocusSound(i: number) {
    this.setFocus(i);
    audio.play('ui');
  }

  handle(input: Input): void {
    this.onTick?.();
    if (!this.el.isConnected) return;
    const cols = this.opts.cols;
    if (cols) {
      const n = this.buttons.length;
      if (input.menu('left')) this.move(-1);
      if (input.menu('right')) this.move(1);
      if (input.menu('up') && this.focus - cols >= 0) this.move(-cols);
      if (input.menu('down')) this.move(this.focus + cols < n ? cols : 0);
    } else if (this.opts.horizontal) {
      if (input.menu('left') || input.menu('up')) this.move(-1);
      if (input.menu('right') || input.menu('down')) this.move(1);
    } else {
      // a run of `mini` items is laid out as one row: left/right walk it, up/down leave it
      const mini = (k: number) => !!this.items[k]?.cls?.includes('mini');
      const n = this.items.length;
      if (mini(this.focus)) {
        let a = this.focus;
        while (a > 0 && mini(a - 1)) a--;
        let z = this.focus;
        while (z < n - 1 && mini(z + 1)) z++;
        if (input.menu('up')) this.setFocusSound(a - 1);
        if (input.menu('down')) this.setFocusSound(z + 1);
        if (input.menu('left') && this.focus > a) this.move(-1);
        if (input.menu('right') && this.focus < z) this.move(1);
      } else {
        if (input.menu('up')) this.move(-1);
        if (input.menu('down')) this.move(1);
        if (input.menu('left')) this.adjust(this.focus, -1);
        if (input.menu('right')) this.adjust(this.focus, 1);
      }
    }
    if (input.menu('tabL') && this.onTab) this.onTab(-1);
    else if (input.menu('tabR') && this.onTab) this.onTab(1);
    if (input.menu('confirm')) {
      const it = this.items[this.focus];
      if (it?.action) this.buttons[this.focus].click();
      else if (it?.adjust) this.adjust(this.focus, 1);
    } else if (input.menu('back') && this.onBack) {
      audio.play('ui');
      this.onBack();
    }
  }

  destroy(): void {
    this.el.remove();
  }
}

/** Glyph for a binding on the device the player last used. */
/** Glyph for an action on a given device, using the player's own bindings. */
export function bindLabel(input: Input, dev: Device, a: Action): string {
  if (dev.startsWith('pad')) {
    const slot = Number(dev.slice(3));
    const style = input.connectedPads()[slot]?.style ?? input.lastPadStyle;
    const b = input.settings.pads[slot]?.[a]?.[0];
    return b === undefined ? '' : `<kbd class="pad ${style}">${padLabel(style, b)}</kbd>`;
  }
  const c = input.settings.keys[Number(dev.slice(2))]?.[a]?.[0];
  return c ? `<kbd>${keyLabel(c)}</kbd>` : '';
}

export function navHint(input: Input): string {
  const pad = input.lastDevice === 'gamepad';
  const st = input.lastPadStyle;
  const ok = pad ? padLabel(st, 0) : 'Enter';
  const back = pad ? padLabel(st, 1) : 'Esc';
  return `<p class="nav-hint">${t('hint.nav', { ok: `<kbd>${ok}</kbd>`, back: `<kbd>${back}</kbd>` })}</p>`;
}

export function titleHtml(): string {
  return `<div class="logo">
      <div class="logo-cloud">${icon('strawberry_cake', 'icon huge')}</div>
      <h1>${t('game.title')}</h1>
    </div>`;
}

function chainHtml(recipe: string): string {
  const rows = recipeChains(recipe)
    .map(
      (chain) =>
        `<div class="chain">${chain
          .map((tk) => {
            if (tk.kind === 'plus') return '<span class="plus">+</span>';
            if (tk.kind === 'tool')
              return `<span class="arrow">→</span><span class="tool" title="${t(`station.${tk.id}`)}">${icon(toolIcon(tk.id), 'icon small')}</span><span class="arrow">→</span>`;
            return `<span class="food" title="${t(`food.${tk.id}`)}">${icon(tk.id, 'icon')}</span>`;
          })
          .join('')}</div>`,
    )
    .join('');
  return `<div class="recipe-card">
      <div class="recipe-head">${icon(recipe, 'icon big')}<b>${t(`recipe.${recipe}`)}</b></div>
      ${rows}
      <div class="chain final">${defaultParts(recipe).map((p) => icon(p, 'icon')).join('<span class="plus">+</span>')}<span class="arrow">→</span>${icon('t_plate', 'icon')}<span class="arrow">→</span>${icon('t_serve', 'icon')}</div>
    </div>`;
}

export function controlsHtml(input: Input, players: number, soloChefs = 2): string {
  const rows: [Action | 'move', string][] = [
    ['move', 'ctl.move'],
    ['pick', 'ctl.pick'],
    ['use', 'ctl.use'],
    ['dash', 'ctl.dash'],
    ['throw', 'ctl.throw'],
    ['swap', 'ctl.swap'],
    ['pause', 'ctl.pause'],
  ];
  const keys = (dev: Device, a: Action | 'move') => {
    if (a !== 'move') return bindLabel(input, dev, a);
    if (dev.startsWith('pad')) return `<kbd class="pad">${t('ctl.stick')}</kbd>`;
    const b = input.settings.keys[Number(dev.slice(2))];
    return [b.up[0], b.left[0], b.down[0], b.right[0]].filter(Boolean).map((c) => `<kbd>${keyLabel(c)}</kbd>`).join('');
  };
  // solo: show the device last used; multiplayer: one column per player's device
  const cols: Device[] = players > 1 ? input.seats.map((d) => d[0]) : [input.lastDevice === 'gamepad' ? 'pad0' : 'kb0'];
  const head = players > 1 ? `<tr class="head"><td></td>${cols.map((_d, i) => `<td>P${i + 1}</td>`).join('')}</tr>` : '';
  return `<table class="controls">${head}${rows
    .filter(([a]) => !(players > 1 && a === 'swap') && !(players === 1 && soloChefs === 1 && a === 'swap'))
    .map(([a, k]) => `<tr><td>${t(k)}</td>${cols.map((d) => `<td>${keys(d, a) || '—'}</td>`).join('')}</tr>`)
    .join('')}</table>`;
}

export function briefHtml(level: LevelData, input: Input, players: number, soloChefs = 2): string {
  const day = (level.world - 1) * 5 + level.index;
  return `<div class="brief">
    <h2>${t('brief.day', { n: day })} · ${level.id}</h2>
    <div class="brief-grid ${players > 1 ? 'multi' : ''}">
      <section>
        <h3>${t('brief.goal')}</h3>
        <p>${t('brief.goalText', { s1: level.stars[0] })}</p>
        <div class="stars-row">${level.stars.map((s) => `<span>${icon('star', 'icon small')}${s}</span>`).join('')}</div>
        <h3>${t('brief.recipes')}</h3>
        <div class="recipes">${level.orders.pool.map(chainHtml).join('')}</div>
        <p class="tip">${t('brief.tip')}</p>
      </section>
      <section>
        <h3>${t('brief.controls')}</h3>
        ${controlsHtml(input, players, soloChefs)}
      </section>
    </div>
  </div>`;
}

export function resultHtml(score: number, stars: number, delivered: number, failed: number, tips: number, pass: boolean, best = false, coins = 0): string {
  const st = [0, 1, 2].map((i) => `<span class="rstar ${i < stars ? 'on' : ''}" style="--d:${0.3 + i * 0.35}s">${icon(i < stars ? 'star' : 'starEmpty', 'icon huge')}</span>`).join('');
  return `<h2>${t('result.title')}</h2>
    <div class="rstars">${st}</div>
    <p class="verdict ${pass ? 'good' : 'bad'}">${t(pass ? 'result.pass' : 'result.fail')}</p>
    <table class="stats">
      <tr><td>${t('result.delivered')}</td><td>${delivered}</td></tr>
      <tr><td>${t('result.failed')}</td><td>${failed}</td></tr>
      <tr><td>${t('result.tips')}</td><td>${tips}</td></tr>
      <tr class="total"><td>${t('result.score')}</td><td>${score}</td></tr>
    </table>${coins ? `<p class="coins-earned">${icon('coin', 'icon small')} ${t('result.coins', { n: coins })}</p>` : ''}${best ? `<p class="best">${t('result.best')}</p>` : ''}`;
}

export const langLabel = (): string => `${t('menu.language')}: ${getLang() === 'vi' ? 'Tiếng Việt' : 'English'}`;

const MINI_ICONS: Record<string, string> = {
  basket: '<path d="M4 10h16l-1.8 9H5.8z" fill="#f4a259"/><path d="M8 10l3-5M16 10l-3-5" fill="none"/><path d="M8 13v3M12 13v3M16 13v3" fill="none"/>',
  shirt: '<path d="M9 4l3 2 3-2 5 3-2 4-2-1v10H8V10l-2 1-2-4z" fill="#ff8fa3"/>',
  trophy: '<path d="M7 4h10v4a5 5 0 0 1-10 0z" fill="#ffd23f"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" fill="none"/><path d="M12 13v4M8 20h8v-3H8z" fill="#ffd23f"/>',
  gear: '<circle cx="12" cy="12" r="3.2" fill="#fff"/><path d="M12 3l1.6 2.4 2.8-.8.6 2.8 2.6 1.2-1.2 2.6 1.2 2.6-2.6 1.2-.6 2.8-2.8-.8L12 21l-1.6-2.4-2.8.8-.6-2.8-2.6-1.2L5.6 12 4.4 9.4 7 8.2l.6-2.8 2.8.8z" fill="#7bdcb5"/><circle cx="12" cy="12" r="3.2" fill="#fff"/>',
  globe: '<circle cx="12" cy="12" r="8.5" fill="#8ecae6"/><path d="M3.5 12h17M12 3.5c-3 3-3 14 0 17M12 3.5c3 3 3 14 0 17" fill="none"/>',
};

/** Small square title-screen button: drawn icon + short label. */
export function miniHtml(icon: string, label: string): string {
  return `<svg viewBox="0 0 24 24" class="mini-ico" stroke="#3a2b3f" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${MINI_ICONS[icon]}</svg><span>${label}</span>`;
}
