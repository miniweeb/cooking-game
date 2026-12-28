// In-game HTML overlay: orders, score, timer, progress bars, toasts.
import { t } from '../core/i18n';
import type { Game } from '../game/sim';
import type { GameEvent } from '../game/types';
import type { SceneView } from '../render/scene';
import { COUNTER_H } from '../render/models';
import { icon } from './icons';
import { bump, burst } from './fx';

export class Hud {
  root: HTMLElement;
  private ordersEl: HTMLElement;
  private scoreEl: HTMLElement;
  private comboEl: HTMLElement;
  private timerEl: HTMLElement;
  private toastEl: HTMLElement;
  private markers: HTMLElement;
  private orderCards = new Map<number, HTMLElement>();
  private bars = new Map<string, HTMLElement>();
  private toastTimer = 0;
  private shownScore = 0;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'hud';
    this.root.innerHTML = `
      <div class="orders"></div>
      <div class="score-box">${icon('coin')}<span class="score">0</span><span class="combo"></span>
        <div class="star-track"><i class="fill"></i>${[0, 1, 2].map((k) => `<b class="mark m${k}">${icon('starEmpty', 'icon small')}<em></em></b>`).join('')}</div>
      </div>
      <div class="timer-box">${icon('clock')}<span class="timer">0:00</span></div>
      <div class="markers"></div>
      <div class="toast"></div>`;
    parent.appendChild(this.root);
    this.ordersEl = this.root.querySelector('.orders')!;
    this.scoreEl = this.root.querySelector('.score')!;
    this.comboEl = this.root.querySelector('.combo')!;
    this.timerEl = this.root.querySelector('.timer')!;
    this.toastEl = this.root.querySelector('.toast')!;
    this.markers = this.root.querySelector('.markers')!;
  }

  private starsKey = '';
  private litStars = -1;

  /** Score track with the 1/2/3-star thresholds of this level. */
  private updateStars(game: Game) {
    const th = game.level.stars;
    const max = th[2] * 1.08;
    const key = th.join(',');
    const track = this.root.querySelector('.star-track')!;
    if (key !== this.starsKey) {
      this.starsKey = key;
      this.litStars = -1;
      track.querySelectorAll<HTMLElement>('.mark').forEach((m, k) => {
        m.style.left = `${(th[k] / max) * 100}%`;
        m.querySelector('em')!.textContent = String(th[k]);
      });
    }
    (track.querySelector('.fill') as HTMLElement).style.width = `${Math.min(100, (this.shownScore / max) * 100)}%`;
    const lit = th.filter((v) => game.score >= v).length;
    if (lit !== this.litStars) {
      track.querySelectorAll<HTMLElement>('.mark').forEach((m, k) => {
        const on = k < lit;
        if (on !== m.classList.contains('on')) {
          m.classList.toggle('on', on);
          m.querySelector('.icon')!.outerHTML = icon(on ? 'star' : 'starEmpty', 'icon small');
        }
      });
      this.litStars = lit;
    }
  }

  reset(): void {
    this.starsKey = '';
    this.guideEl?.classList.remove('show');
    this.guideKey = '';
    this.ordersEl.innerHTML = '';
    this.markers.innerHTML = '';
    this.orderCards.clear();
    this.bars.clear();
    this.shownScore = 0;
    this.toastEl.classList.remove('show');
  }

  show(v: boolean): void {
    this.root.style.display = v ? '' : 'none';
  }

  toast(text: string, kind: 'info' | 'good' | 'bad' = 'info', dur = 1.8): void {
    this.toastEl.textContent = text;
    this.toastEl.className = `toast show ${kind}`;
    this.toastTimer = dur;
  }

  popup(view: SceneView, x: number, y: number, text: string, cls = 'good'): void {
    const p = view.project(x, COUNTER_H + 0.8, y);
    const el = document.createElement('div');
    el.className = `popup ${cls}`;
    if (cls === 'good') el.innerHTML = `${icon('coin', 'icon')}<span>${text}</span>`;
    else el.textContent = text;
    el.style.left = `${p.x}px`;
    el.style.top = `${p.y}px`;
    this.root.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  }

  onEvents(events: GameEvent[], game: Game, view: SceneView): void {
    for (const e of events) {
      switch (e.type) {
        case 'serve': {
          const st = game.stations[e.station];
          this.popup(view, st.x, st.y, `+${e.points + e.tip}`);
          const box = this.root.querySelector('.score-box');
          bump(box);
          if (box) {
            const r = box.getBoundingClientRect();
            burst(r.left + 28, r.top + r.height / 2, 8, 'coin', 50);
          }
          if (e.combo >= 2) this.toast(t('msg.combo', { n: Math.min(e.combo + 1, 4) }), 'good', 1.2);
          else this.toast(t('msg.perfect'), 'good', 1.2);
          const card = this.orderCards.get(e.order);
          if (card) {
            card.classList.add('done');
            this.orderCards.delete(e.order);
            setTimeout(() => card.remove(), 450);
          }
          break;
        }
        case 'orderExpire': {
          const card = this.orderCards.get(e.order);
          if (card) {
            card.classList.add('expired');
            this.orderCards.delete(e.order);
            setTimeout(() => card.remove(), 600);
          }
          // no toast: the order card fading out already says it
          break;
        }
        case 'orderNew':
          if (game.delivered + game.failed === 0 && game.orders.length === 1) this.toast(t('msg.orderUp'), 'good');
          break;
        case 'reject': {
          const st = game.stations[e.station];
          this.popup(view, st.x, st.y, '✕', 'bad');
          this.toast(t('msg.reject'), 'bad', 1.2);
          break;
        }
        case 'burnWarn':
          this.toast(t('msg.burnWarn'), 'bad', 1.4);
          break;
        case 'burnt':
          this.toast(t('msg.burning'), 'bad');
          break;
        case 'fireStart':
          this.toast(t('msg.fire'), 'bad', 2.4);
          break;
        case 'fireOut':
          if (!game.stations.some((s) => s.fire > 0)) this.toast(t('msg.fireOut'), 'good');
          break;
        case 'timeWarn':
          this.toast(t('msg.hurry'), 'bad');
          break;
        case 'swap':
          this.toast(t('msg.swap', { name: t(`char.${game.chefs[e.chef].character}`) }), 'info', 0.9);
          break;
        case 'end':
          this.toast(t('msg.timeUp'), 'bad', 3);
          break;
      }
    }
  }

  update(game: Game, view: SceneView, dt: number): void {
    this.root.classList.toggle('practice', !!game.practice);
    // orders
    game.orders.forEach((o, i) => {
      let card = this.orderCards.get(o.uid);
      if (!card) {
        card = document.createElement('div');
        card.className = 'order enter';
        card.innerHTML = `<div class="order-main">${icon(o.recipe, 'icon big')}</div>
          <div class="order-parts">${o.parts.map((p) => icon(p, 'icon small')).join('')}</div>
          <div class="order-name"></div>
          <div class="order-bar"><i></i></div>`;
        this.ordersEl.appendChild(card);
        this.orderCards.set(o.uid, card);
        requestAnimationFrame(() => card!.classList.remove('enter'));
      }
      (card.querySelector('.order-name') as HTMLElement).textContent = t(`recipe.${o.recipe}`);
      const ratio = Math.max(0, o.timeLeft / o.timeTotal);
      const bar = card.querySelector('.order-bar i') as HTMLElement;
      bar.style.width = `${ratio * 100}%`;
      bar.style.background = ratio > 0.5 ? '#52b788' : ratio > 0.25 ? '#ffb703' : '#e63946';
      card.classList.toggle('urgent', ratio < 0.25);
      card.style.order = String(i);
    });

    // score with count-up
    this.shownScore += (game.score - this.shownScore) * Math.min(1, dt * 8);
    if (Math.abs(game.score - this.shownScore) < 0.5) this.shownScore = game.score;
    this.scoreEl.textContent = String(Math.round(this.shownScore));
    this.updateStars(game);
    const mult = Math.min(game.combo + 1, 4);
    this.comboEl.textContent = game.combo > 0 ? t('hud.combo', { n: mult }) : '';
    this.comboEl.className = `combo m${mult}`;

    const s = Math.ceil(game.timeLeft);
    this.timerEl.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    this.timerEl.parentElement!.classList.toggle('low', game.timeLeft <= 30);

    // progress bars / warnings over stations
    const live = new Set<string>();
    for (const st of game.stations) {
      const pr = game.progressOf(st);
      const key = `p${st.id}`;
      if (pr) {
        live.add(key);
        const el = this.bar(key, pr.kind === 'burn' ? 'bar burn' : 'bar');
        const p = view.stationTop(st);
        el.style.transform = `translate(${p.x}px, ${p.y}px)`;
        (el.firstElementChild as HTMLElement).style.width = `${Math.min(1, pr.value) * 100}%`;
      }
      // contents bubble for mixer and plates
      const bubbleKey = `b${st.id}`;
      let contents: string[] = [];
      if (st.type === 'mixer' && st.mixer) contents = st.mixer.out ? [st.mixer.out] : st.mixer.contents;
      else if (st.item && (st.item.type === 'plate' || st.item.type === 'tin' || st.item.type === 'bowl') && st.item.contents.length) contents = st.item.contents;
      if (contents.length) {
        live.add(bubbleKey);
        const el = this.bar(bubbleKey, 'bubble');
        const sig = contents.join(',');
        if (el.dataset.sig !== sig) {
          el.dataset.sig = sig;
          el.innerHTML = contents.map((c) => icon(c, 'icon small')).join('');
        }
        const p = view.project(st.x, COUNTER_H + (pr ? 1.35 : 1.0), st.y);
        el.style.transform = `translate(${p.x}px, ${p.y}px)`;
      }
      if (st.fire > 0) {
        const fk = `f${st.id}`;
        live.add(fk);
        const el = this.bar(fk, 'firemark');
        if (!el.innerHTML) el.innerHTML = icon('fire', 'icon');
        const p = view.project(st.x, COUNTER_H + 1.6, st.y);
        el.style.transform = `translate(${p.x}px, ${p.y}px)`;
      }
    }
    // held plate contents over chefs
    game.chefs.forEach((c, i) => {
      if (c.held && (c.held.type === 'plate' || c.held.type === 'tin') && c.held.contents.length) {
        const k = `c${i}`;
        live.add(k);
        const el = this.bar(k, 'bubble');
        const sig = c.held.contents.join(',');
        if (el.dataset.sig !== sig) {
          el.dataset.sig = sig;
          el.innerHTML = c.held.contents.map((f) => icon(f, 'icon small')).join('');
        }
        const p = view.project(c.x, 1.9, c.y);
        el.style.transform = `translate(${p.x}px, ${p.y}px)`;
      }
    });
    for (const [k, el] of this.bars) {
      if (!live.has(k) && k !== 'guideArrow') {
        el.remove();
        this.bars.delete(k);
      }
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.remove('show');
    }
  }

  private guideEl: HTMLElement | null = null;
  private guideKey = '';

  /** Practice / tutorial hint card plus a bouncing arrow over the target station. */
  setGuide(html: string | null, target: { x: number; y: number } | null, view: SceneView): void {
    if (!this.guideEl) {
      this.guideEl = document.createElement('div');
      this.guideEl.className = 'guide';
      this.root.appendChild(this.guideEl);
    }
    if (html === null) {
      this.guideEl.classList.remove('show');
      this.guideKey = '';
    } else if (html !== this.guideKey) {
      this.guideKey = html;
      this.guideEl.innerHTML = html;
      this.guideEl.classList.remove('show', 'flash');
      void this.guideEl.offsetWidth;
      this.guideEl.classList.add('show', 'flash');
    }
    const arrow = this.bar('guideArrow', 'guide-arrow');
    if (!arrow.innerHTML) arrow.innerHTML = '<span>▼</span>';
    arrow.style.display = target && html !== null ? '' : 'none';
    if (target) {
      const p = view.project(target.x, COUNTER_H + 1.5, target.y);
      arrow.style.transform = `translate(${p.x}px, ${p.y}px)`;
    }
  }

  private bar(key: string, cls: string): HTMLElement {
    let el = this.bars.get(key);
    if (!el) {
      el = document.createElement('div');
      el.className = `marker ${cls}`;
      if (cls.startsWith('bar')) el.innerHTML = '<i></i>';
      this.markers.appendChild(el);
      this.bars.set(key, el);
    } else if (el.className !== `marker ${cls}`) {
      el.className = `marker ${cls}`;
    }
    return el;
  }
}
