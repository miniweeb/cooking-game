// Menu screens (title, briefing, pause, results). Fully keyboard-navigable.
import { getLang, t } from '../core/i18n';
import { keyLabel, type Input } from '../core/input';
import type { Action } from '../core/input';
import { defaultParts } from '../game/data';
import { recipeChains } from '../game/recipeSteps';
import type { LevelData } from '../game/types';
import { icon } from './icons';
import { audio } from '../audio/audio';

const TOOL_ICON: Record<string, string> = { sifter: 't_sifter', board: 't_board', mixer: 't_mixer', oven: 't_oven' };

export interface MenuItem {
  label: string;
  action: () => void;
  cls?: string;
}

/** A focusable overlay panel. Arrow keys / WASD move, Enter / Space confirm, Esc = back. */
export class Panel {
  el: HTMLElement;
  private buttons: HTMLButtonElement[] = [];
  private focus = 0;
  onBack: (() => void) | null = null;

  constructor(
    parent: HTMLElement,
    cls: string,
    html: string,
    items: MenuItem[],
    private horizontal = false,
  ) {
    this.el = document.createElement('div');
    this.el.className = `panel ${cls}`;
    this.el.innerHTML = html + `<div class="menu ${horizontal ? 'row' : ''}"></div>`;
    const menu = this.el.querySelector('.menu')!;
    items.forEach((it, i) => {
      const b = document.createElement('button');
      b.className = `btn ${it.cls ?? ''}`;
      b.textContent = it.label;
      b.addEventListener('click', () => {
        audio.unlock();
        audio.play('confirm');
        it.action();
      });
      b.addEventListener('mouseenter', () => this.setFocus(i));
      menu.appendChild(b);
      this.buttons.push(b);
    });
    parent.appendChild(this.el);
    this.setFocus(0);
  }

  setFocus(i: number): void {
    if (!this.buttons.length) return;
    this.focus = (i + this.buttons.length) % this.buttons.length;
    this.buttons.forEach((b, k) => b.classList.toggle('focus', k === this.focus));
  }

  /** Handle navigation; returns true if input consumed. */
  handle(input: Input): void {
    const prev = this.horizontal ? ['ArrowLeft', 'KeyA'] : ['ArrowUp', 'KeyW'];
    const next = this.horizontal ? ['ArrowRight', 'KeyD'] : ['ArrowDown', 'KeyS'];
    if (prev.some((k) => input.pressedCode(k))) {
      this.setFocus(this.focus - 1);
      audio.play('ui');
    }
    if (next.some((k) => input.pressedCode(k))) {
      this.setFocus(this.focus + 1);
      audio.play('ui');
    }
    if (['Enter', 'Space', 'NumpadEnter'].some((k) => input.pressedCode(k))) this.buttons[this.focus]?.click();
    if (input.pressedCode('Escape') && this.onBack) {
      audio.play('ui');
      this.onBack();
    }
  }

  destroy(): void {
    this.el.remove();
  }
}

export function titleHtml(): string {
  return `<div class="logo">
      <div class="logo-cloud">${icon('strawberry_cake', 'icon huge')}</div>
      <h1>${t('game.title')}</h1>
      <p class="sub">${t('game.subtitle')}</p>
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
              return `<span class="arrow">→</span><span class="tool" title="${t(`station.${tk.id}`)}">${icon(TOOL_ICON[tk.id] ?? 't_plate', 'icon small')}</span><span class="arrow">→</span>`;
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

export function controlsHtml(input: Input, players: number): string {
  const rows: [Action | 'move', string][] = [
    ['move', 'ctl.move'],
    ['pick', 'ctl.pick'],
    ['use', 'ctl.use'],
    ['dash', 'ctl.dash'],
    ['throw', 'ctl.throw'],
    ['swap', 'ctl.swap'],
    ['pause', 'ctl.pause'],
  ];
  const keys = (p: number, a: Action | 'move') => {
    const b = input.bindings[p];
    const codes = a === 'move' ? [b.up[0], b.left[0], b.down[0], b.right[0]] : b[a].slice(0, 1);
    return codes.filter(Boolean).map((c) => `<kbd>${keyLabel(c)}</kbd>`).join('');
  };
  const cols = players === 2 ? [0, 1] : [0];
  return `<table class="controls">${rows
    .filter(([a]) => !(players === 2 && a === 'swap'))
    .map(([a, k]) => `<tr><td>${t(k)}</td>${cols.map((p) => `<td>${keys(p, a) || '—'}</td>`).join('')}</tr>`)
    .join('')}</table>`;
}

export function briefHtml(level: LevelData, input: Input, players: number): string {
  const day = (level.world - 1) * 5 + level.index;
  return `<div class="brief">
    <h2>${t('brief.day', { n: day })} · ${level.id}</h2>
    <div class="brief-grid">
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
        ${controlsHtml(input, players)}
      </section>
    </div>
  </div>`;
}

export function resultHtml(score: number, stars: number, delivered: number, failed: number, tips: number, pass: boolean): string {
  const st = [0, 1, 2].map((i) => `<span class="rstar ${i < stars ? 'on' : ''}" style="--d:${0.3 + i * 0.35}s">${icon(i < stars ? 'star' : 'starEmpty', 'icon huge')}</span>`).join('');
  return `<h2>${t('result.title')}</h2>
    <div class="rstars">${st}</div>
    <p class="verdict ${pass ? 'good' : 'bad'}">${t(pass ? 'result.pass' : 'result.fail')}</p>
    <table class="stats">
      <tr><td>${t('result.delivered')}</td><td>${delivered}</td></tr>
      <tr><td>${t('result.failed')}</td><td>${failed}</td></tr>
      <tr><td>${t('result.tips')}</td><td>${tips}</td></tr>
      <tr class="total"><td>${t('result.score')}</td><td>${score}</td></tr>
    </table>`;
}

export const langLabel = (): string => `${t('menu.language')}: ${getLang() === 'vi' ? 'Tiếng Việt' : 'English'}`;
