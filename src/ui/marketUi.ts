// HTML overlay for the market street: top bar, stall info card, action prompt.
import { getLang, t } from '../core/i18n';
import { icon } from './icons';
import { STALLS, fmtLeft, growth, plantById, ripeAt, stallLevel, vendorOf, type StallData } from '../game/market';
import type { GardenPlot } from '../core/save';

const BAR_MAX = 100; // grams per 100 g

function bar(label: string, g: number, cls: string): string {
  const w = Math.max(2, Math.min(100, (g / BAR_MAX) * 100));
  return `<div class="mk-bar ${cls}"><span class="mk-bl">${label}</span><span class="mk-track"><i style="width:${w}%"></i></span><b>${String(g).replace('.', getLang() === 'vi' ? ',' : '.')} g</b></div>`;
}

export function stallCardHtml(d: StallData, open: boolean): string {
  const lang = getLang();
  const name = t(`food.${d.food}`);
  const head = `<div class="mk-head">${icon(d.food, 'icon big')}<h3>${name}</h3></div>`;
  if (!open) {
    const lv = stallLevel(d.food);
    return `${head}<p class="mk-locked">🔒 ${lv ? t('market.lockedCard', { day: lv }) : t('market.soonCard')}</p>`;
  }
  const n = d.n;
  return `${head}
    <div class="mk-sub">${t('market.nutrition')}${n.approx ? ` · ${t('market.approx')}` : ''}</div>
    <div class="mk-kcal"><b>${n.kcal}</b> kcal</div>
    ${bar(t('market.protein'), n.protein, 'p')}${bar(t('market.fat'), n.fat, 'f')}${bar(t('market.carbs'), n.carbs, 'c')}
    ${n.extra ? `<div class="mk-extra">${n.extra[lang]}</div>` : ''}
    <div class="mk-sub">${t('market.dishes')}</div>
    <div class="mk-dishes">${d.dishes[lang].map((x) => `<span>${x}</span>`).join('')}</div>
    <p class="mk-fact">💡 ${d.fact[lang]}</p>`;
}

export function plotPromptHtml(plot: GardenPlot | null, owned: boolean, buyable: boolean, price: number, key: string, now: number): string {
  if (!owned) return buyable ? t('garden.buy', { key, price }) : t('garden.buyFirst');
  if (!plot) return t('garden.plant', { key });
  if (growth(plot, now) >= 1) return t('garden.harvest', { key });
  if (!plot.w) return t('garden.water', { key, left: fmtLeft(ripeAt(plot) - now) });
  return t('garden.growing', { name: t(`plant.${plantById(plot.plant)?.id ?? plot.plant}`), left: fmtLeft(ripeAt(plot) - now) });
}

export const vendorName = (stall: number): string => vendorOf(stall).name[getLang()];

/** A vendor greeting with the food name dropped in (lower-cased mid-sentence in Vietnamese). */
export function greeting(stall: number, n: number): string {
  const key = `market.greet.${n % 6}`;
  const food = t(`food.${STALLS[stall].food}`);
  const raw = t(key, { food: '\u0000' });
  const mid = !raw.startsWith('\u0000');
  return raw.replace('\u0000', mid && getLang() === 'vi' ? food.charAt(0).toLowerCase() + food.slice(1) : food);
}

/** Header of the talk panel: vendor name tag + what they say. */
export function talkHtml(stall: number, line: string): string {
  return `<div class="vt-head"><span class="vt-name">${vendorName(stall)}</span><span class="vt-stall">${t('market.stallOf', { food: t(`food.${STALLS[stall].food}`) })}</span></div><p class="vt-line">${line}</p>`;
}

export class MarketUi {
  el: HTMLElement;
  private card: HTMLElement;
  private prompt: HTMLElement;
  private coins: HTMLElement;
  private hint: HTMLElement;
  private bubble: HTMLElement;
  private lastCard = '';

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'market-ui';
    this.el.innerHTML = `<div class="mk-top"><span class="mk-title"></span><span class="mk-coins"></span></div>
      <div class="mk-card"></div><div class="mk-bubble"></div><div class="mk-prompt"></div><div class="mk-hint"></div>`;
    this.bubble = this.el.querySelector('.mk-bubble')!;
    this.card = this.el.querySelector('.mk-card')!;
    this.prompt = this.el.querySelector('.mk-prompt')!;
    this.coins = this.el.querySelector('.mk-coins')!;
    this.hint = this.el.querySelector('.mk-hint')!;
    parent.appendChild(this.el);
  }

  setTop(coins: number, hint: string): void {
    this.el.querySelector('.mk-title')!.textContent = t('market.title');
    this.coins.innerHTML = `${icon('coin', 'icon')} ${coins}`;
    this.hint.innerHTML = hint;
  }

  showStall(index: number | null, open: boolean): void {
    const key = index === null ? '' : `${index}:${open}:${getLang()}`;
    if (key === this.lastCard) return;
    this.lastCard = key;
    this.card.classList.toggle('show', index !== null);
    if (index !== null) this.card.innerHTML = stallCardHtml(STALLS[index], open);
  }

  /** Speech bubble at a screen point (null hides it). */
  setBubble(text: string | null, x = 0, y = 0): void {
    this.bubble.classList.toggle('show', !!text);
    if (!text) return;
    if (this.bubble.textContent !== text) this.bubble.textContent = text;
    this.bubble.style.left = `${x}px`;
    this.bubble.style.top = `${y}px`;
  }

  setPrompt(html: string): void {
    if (this.prompt.innerHTML !== html) this.prompt.innerHTML = html;
    this.prompt.classList.toggle('show', !!html);
  }

  destroy(): void {
    this.el.remove();
  }
}
