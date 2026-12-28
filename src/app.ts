// Application flow: title -> briefing -> play -> results, plus pause.
import { audio } from './audio/audio';
import { getLang, onLangChange, setLang, t } from './core/i18n';
import { Input } from './core/input';
import { LEVELS, levelIds } from './game/levels';
import { Game, type Snapshot } from './game/sim';
import { Bot } from './game/bot';
import { Peer, WrongCode, contentVersion, type NetMsg } from './net/peer';
import { FOODS } from './game/data';
import { labLevel } from './game/lab';
import { RECIPES } from './game/data';
import { emptyInput, type GameEvent, type PlayerInput } from './game/types';
import { SceneView } from './render/scene';
import { Hud } from './ui/hud';
import { SaveStore } from './core/save';
import { portrait } from './ui/portraits';
import { burst, confetti, countUp, wipe } from './ui/fx';
import { Panel, bindLabel, briefHtml, langLabel, miniHtml, navHint, resultHtml, titleHtml } from './ui/screens';
import { icon } from './ui/icons';
import { nextStep } from './game/guide';
import { applyRun, grantAchievements, skinOf, type RunResult } from './game/meta';
import { MarketScene, type MarketState } from './render/market';
import { MarketUi, greeting, plotPromptHtml, stallCardHtml, talkHtml, vendorName } from './ui/marketUi';
import { PLANTS, PLOT_PRICES, QUIZ_REWARD, STALLS, answerQuiz, quizDone, quizFor, today, water, buyPlot, gardenUnlocked, growth, harvest, plant, plantById, stallLevel, stallOpen, streetStalls, GATE_X, type Spot } from './game/market';
import { defaultSettings, sanitizeSettings, type GameSettings } from './core/settings';
import { StoryView } from './ui/storyView';
import { scenesAfter, scenesBefore, worldScenes } from './game/story';
import { cycleChar, resolveChars } from './game/chars';
import { LOAN, REPAY, TEO_DAY_PRICE, TEO_WEEK_PRICE, answerLoan, hireTeo, loanAsk, repayLoan, teoTick } from './game/helpers';
import { CHARACTERS, backupDue, isUnlocked, achievementsMenu, levelSelect, lobbyMenu, nameMenu, partySummary, shopMenu, settingsMenu, slotsMenu, type MenuHost } from './ui/menus';

type Mode = 'title' | 'menu' | 'brief' | 'countdown' | 'play' | 'pause' | 'result' | 'market';
const STEP = 1 / 60;

export class App implements MenuHost {
  input = new Input();
  settings: GameSettings = defaultSettings();
  private muted = false;
  private noticeEl: HTMLElement;
  private noticeTimer = 0;
  private deviceSig = '';
  private rebuild: (() => void) | null = null;
  private story!: StoryView;
  private practiceDone = false;
  private run = { washed: 0, fireOut: 0, catches: 0, burnt: 0, bestCombo: 0 };
  private movedFrom: { x: number; y: number } | null = null;
  private view: SceneView;
  private hud: Hud;
  ui: HTMLElement;
  private game: Game | null = null;
  private levelId = levelIds()[0];
  get players(): number {
    return this.net ? 2 : this.settings.party.players;
  }
  // ---- online co-op (host runs the match; guest sends input, draws the host's snapshots)
  private net: Peer | null = null;
  private netSnapPrev = new Map<number, string>();
  private netEvents: GameEvent[] = [];
  private netSnapTimer = 0;
  private netSnapAge = 0;
  private netSentEnd = false;
  private guestIn: PlayerInput | null = null;
  private pendingSnaps: { s: Snapshot; ev: GameEvent[] }[] = [];
  private get isGuest(): boolean {
    return !!this.net && !this.net.host;
  }
  private mode: Mode = 'title';
  private panel: Panel | null = null;
  private market: MarketScene | null = null;
  private marketUi: MarketUi | null = null;
  /** the invisible panel that owns Esc while walking the market (other panels = a sub-menu is open) */
  private marketGhost: Panel | null = null;
  private marketTick = 0;
  private greetFor = -1;
  private greetN = 0;
  private acc = 0;
  private last = performance.now();
  private countdown = 0;
  private resultShown = false;
  private bot: Bot | null = null;
  save = new SaveStore();
  private newBest = false;
  private params = new URLSearchParams(location.search);

  /** online guest: the characters the host picked */
  private netChars: string[] | null = null;
  /** Room code from a shared #join= link, consumed by the first title screen. */
  private joinLink: string | null = null;

  constructor(root: HTMLElement) {
    if (location.hash.startsWith('#join=')) {
      this.joinLink = decodeURIComponent(location.hash.slice(6));
      history.replaceState(null, '', location.pathname + location.search);
    }
    const stage = document.createElement('div');
    stage.className = 'stage';
    root.appendChild(stage);
    this.view = new SceneView(stage);
    this.ui = document.createElement('div');
    this.ui.className = 'ui';
    root.appendChild(this.ui);
    this.hud = new Hud(this.ui);
    this.hud.show(false);
    // attract-mode kitchen behind the title
    this.game = new Game(LEVELS[this.levelId], { seed: 1 });
    this.view.build(this.game);
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'KeyM' || e.repeat || this.input.capture || this.input.padCapture) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      this.muted = !this.muted;
      this.applySettings();
      this.notify(t(this.muted ? 'menu.muted' : 'menu.unmuted'));
    });
    // tab hidden / screen locked / app switched: silence everything, and pause a solo match
    const onHide = () => {
      if (document.hidden) {
        void audio.ctx?.suspend();
        if ((this.mode === 'play' || this.mode === 'countdown') && !this.net && !this.bot) this.showPause();
      } else if (audio.ctx?.state === 'suspended') void audio.ctx.resume();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', () => void audio.ctx?.suspend());
    // ask the browser not to evict the save when the disk fills up (no prompt in most browsers)
    void navigator.storage?.persist?.().catch(() => false);
    window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
    window.addEventListener('keydown', () => audio.unlock(), { once: true });
    this.story = new StoryView(this.ui, this.input);
    for (const c of CHARACTERS) this.view.skins[c] = skinOf(this.save.slot(), c);
    this.noticeEl = document.createElement('div');
    this.noticeEl.className = 'notice';
    this.ui.appendChild(this.noticeEl);
    this.settings = sanitizeSettings(this.save.loadSettingsRaw());
    setLang(this.settings.lang);
    this.applySettings();
    onLangChange(() => {
      this.settings.lang = getLang();
      this.applySettings();
      this.rebuild?.();
    });
    this.input.onPadChange = (connected) => {
      if (this.mode === 'play' || this.mode === 'countdown') {
        this.showPause();
        this.notify(t(connected ? 'pad.connected' : 'pad.disconnected'), connected ? 'good' : 'bad');
      } else this.notify(t(connected ? 'pad.connectedMenu' : 'pad.disconnectedMenu'), connected ? 'good' : 'bad');
    };
    if (this.save.recovered) setTimeout(() => this.notify(t('slot.recovered'), 'bad'), 300);
    const lv = this.params.get('level');
    if (lv && LEVELS[lv]) this.levelId = lv;
    if (this.params.has('lab')) {
      const pool = this.params.get('lab') ? this.params.get('lab')!.split(',') : Object.keys(RECIPES);
      LEVELS.lab = labLevel(pool, 600);
      this.levelId = 'lab';
    }
    if (this.params.has('autostart') || this.params.has('bot')) {
      this.startBrief();
      if (!this.params.has('brief')) this.beginCountdown();
    } else {
      // try to start sound right away; only browsers that block autoplay get the "press any key" screen
      audio.unlock();
      if (audio.running || (navigator.webdriver && !this.params.has('splash'))) this.showTitle();
      else this.showSplash();
    }
    requestAnimationFrame((ts) => this.frame(ts));
  }

  // ---------------------------------------------------------------- host API
  setPanel(p: Panel | null): void {
    this.panel?.destroy();
    this.panel = p;
  }

  notify(msg: string, kind: 'info' | 'good' | 'bad' = 'info'): void {
    if (!msg) {
      this.noticeEl.classList.remove('show');
      return;
    }
    this.noticeEl.textContent = msg;
    this.noticeEl.className = `notice show ${kind}`;
    this.noticeTimer = 2.6;
  }

  applySettings(): void {
    const s = this.settings;
    this.input.settings = s.input;
    document.documentElement.style.setProperty('--ui-scale', String(s.textScale));
    audio.setVolumes(this.muted ? 0 : s.music, this.muted ? 0 : s.sfx);
    this.view.screenShake = s.shake;
    this.save.saveSettings(s);
  }

  startLevel(id: string): void {
    this.levelId = id;
    if (this.net?.host) return this.netStart();
    wipe(() => this.playStory(scenesBefore(id), () => this.startBrief()));
  }

  /** Play unseen scenes (all of them when `replay`), marking them seen. */
  private playStory(ids: string[], then: () => void, replay = false) {
    const seen = this.save.slot()?.scenesSeen ?? [];
    const list = replay ? ids : ids.filter((s) => !seen.includes(s));
    if (!list.length) return then();
    this.setPanel(null);
    this.rebuild = null;
    this.hud.show(false);
    audio.playTrack('title');
    this.story.play(list, () => {
      if (this.levelId !== 'lab' && !this.bot) for (const s of list) this.save.mark('scenesSeen', s);
      then();
    });
  }

  replayWorld(world: number): void {
    const seen = this.save.slot()?.scenesSeen ?? [];
    this.playStory(worldScenes(world).filter((s) => seen.includes(s)), () => this.showLevels(world), true);
  }

  /** Show a menu screen and remember how to rebuild it (language / device change). */
  private screen(mode: Mode, build: (focus?: number) => Panel) {
    this.mode = mode;
    if (mode === 'title' || mode === 'menu' || mode === 'market') audio.playTrack('title');
    this.hud.show(false);
    this.rebuild = () => this.setPanel(build(this.panel?.focused));
    this.setPanel(build());
  }

  // ---------------------------------------------------------------- screens
  // ---------------------------------------------------------------- market + garden
  private marketState(): MarketState {
    const slot = this.save.current();
    const unlocked = (id: string) => isUnlocked(this.save, id);
    return {
      street: streetStalls(unlocked),
      open: STALLS.map((d) => stallOpen(d.food, unlocked)),
      lockLabel: STALLS.map((d) => {
        const lv = stallLevel(d.food);
        return lv ? t('market.locked', { day: lv }) : t('market.soon');
      }),
      stallName: (food) => t(`food.${food}`),
      gardenOpen: gardenUnlocked(slot),
      gardenLabel: t('garden.name'),
      gardenLock: t('garden.locked'),
      plots: slot.garden.plots,
      plotSize: slot.garden.size,
      plotPrice: (i) => t('garden.price', { price: PLOT_PRICES[i] }),
      now: Date.now(),
    };
  }

  private showMarket() {
    this.hud.show(false);
    if (!this.market) {
      this.market = new MarketScene(skinOf(this.save.slot(), 'may'));
      this.market.refresh(this.marketState());
      this.market.pos.set(0.5, 0);
      this.market.snapCamera();
    }
    if (!this.marketUi) this.marketUi = new MarketUi(this.ui);
    this.screen('market', () => {
      this.market?.refresh(this.marketState());
      const p = new Panel(this.ui, 'ghost', '', []);
      p.onBack = () => this.askLeaveMarket();
      this.marketGhost = p;
      return p;
    });
  }

  /** Esc in the market asks first, so closing a chat with one Esc too many doesn't dump you on the title. */
  private askLeaveMarket() {
    const stay = () => this.setPanel(this.marketGhost);
    const p = new Panel(this.ui, 'vendor-talk', `<div class="vt-line">${t('market.leaveQ')}</div>`, [
      { label: t('market.stay'), action: stay },
      { label: t('market.leave'), action: () => this.leaveMarket() },
    ]);
    p.onBack = stay;
    this.swapMarketPanel(p);
  }

  private leaveMarket() {
    this.marketUi?.destroy();
    this.marketUi = null;
    this.market?.dispose();
    this.market = null;
    this.marketGhost = null;
    this.view.resize();
    this.showTitle();
  }

  private marketKey(): string {
    return bindLabel(this.input, this.input.lastDevice === 'gamepad' ? 'pad0' : 'kb0', 'pick');
  }

  private updateMarket(dt: number) {
    const m = this.market!;
    const ui = this.marketUi!;
    const walking = this.panel === this.marketGhost && !this.story.active;
    const inp = walking ? this.input.read(0) : null;
    const slot = this.save.current();
    const spot = m.update(dt, inp?.moveX ?? 0, inp?.moveY ?? 0, gardenUnlocked(slot));
    const back = bindLabel(this.input, this.input.lastDevice === 'gamepad' ? 'pad0' : 'kb0', 'pause');
    ui.setTop(slot.coins, t('market.hint', { back }));
    const now = Date.now();
    const w = this.view.renderer.domElement.clientWidth;
    const h = this.view.renderer.domElement.clientHeight;
    ui.showStall(null, false);
    if (spot?.kind === 'stall') {
      const open = stallOpen(STALLS[spot.index].food, (id) => isUnlocked(this.save, id));
      if (open) {
        if (this.greetFor !== spot.index) {
          this.greetFor = spot.index;
          this.greetN = Math.floor(Math.random() * 6);
        }
        const p = m.screenPos(spot, w, h, 2.45);
        ui.setBubble(walking ? greeting(spot.index, this.greetN) : null, p.x, p.y);
        ui.setPrompt(walking ? t('market.talk', { key: this.marketKey(), name: vendorName(spot.index) }) : '');
      } else {
        ui.setBubble(null);
        const lv = stallLevel(STALLS[spot.index].food);
        ui.setPrompt(lv ? t('market.closedPrompt', { day: lv }) : t('market.soonPrompt'));
      }
    } else {
      this.greetFor = -1;
      ui.setBubble(null);
      if (spot?.kind === 'plot') {
        const owned = spot.index < slot.garden.size;
        ui.setPrompt(walking ? plotPromptHtml(slot.garden.plots[spot.index] ?? null, owned, spot.index === slot.garden.size, PLOT_PRICES[spot.index] ?? 0, this.marketKey(), now) : '');
      } else if (spot?.kind === 'gate' && gardenUnlocked(slot)) ui.setPrompt(walking ? t('teo.prompt', { key: this.marketKey() }) : '');
      else ui.setPrompt(!gardenUnlocked(slot) && m.pos.x < GATE_X + 2 ? `🔒 ${t('garden.locked')}` : '');
    }
    if (walking && spot?.kind === 'stall' && (inp!.pick || inp!.useTap) && stallOpen(STALLS[spot.index].food, (id) => isUnlocked(this.save, id))) this.talkTo(spot.index);
    // plants grow while you watch
    this.marketTick += dt;
    if (this.marketTick > 1) {
      this.marketTick = 0;
      this.teoCatchUp();
      if (slot.garden.plots.some((p) => p && growth(p, now) < 1)) m.refreshPlots(this.marketState());
    }
    if (walking && spot?.kind === 'plot' && (inp!.pick || inp!.useTap)) this.plotAction(spot);
    if (walking && spot?.kind === 'gate' && gardenUnlocked(slot) && (inp!.pick || inp!.useTap)) this.teoPanel();
    m.render(this.view.renderer);
  }

  /** Apply Tèo's garden visits since last time and tell the player what he did. */
  private teoCatchUp() {
    const slot = this.save.slot();
    if (!slot) return;
    const r = teoTick(slot, Date.now());
    if (!r.harvests) return;
    this.save.persist();
    this.market?.refreshPlots(this.marketState());
    this.notify(t('teo.report', { n: r.harvests, coins: r.coins }), 'good');
  }

  /** Talk to Tèo at the garden gate: hire him for a day or a week. */
  private teoPanel() {
    const slot = this.save.current();
    const now = Date.now();
    const back = () => this.setPanel(this.marketGhost);
    const left = slot.helpers.teoUntil - now;
    const status = left > 0 ? t('teo.working', { h: Math.ceil(left / 3_600_000) }) : t('teo.idle');
    const hire = (days: 1 | 7) => {
      if (hireTeo(slot, days, Date.now())) {
        audio.play('confirm');
        this.save.persist();
        this.teoCatchUp();
        this.notify(t(days === 7 ? 'teo.hiredWeek' : 'teo.hiredDay'), 'good');
        this.teoPanel();
      } else this.notify(t('garden.noCoins'), 'bad');
    };
    const p = new Panel(
      this.ui,
      'vendor-talk',
      `<div class="talk"><span class="sk-por">${portrait('teo', 'happy', skinOf(slot, 'teo'))}</span><div><b>${t('char.teo')}</b><p>${status}</p><p class="mk-note">${t('teo.note')}</p></div></div>`,
      [
        { label: t('teo.day', { n: TEO_DAY_PRICE }), cls: slot.coins < TEO_DAY_PRICE ? 'disabled' : '', action: () => hire(1) },
        { label: t('teo.week', { n: TEO_WEEK_PRICE }), cls: slot.coins < TEO_WEEK_PRICE ? 'disabled' : '', action: () => hire(7) },
        { label: t('market.bye'), action: back },
      ],
      { footer: navHint(this.input) },
    );
    p.onBack = back;
    this.swapMarketPanel(p);
  }

  /** Vy's loan question (after 2-4) and repayment (after 5-4); then `then`. */
  private vyEvents(cleared: string, then: () => void) {
    const slot = this.save.slot();
    if (!slot || this.net || this.bot) return then();
    const paid = repayLoan(slot, cleared);
    if (paid) {
      this.save.persist();
      this.notify(t('vy.repaid', { n: paid }), 'good');
      audio.play('star');
    }
    if (!loanAsk(slot, cleared)) return then();
    const answer = (lend: boolean) => {
      if (!answerLoan(slot, lend)) return this.notify(t('garden.noCoins'), 'bad');
      this.save.persist();
      this.notify(t(lend ? 'vy.lent' : 'vy.refused'), lend ? 'good' : 'info');
      then();
    };
    this.mode = 'menu';
    this.rebuild = null;
    this.hud.show(false);
    this.setPanel(
      new Panel(
        this.ui,
        'vendor-talk',
        `<div class="talk"><span class="sk-por">${portrait('vy', 'sad', skinOf(slot, 'vy'))}</span><div><b>${t('char.vy')}</b><p>${t('vy.ask', { n: LOAN, back: REPAY })}</p></div></div>`,
        [
          { label: t('vy.lend', { n: LOAN }), cls: slot.coins < LOAN ? 'disabled primary' : 'primary', action: () => answer(true) },
          { label: t('vy.refuse'), action: () => answer(false) },
        ],
        { footer: navHint(this.input) },
      ),
    );
  }

  /** Vendor chat: ask about the ingredient, take the daily quiz, or say bye. */
  private talkTo(stall: number, line?: string) {
    const m = this.market!;
    m.talking = stall;
    const slot = this.save.current();
    const food = t(`food.${STALLS[stall].food}`);
    const back = () => {
      m.talking = null;
      this.setPanel(this.marketGhost);
    };
    const done = quizDone(slot, stall);
    const menu = new Panel(
      this.ui,
      'vendor-talk',
      talkHtml(stall, line ?? greeting(stall, this.greetN)),
      [
        { label: t('market.ask', { food }), action: () => this.stallInfo(stall) },
        { label: done ? t('market.quizDone') : t('market.quizBtn', { n: QUIZ_REWARD }), cls: done ? 'disabled' : '', action: done ? undefined : () => this.stallQuiz(stall) },
        { label: t('market.bye'), action: back },
      ],
      { footer: navHint(this.input) },
    );
    menu.onBack = back;
    this.swapMarketPanel(menu);
  }

  private stallInfo(stall: number) {
    const p = new Panel(this.ui, 'vendor-talk info', `<div class="mk-card show inline">${stallCardHtml(STALLS[stall], true)}</div>`, [{ label: t('menu.back'), action: () => this.talkTo(stall) }], {
      footer: navHint(this.input),
    });
    p.onBack = () => this.talkTo(stall);
    this.swapMarketPanel(p);
  }

  private stallQuiz(stall: number) {
    const slot = this.save.current();
    const q = quizFor(stall, getLang() === 'vi' ? 'vi' : 'en', Number(today().replace(/-/g, '')));
    const food = t(`food.${STALLS[stall].food}`);
    const p = new Panel(
      this.ui,
      'vendor-talk',
      talkHtml(stall, t('market.quizQ', { food: getLang() === 'vi' ? food.charAt(0).toLowerCase() + food.slice(1) : food })),
      q.options.map((o, i) => ({
        label: o,
        action: () => {
          const ok = answerQuiz(slot, stall, q, i);
          audio.play(ok ? 'star' : 'reject');
          this.save.persist();
          for (const a of grantAchievements(slot)) this.notify(t('ach.unlocked', { name: t(`ach.${a.id}.name`), n: a.reward }), 'good');
          this.talkTo(stall, ok ? t('market.right', { n: QUIZ_REWARD }) : t('market.wrong', { a: q.options[q.answer] }));
        },
      })),
      { footer: navHint(this.input) },
    );
    p.onBack = () => this.talkTo(stall);
    this.swapMarketPanel(p);
  }

  /** Show a market sub-panel without destroying the invisible walking panel. */
  private swapMarketPanel(p: Panel) {
    if (this.panel && this.panel !== this.marketGhost) this.panel.destroy();
    this.panel = p;
  }

  private plotAction(spot: Spot) {
    const slot = this.save.current();
    const i = spot.index;
    const now = Date.now();
    const done = (msg: string, kind: 'good' | 'bad' = 'good') => {
      this.save.persist();
      for (const a of grantAchievements(slot)) this.notify(t('ach.unlocked', { name: t(`ach.${a.id}.name`), n: a.reward }), 'good');
      this.market?.refreshPlots(this.marketState());
      this.notify(msg, kind);
    };
    if (i >= slot.garden.size) {
      if (i !== slot.garden.size) return this.notify(t('garden.buyFirst'), 'bad');
      const r = buyPlot(slot);
      if (r.ok) {
        audio.play('confirm');
        done(t('garden.bought'));
      } else this.notify(t('garden.noCoins'), 'bad');
      return;
    }
    const p = slot.garden.plots[i];
    if (p && growth(p, now) >= 1) {
      const name = t(`plant.${p.plant}`);
      const r = harvest(slot, i, now);
      if (r.ok) {
        audio.play('serve');
        done(t('garden.harvested', { name, n: r.coins }));
      }
      return;
    }
    if (p) {
      if (water(slot, i, now).ok) {
        audio.play('wash');
        this.market?.splash(i);
        done(t('garden.watered'));
      }
      return;
    }
    // empty plot: pick a seed
    const menu = new Panel(
      this.ui,
      'seed-menu',
      `<h2>${t('garden.pick')}</h2><p class="mk-note">${t('garden.note')}</p>`,
      [
        ...PLANTS.map((pd) => ({
          html: () =>
            `<span class="seed-dot" style="background:${pd.color}"></span><b>${t(`plant.${pd.id}`)}</b><span class="seed-info">${t('garden.seedRow', { price: pd.seed, min: pd.minutes, coins: pd.coins })}</span>`,
          cls: slot.coins < pd.seed ? 'seed disabled' : 'seed',
          action: () => {
            const r = plant(slot, i, pd.id, Date.now());
            this.setPanel(this.marketGhost);
            if (r.ok) {
              audio.play('place');
              done(t('garden.planted', { name: t(`plant.${plantById(pd.id)!.id}`) }));
            } else this.notify(t('garden.noCoins'), 'bad');
          },
        })),
        { label: t('menu.back'), action: () => this.setPanel(this.marketGhost) },
      ],
      { footer: navHint(this.input) },
    );
    menu.onBack = () => this.setPanel(this.marketGhost);
    this.swapMarketPanel(menu);
  }

  /** "Press any key": browsers only allow sound after a user gesture, so ask for one up front. */
  private showSplash() {
    let hit = false;
    const mark = () => {
      hit = true;
      audio.unlock();
    };
    window.addEventListener('keydown', mark, { once: true });
    window.addEventListener('pointerdown', mark, { once: true });
    this.screen('title', () => {
      const p = new Panel(this.ui, 'title splash', `${titleHtml()}<p class="press-any">${t('menu.pressAny')}</p>`, []);
      p.onTick = () => {
        if (this.panel !== p) return;
        if (hit || this.input.menu('confirm')) {
          window.removeEventListener('keydown', mark);
          window.removeEventListener('pointerdown', mark);
          this.showTitle();
        }
      };
      return p;
    });
  }

  private showTitle() {
    const j = this.joinLink;
    if (j) {
      this.joinLink = null;
      this.netJoin(j);
      return;
    }
    this.screen('title', (focus) => {
      const p = new Panel(
        this.ui,
        'title',
        titleHtml(),
        [
          { label: t('menu.play'), action: () => this.play(), cls: 'primary' },
          {
            label: () => t('menu.players'),
            value: () => partySummary(this.settings.party),
            action: () => this.showLobby(),
          },
          { label: t('net.online'), action: () => this.showOnline() },
          { label: `${t('menu.profile', { n: this.save.active + 1 })}${this.save.slot()?.name ? ` · ${this.save.slot()!.name}` : ''}`, action: () => this.showSlots() },
          { html: () => miniHtml('basket', t('menu.market')), cls: 'mini', action: () => this.showMarket() },
          { html: () => miniHtml('shirt', t('menu.shop')), cls: 'mini', action: () => this.screen('menu', (f) => shopMenu(this, 0, () => this.showTitle(), f)) },
          { html: () => miniHtml('trophy', t('menu.achievements')), cls: 'mini', action: () => this.screen('menu', (f) => achievementsMenu(this, () => this.showTitle(), f)) },
          { html: () => miniHtml('gear', t('menu.settings')), cls: 'mini', action: () => this.showSettings(() => this.showTitle()) },
          { html: () => miniHtml('globe', getLang() === 'vi' ? 'Tiếng Việt' : 'English'), cls: 'mini', title: t('menu.language'), action: () => setLang(getLang() === 'vi' ? 'en' : 'vi') },
        ],
        { focus, footer: navHint(this.input) },
      );
      return p;
    });
  }

  private showLevels(world = Number(this.levelId.split('-')[0]) || 1, first?: number) {
    this.screen('menu', (focus) => levelSelect(this, world, () => this.showTitle(), (w) => this.showLevels(w, 0), focus ?? first ?? Math.max(0, Number(this.levelId.split('-')[1]) - 1)));
  }

  /** Play: ask for a name the first time, then pick a day. */
  private play() {
    if (!this.save.current().name) this.screen('menu', () => nameMenu(this, () => this.showLevels()));
    else this.showLevels();
  }

  onSkinsChanged(): void {
    const slot = this.save.slot();
    for (const c of CHARACTERS) this.view.skins[c] = skinOf(slot, c);
    if (this.game) this.view.build(this.game);
  }

  private showLobby() {
    this.screen('menu', (focus) => lobbyMenu(this, () => this.showTitle(), focus));
  }

  private showSlots() {
    this.screen('menu', (focus) => slotsMenu(this, () => this.showTitle(), focus));
  }

  private showSettings(back: () => void) {
    const st = { tab: 0, dev: 0, focus: 0 };
    const prev = this.mode === 'pause' ? 'pause' : 'menu';
    this.screen(prev, (focus) => {
      if (focus !== undefined) st.focus = focus;
      return settingsMenu(this, st, back);
    });
  }

  private newGame(practice?: string, seed = (Math.random() * 1e9) | 0) {
    const party = this.settings.party;
    const players = this.players;
    // online: this machine is one player, on whatever device it uses
    this.input.seats = players === 1 || this.net ? [] : party.devices.slice(0, players).map((d) => [d]);
    this.game = new Game(LEVELS[this.levelId], {
      seed,
      players,
      chefs: players === 1 ? party.soloChefs : players,
      characters: (this.isGuest ? this.netChars : null) ?? resolveChars(party.chars, 2, this.save.slot()),
      practice,
    });
    this.netSnapPrev.clear();
    this.netEvents = [];
    this.pendingSnaps = [];
    this.guestIn = null;
    this.netSentEnd = false;
    this.view.build(this.game);
    this.bot = this.params.has('bot') ? new Bot(this.game, 0) : null;
    this.practiceDone = false;
    this.movedFrom = null;
    this.run = { washed: 0, fireOut: 0, catches: 0, burnt: 0, bestCombo: 0 };
  }

  private startBrief() {
    this.newGame();
    this.showBrief();
  }

  /** Recipes this level offers as an untimed practice run (1-1: the tutorial). */
  private practiceRecipes(): string[] {
    const lv = LEVELS[this.levelId];
    if (!lv) return [];
    if (lv.id === '1-1') return [lv.orders.pool[0]];
    return lv.newRecipes ?? [];
  }

  private startPractice(recipe: string) {
    this.newGame(recipe);
    this.beginCountdown();
  }

  private showBrief() {
    const back = () => (this.levelId === 'lab' ? this.showTitle() : this.showLevels());
    this.screen('brief', (focus) => {
      const seen = this.save.slot()?.briefsSeen ?? [];
      const practice = this.practiceRecipes().map((r) => {
        const fresh = !seen.includes(`practice:${r}`);
        return {
          label: this.levelId === '1-1' ? `🎓 ${t('brief.tutorial')}` : `🧁 ${t('brief.practice', { recipe: t(`recipe.${r}`) })}`,
          action: () => this.startPractice(r),
          cls: fresh ? 'primary' : '',
        };
      });
      const firstPractice = practice.some((p) => p.cls === 'primary');
      const p = new Panel(this.ui, 'brief-panel', briefHtml(LEVELS[this.levelId], this.input, this.players, this.settings.party.soloChefs), [
        ...practice,
        ...(this.isGuest ? [] : [{ label: `👥 ${this.charSummary()}`, action: () => this.showCharPick(() => this.startBrief()) }]),
        { label: t('brief.start'), action: () => this.beginCountdown(), cls: firstPractice ? '' : 'primary' },
        { label: t('menu.back'), action: back },
      ], { horizontal: true, focus });
      p.onBack = back;
      return p;
    });
  }

  private charSummary(): string {
    const party = this.settings.party;
    const n = this.players === 1 ? party.soloChefs : 2;
    return resolveChars(party.chars, n, this.save.slot()).map((c) => t(`char.${c}`)).join(' + ');
  }

  /** Pick who cooks: 1–2 characters alone, or one each for two players. Applied on the next newGame(). */
  private showCharPick(back: () => void) {
    const party = this.settings.party;
    const slot = this.save.slot();
    const solo = this.players === 1;
    const done = () => {
      this.applySettings();
      back();
    };
    this.screen('menu', (focus) => {
      party.chars = resolveChars(party.chars, 2, slot);
      const re = () => this.setPanel(build(p.focused));
      const slotItem = (k: number) => ({
        html: () => `<span class="sk-por">${portrait(party.chars[k], 'happy', skinOf(slot, party.chars[k]))}</span><b>${solo ? t(k === 0 ? 'pick.main' : 'pick.partner') : `P${k + 1}`}</b><span>${t(`char.${party.chars[k]}`)}</span>`,
        cls: 'pick-char',
        adjust: (d: number) => {
          party.chars[k] = cycleChar(party.chars[k], d, [party.chars[1 - k]], slot);
          re();
        },
        action: () => {
          party.chars[k] = cycleChar(party.chars[k], 1, [party.chars[1 - k]], slot);
          re();
        },
      });
      let p: Panel;
      const build = (f?: number) => {
        const items = [
          ...(solo
            ? [{ label: t('lobby.solo'), value: () => t(party.soloChefs === 1 ? 'lobby.solo1' : 'lobby.solo2'), adjust: () => ((party.soloChefs = party.soloChefs === 1 ? 2 : 1), re()), action: () => ((party.soloChefs = party.soloChefs === 1 ? 2 : 1), re()) }]
            : []),
          slotItem(0),
          ...(!solo || party.soloChefs === 2 ? [slotItem(1)] : []),
          { label: t('lobby.done'), action: done, cls: 'primary' },
        ];
        p = new Panel(this.ui, 'lobby', `<h2>${t('lobby.title')}</h2><p class="note">${t('pick.hint')}</p>`, items, { focus: f, footer: navHint(this.input) });
        p.onBack = done;
        return p;
      };
      return build(focus);
    });
  }

  private beginCountdown() {
    this.setPanel(null);
    this.rebuild = null;
    this.hud.reset();
    this.hud.show(true);
    this.mode = 'countdown';
    this.countdown = 1.6;
    this.resultShown = false;
    this.hud.toast(t('msg.ready'), 'info', 1.0);
    audio.startMusic();
  }

  private showPause() {
    this.screen('pause', (focus) => {
      const p = new Panel(this.ui, 'pause', `<h2>${t('pause.title')}</h2>`, [
        { label: t('pause.resume'), action: () => this.resume(), cls: 'primary' },
        ...(this.game?.practice
          ? [{ label: t('pause.quitPractice'), action: () => (audio.stopMusic(), this.startBrief()) }]
          : [{ label: t('pause.restart'), action: () => this.restart() }]),
        { label: t('pause.brief'), action: () => this.showPauseBrief() },
        { label: t('menu.settings'), action: () => this.showSettings(() => this.showPause()) },
        { label: langLabel(), action: () => setLang(getLang() === 'vi' ? 'en' : 'vi') },
        { label: t('pause.quit'), action: () => this.quit() },
      ], { focus, footer: navHint(this.input) });
      p.onBack = () => this.resume();
      return p;
    });
    this.hud.show(true);
  }

  /** Re-view the briefing from pause without leaving the match. */
  private showPauseBrief() {
    this.screen('pause', (focus) => {
      const p = new Panel(this.ui, 'brief-panel', briefHtml(LEVELS[this.levelId], this.input, this.players, this.settings.party.soloChefs), [
        { label: t('menu.back'), action: () => this.showPause(), cls: 'primary' },
      ], { horizontal: true, focus });
      p.onBack = () => this.showPause();
      return p;
    });
    this.hud.show(true);
  }

  private resume() {
    this.setPanel(null);
    this.rebuild = null;
    this.mode = 'play';
  }

  private restart() {
    audio.stopMusic();
    this.startBrief();
    this.beginCountdown();
  }

  private quit() {
    audio.stopMusic();
    wipe(() => {
      if (this.levelId === 'lab' || this.bot) this.showTitle();
      else this.showLevels();
    });
  }

  /** Result screen: stars burst as they land, the score counts up, 3 stars rain confetti. */
  private resultJuice(el: HTMLElement, stars: number, score: number) {
    const total = el.querySelector('.stats .total td:last-child') as HTMLElement | null;
    if (total) setTimeout(() => countUp(total, score, 900), 1500);
    el.querySelectorAll('.rstar.on').forEach((s, i) =>
      setTimeout(() => {
        const r = s.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, 12, 'star', 80);
        audio.play('star');
      }, 300 + i * 350 + 250),
    );
    if (stars >= 3) setTimeout(() => confetti(), 1400);
  }

  private showResult() {
    const g = this.game!;
    this.mode = 'result';
    this.rebuild = null;
    audio.stopMusic();
    const stars = g.stars();
    let coins = 0;
    if (this.levelId !== 'lab' && !this.bot) {
      // a guest playing a day they haven't reached gets coins and stats, not stars/unlocks
      const counts = !this.isGuest || isUnlocked(this.save, this.levelId);
      this.newBest = counts ? this.save.recordLevel(this.levelId, g.score, stars, g.level.duration) : false;
      const r: RunResult = { levelId: this.levelId, score: g.score, stars, served: g.delivered, tips: g.tipsTotal, players: this.players, ...this.run };
      const applied = applyRun(this.save.current(), r);
      coins = applied.coins;
      const unlocked = applied.unlocked;
      this.save.persist();
      if (backupDue(this.save.totalStars(this.save.active))) setTimeout(() => this.notify(t('slot.backupTip'), 'info'), 1200);
      unlocked.forEach((a, i) =>
        setTimeout(() => this.notify(t('ach.unlocked', { name: t(`ach.${a.id}.name`), n: a.reward }), 'good'), 1800 + i * 2800),
      );
    }
    for (let i = 0; i < stars; i++) setTimeout(() => audio.play('star'), 300 + i * 350);
    const ids = levelIds();
    const nextId = ids[ids.indexOf(this.levelId) + 1];
    if (this.net) {
      const host = this.net.host;
      const netItems = host
        ? [
            { label: t('result.retry'), action: () => this.netStart(), cls: stars ? '' : 'primary' },
            ...(stars && nextId ? [{ label: t('result.next'), action: () => ((this.levelId = nextId), this.netStart()), cls: 'primary' }] : []),
            { label: t('result.menu'), action: () => (this.net?.send({ t: 'menu' }), this.showLevels()) },
          ]
        : [{ label: t('net.leave'), action: () => this.netLeave() }];
      const extra = host ? '' : `<p class="net-wait">${t('net.waitHost')}</p>`;
      const p = new Panel(this.ui, 'result', resultHtml(g.score, stars, g.delivered, g.failed, g.tipsTotal, stars > 0, this.newBest, coins) + extra, netItems, { horizontal: true, focus: host && stars && nextId ? 1 : 0 });
      p.onBack = () => {};
      this.setPanel(p);
      return;
    }
    const items = [
      { label: t('result.retry'), action: () => this.restart(), cls: stars ? '' : 'primary' },
      ...(stars && nextId ? [{ label: t('result.next'), action: () => ((this.levelId = nextId), this.startBrief()), cls: 'primary' }] : []),
      { label: t('result.menu'), action: () => this.quit() },
    ];
    const p = new Panel(this.ui, 'result', resultHtml(g.score, stars, g.delivered, g.failed, g.tipsTotal, stars > 0, this.newBest, coins), items, { horizontal: true, focus: stars && nextId ? 1 : 0 });
    p.onBack = () => this.quit();
    this.setPanel(p);
    this.resultJuice(p.el, stars, g.score);
  }

  // ---------------------------------------------------------------- online co-op
  private netVersion(): string {
    return contentVersion([LEVELS, FOODS]);
  }

  private showOnline() {
    this.screen('menu', (focus) => {
      const p = new Panel(this.ui, 'net', `<h2>${t('net.online')}</h2><p class="net-note">${t('net.note')}</p>`, [
        { label: t('net.host'), action: () => this.netHost(), cls: 'primary' },
        { label: t('net.join'), action: () => this.netJoin() },
        { label: t('menu.back'), action: () => this.showTitle() },
      ], { focus, footer: navHint(this.input) });
      p.onBack = () => this.showTitle();
      return p;
    });
  }

  /** Code panel: a read-only code to copy and/or a box to paste the friend's code. */
  private codePanel(title: string, step: string, code: string | null, pasteLabel: string | null, onPaste: ((code: string) => void) | null) {
    const html =
      `<h2>${title}</h2><p class="net-step">${step}</p>` +
      (code ? `<textarea class="net-code" readonly>${code}</textarea>` : '') +
      (pasteLabel ? `<textarea class="net-code paste" placeholder="${pasteLabel}"></textarea>` : '');
    const items = [
      ...(code ? [{ label: t('net.copy'), action: () => void navigator.clipboard?.writeText(code).then(() => this.notify(t('net.copied'), 'good')) }] : []),
      ...(onPaste ? [{ label: t('net.connect'), cls: 'primary', action: () => onPaste((p.el.querySelector('.paste') as HTMLTextAreaElement).value) }] : []),
      { label: t('menu.back'), action: () => this.netLeave() },
    ];
    const p = new Panel(this.ui, 'net', html, items);
    p.onBack = () => this.netLeave();
    this.mode = 'menu';
    this.rebuild = null;
    this.setPanel(p);
    (p.el.querySelector('.net-code') as HTMLTextAreaElement | null)?.addEventListener('focus', (e) => (e.target as HTMLTextAreaElement).select());
  }

  private wirePeer(peer: Peer) {
    this.net = peer;
    peer.onOpen = () => peer.send({ t: 'hello', v: this.netVersion(), name: this.save.current().name || '' });
    peer.onClose = () => {
      if (this.net !== peer) return;
      this.net = null;
      this.notify(`${t('net.lost')} (${peer.diag()})`, 'bad');
      audio.stopMusic();
      this.showTitle();
    };
    peer.onMessage = (m) => this.onNet(m);
  }

  private async netHost() {
    const peer = new Peer(true);
    this.wirePeer(peer);
    this.codePanel(t('net.host'), t('net.making'), null, null, null);
    try {
      const offer = await peer.createOffer();
      if (this.net !== peer) return;
      const link = location.origin + location.pathname + '#join=' + offer;
      void navigator.clipboard?.writeText(link).then(() => this.notify(t('net.linkCopied'), 'good'), () => {});
      this.codePanel(t('net.host'), t('net.hostStep'), link, t('net.pasteReply'), (code) => {
        peer.acceptAnswer(code).then(
          () => this.codePanel(t('net.host'), t('net.connecting'), null, null, null),
          (e) => this.notify(t(e instanceof WrongCode ? 'net.gotRoomCode' : 'net.badCode'), 'bad'),
        );
      });
    } catch {
      this.notify(t('net.unsupported'), 'bad');
      this.netLeave();
    }
  }

  private netJoin(auto?: string) {
    const peer = new Peer(false);
    this.wirePeer(peer);
    const go = (code: string) => {
      peer.acceptOffer(code).then(
        (reply) => {
          if (this.net !== peer) return;
          void navigator.clipboard?.writeText(reply).then(() => this.notify(t('net.copied'), 'good'), () => {});
          this.codePanel(t('net.join'), t('net.replyStep'), reply, null, null);
        },
        (e) => this.notify(t(e instanceof WrongCode ? 'net.gotReplyCode' : 'net.badCode'), 'bad'),
      );
    };
    this.codePanel(t('net.join'), auto ? t('net.making') : t('net.joinStep'), null, auto ? null : t('net.pasteHost'), auto ? null : go);
    if (auto) go(auto);
  }

  private netLeave() {
    const peer = this.net;
    this.net = null;
    peer?.close();
    audio.stopMusic();
    this.showTitle();
  }

  private netWaiting() {
    const p = new Panel(this.ui, 'net', `<h2>${t('net.online')}</h2><p class="net-step">${t('net.waitHost')}</p>`, [{ label: t('net.leave'), action: () => this.netLeave() }]);
    p.onBack = () => this.netLeave();
    this.mode = 'menu';
    this.rebuild = null;
    this.hud.show(false);
    this.setPanel(p);
  }

  private onNet(m: NetMsg) {
    const peer = this.net;
    if (!peer) return;
    switch (m.t) {
      case 'hello':
        if (m.v !== this.netVersion()) {
          this.notify(t('net.version'), 'bad');
          this.netLeave();
          return;
        }
        this.notify(t('net.joined', { name: m.name || '?' }), 'good');
        if (peer.host) this.showLevels();
        else this.netWaiting();
        break;
      case 'start':
        if (peer.host || !LEVELS[m.level]) return;
        this.levelId = m.level;
        this.netChars = Array.isArray(m.chars) ? m.chars.slice(0, 2) : null;
        this.newGame(undefined, m.seed);
        this.beginCountdown();
        break;
      case 'in':
        if (!peer.host) return;
        // keep presses until the host's next step consumes them
        this.guestIn = this.guestIn
          ? { ...m.i, pick: m.i.pick || this.guestIn.pick, useTap: m.i.useTap || this.guestIn.useTap, dash: m.i.dash || this.guestIn.dash, throw: m.i.throw || this.guestIn.throw, swap: false }
          : { ...m.i, swap: false };
        break;
      case 'snap':
        if (!peer.host) this.pendingSnaps.push({ s: m.s, ev: m.ev });
        break;
      case 'menu':
        if (!peer.host) this.netWaiting();
        break;
      case 'bye':
        peer.onClose();
        break;
    }
  }

  /** Host: begin (or restart) a match on both machines. */
  private netStart() {
    const seed = (Math.random() * 1e9) | 0;
    this.net?.send({ t: 'start', level: this.levelId, seed, chars: resolveChars(this.settings.party.chars, 2, this.save.slot()) });
    audio.stopMusic();
    this.newGame(undefined, seed);
    this.beginCountdown();
  }

  /** Host: ~30 snapshots a second, with every event since the last one (sounds, popups). */
  private hostSend(dt: number) {
    this.netSnapTimer += dt;
    const g = this.game!;
    if (g.ended) {
      if (this.netSentEnd) return;
      this.netSentEnd = true;
    } else if (this.netSnapTimer < 1 / 30) return;
    this.netSnapTimer = 0;
    this.net!.send({ t: 'snap', s: this.game!.snapshot(this.netSnapPrev), ev: this.netEvents });
    this.netEvents = [];
  }

  /** Guest: send local input, draw the newest host state. */
  private guestFrame(dt: number) {
    const g = this.game!;
    this.net!.send({ t: 'in', i: this.input.read(0) });
    this.netSnapAge += dt;
    for (const { s, ev } of this.pendingSnaps.splice(0)) {
      g.applySnapshot(s);
      this.handleEvents(ev);
      this.netSnapAge = 0;
    }
    if (g.ended && !this.resultShown) {
      this.resultShown = true;
      setTimeout(() => this.showResult(), 1600);
    }
  }

  // ---------------------------------------------------------------- loop
  private frame(ts: number) {
    const dt = Math.min(0.1, (ts - this.last) / 1000);
    this.last = ts;
    const g = this.game;

    this.input.poll(dt);
    const sig = `${this.input.lastDevice}:${this.input.lastPadStyle}`;
    if (sig !== this.deviceSig) {
      this.deviceSig = sig;
      this.rebuild?.();
    }
    if (this.noticeTimer > 0 && (this.noticeTimer -= dt) <= 0) this.noticeEl.classList.remove('show');
    if (this.story.active) this.story.update(dt);
    else if (this.panel && !this.input.capture && !this.input.padCapture && !(document.activeElement instanceof HTMLTextAreaElement)) this.panel.handle(this.input);

    if (g && this.mode === 'countdown') {
      this.countdown -= dt;
      if (this.countdown <= 0) {
        this.mode = 'play';
        this.hud.toast(t('msg.go'), 'good', 0.8);
      }
    }

    if (g && this.mode === 'play' && !this.story.active) {
      if (this.isGuest) {
        this.guestFrame(dt);
      } else if (this.input.anyPause() && !this.net) {
        this.showPause();
      } else {
        this.acc += dt * Number(this.params.get('speed') ?? 1);
        let first = true;
        const inputs: PlayerInput[] = [];
        if (this.net) {
          inputs.push(this.input.read(0), this.guestIn ?? emptyInput());
        } else for (let p = 0; p < this.players; p++) inputs.push(this.input.read(p));
        while (this.acc >= STEP) {
          let stepInputs = first ? inputs : inputs.map((i) => ({ ...i, pick: false, useTap: false, dash: false, throw: false, swap: false }));
          if (this.bot) stepInputs = [this.bot.next()];
          g.step(STEP, stepInputs);
          if (first && this.guestIn) this.guestIn = { ...this.guestIn, pick: false, useTap: false, dash: false, throw: false, swap: false };
          if (this.net) this.netEvents.push(...g.events);
          this.handleEvents(g.events);
          first = false;
          this.acc -= STEP;
        }
        if (this.net) this.hostSend(dt);
        if (g.practice) this.updateGuide(g);
        if (g.ended && g.practice) {
          if (!this.practiceDone) {
            this.practiceDone = true;
            this.hud.toast(t('guide.done'), 'good', 2);
            this.save.mark('briefsSeen', `practice:${g.practice}`);
            setTimeout(() => {
              audio.stopMusic();
              this.startBrief();
            }, 2200);
          }
        } else if (g.ended && !this.resultShown) {
          this.resultShown = true;
          setTimeout(() => {
            const after = g.stars() > 0 && !this.bot && !this.net && this.levelId !== 'lab' ? scenesAfter(this.levelId) : [];
            const cleared = g.stars() > 0 ? this.levelId : '';
            this.playStory(after, () => this.vyEvents(cleared, () => this.showResult()));
          }, 1600);
        }
      }
    } else this.acc = 0;

    if (this.mode === 'market' && this.market) this.updateMarket(dt);
    else if (g) {
      if (this.mode !== 'title' && this.mode !== 'menu') this.hud.update(g, this.view, dt);
      this.view.setHudPad(this.mode !== 'title' && this.mode !== 'menu');
      this.view.alpha = this.isGuest ? Math.min(1, this.netSnapAge / (2 * STEP)) : this.mode === 'play' ? Math.min(1, this.acc / STEP) : 1;
      this.view.update(dt);
    }
    this.input.endFrame();
    requestAnimationFrame((t2) => this.frame(t2));
  }

  /** Practice / tutorial hint for the next step of the order. */
  private updateGuide(g: Game) {
    const lower = (x: string) => (getLang() === 'vi' ? x.charAt(0).toLowerCase() + x.slice(1) : x.toLowerCase());
    const dev = this.input.lastDevice === 'gamepad' ? ('pad0' as const) : ('kb0' as const);
    const keys = {
      pick: bindLabel(this.input, dev, 'pick'),
      use: bindLabel(this.input, dev, 'use'),
      move: dev === 'pad0' ? `<kbd class="pad">${t('ctl.stick')}</kbd>` : ['up', 'left', 'down', 'right'].map((a) => bindLabel(this.input, dev, a as 'up')).join(''),
    };
    const c = g.chefs[g.control[0]];
    if (!this.movedFrom) this.movedFrom = { x: c.x, y: c.y };
    const tutorial = this.levelId === '1-1';
    const head = `<div class="g-head">${t(tutorial ? 'guide.tutorial' : 'guide.title', { recipe: t(`recipe.${g.practice}`) })}</div>`;
    let body: string;
    let target: { x: number; y: number } | null = null;
    if (tutorial && Math.hypot(c.x - this.movedFrom.x, c.y - this.movedFrom.y) < 1.5) {
      body = t('guide.move', keys);
    } else {
      const st = nextStep(g);
      if (!st) return this.hud.setGuide(null, null, this.view);
      target = st.station;
      if (st.kind === 'crate') body = `${icon(st.food, 'icon')} ${t('guide.crate', { ...keys, food: lower(t(`food.${st.food}`)) })}`;
      else if (st.kind === 'tool') {
        const how = `guide.how.${st.tool}`;
        const howTxt = t(how, keys);
        body = `${icon(st.food, 'icon')} ${t('guide.tool', { food: lower(t(`food.${st.food}`)), tool: lower(t(`station.${st.tool}`)) })}${howTxt !== how ? `<br><small>${howTxt}</small>` : ''}`;
      } else if (st.kind === 'plate') body = `${icon('t_plate', 'icon')} ${t('guide.plate', { foods: st.foods.map((f) => lower(t(`food.${f}`))).join(', ') })}`;
      else body = `${icon('t_serve', 'icon')} ${t('guide.serve', keys)}`;
    }
    this.hud.setGuide(`${head}<div class="g-body">${body}</div><div class="g-sub">${t('guide.sub')}</div>`, target, this.view);
  }

  private handleEvents(events: GameEvent[]) {
    const g = this.game!;
    this.hud.onEvents(events, g, this.view);
    for (const e of events) {
      if (e.type === 'washed') this.run.washed++;
      else if (e.type === 'fireOut') this.run.fireOut++;
      else if (e.type === 'catch') this.run.catches++;
      else if (e.type === 'burnt') this.run.burnt++;
      else if (e.type === 'serve') this.run.bestCombo = Math.max(this.run.bestCombo, e.combo);
      switch (e.type) {
        case 'work':
          audio.play(e.tool === 'board' ? 'chop' : e.tool === 'sifter' ? 'sift' : 'wash');
          break;
        case 'serve': {
          audio.play('serve');
          break;
        }
        case 'fireStart':
          audio.play('fireStart');
          for (let p = 0; p < this.players; p++) this.input.rumble(p, 0.7, 250);
          this.view.addShake(0.6);
          break;
        case 'burnt':
          audio.play('burnt');
          for (let p = 0; p < this.players; p++) this.input.rumble(p, 0.5, 180);
          this.view.addShake(0.3);
          break;
        case 'land':
          audio.play('land');
          break;
        case 'pick':
        case 'place':
        case 'catch':
          audio.play(e.type);
          this.view.pop(e.chef);
          if (e.type === 'catch') this.input.rumble(this.players > 1 ? e.chef : 0, 0.3, 80);
          break;
        case 'bakeDone':
        case 'mixDone': {
          audio.play(e.type);
          const st = g.stations[e.station];
          this.view.emit('steam', st.x, 1.2, st.y, 6);
          break;
        }
        case 'dash':
          audio.play('dash');
          break;
        default:
          audio.play(e.type);
      }
    }
    if (g.stations.some((s) => s.fire > 0)) audio.play('fire');
    if (g.chefs.some((c) => c.spraying)) audio.play('spray');
  }
}
