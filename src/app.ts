// Application flow: title -> briefing -> play -> results, plus pause.
import { audio } from './audio/audio';
import { getLang, onLangChange, setLang, t } from './core/i18n';
import { Input } from './core/input';
import { LEVELS, levelIds } from './game/levels';
import { Game } from './game/sim';
import { Bot } from './game/bot';
import { labLevel } from './game/lab';
import { RECIPES } from './game/data';
import type { GameEvent, PlayerInput } from './game/types';
import { SceneView } from './render/scene';
import { Hud } from './ui/hud';
import { SaveStore } from './core/save';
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
import { CHARACTERS, isUnlocked, achievementsMenu, levelSelect, lobbyMenu, nameMenu, partySummary, shopMenu, settingsMenu, slotsMenu, type MenuHost } from './ui/menus';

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
    return this.settings.party.players;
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

  constructor(root: HTMLElement) {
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
    this.playStory(scenesBefore(id), () => this.startBrief());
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
      } else ui.setPrompt(!gardenUnlocked(slot) && m.pos.x < GATE_X + 2 ? `🔒 ${t('garden.locked')}` : '');
    }
    if (walking && spot?.kind === 'stall' && (inp!.pick || inp!.useTap) && stallOpen(STALLS[spot.index].food, (id) => isUnlocked(this.save, id))) this.talkTo(spot.index);
    // plants grow while you watch
    this.marketTick += dt;
    if (this.marketTick > 1) {
      this.marketTick = 0;
      if (slot.garden.plots.some((p) => p && growth(p, now) < 1)) m.refreshPlots(this.marketState());
    }
    if (walking && spot?.kind === 'plot' && (inp!.pick || inp!.useTap)) this.plotAction(spot);
    m.render(this.view.renderer);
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

  private newGame(practice?: string) {
    const party = this.settings.party;
    const players = party.players;
    this.input.seats = players === 1 ? [] : party.devices.slice(0, players).map((d) => [d]);
    this.game = new Game(LEVELS[this.levelId], {
      seed: (Math.random() * 1e9) | 0,
      players,
      chefs: players === 1 ? party.soloChefs : players,
      practice,
    });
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
        { label: t('brief.start'), action: () => this.beginCountdown(), cls: firstPractice ? '' : 'primary' },
        { label: t('menu.back'), action: back },
      ], { horizontal: true, focus });
      p.onBack = back;
      return p;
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
    if (this.levelId === 'lab' || this.bot) this.showTitle();
    else this.showLevels();
  }

  private showResult() {
    const g = this.game!;
    this.mode = 'result';
    this.rebuild = null;
    audio.stopMusic();
    const stars = g.stars();
    let coins = 0;
    if (this.levelId !== 'lab' && !this.bot) {
      this.newBest = this.save.recordLevel(this.levelId, g.score, stars, g.level.duration);
      const r: RunResult = { levelId: this.levelId, score: g.score, stars, served: g.delivered, tips: g.tipsTotal, players: this.players, ...this.run };
      const applied = applyRun(this.save.current(), r);
      coins = applied.coins;
      const unlocked = applied.unlocked;
      this.save.persist();
      unlocked.forEach((a, i) =>
        setTimeout(() => this.notify(t('ach.unlocked', { name: t(`ach.${a.id}.name`), n: a.reward }), 'good'), 1800 + i * 2800),
      );
    }
    for (let i = 0; i < stars; i++) setTimeout(() => audio.play('star'), 300 + i * 350);
    const ids = levelIds();
    const nextId = ids[ids.indexOf(this.levelId) + 1];
    const items = [
      { label: t('result.retry'), action: () => this.restart(), cls: stars ? '' : 'primary' },
      ...(stars && nextId ? [{ label: t('result.next'), action: () => ((this.levelId = nextId), this.startBrief()), cls: 'primary' }] : []),
      { label: t('result.menu'), action: () => this.quit() },
    ];
    const p = new Panel(this.ui, 'result', resultHtml(g.score, stars, g.delivered, g.failed, g.tipsTotal, stars > 0, this.newBest, coins), items, { horizontal: true, focus: stars && nextId ? 1 : 0 });
    p.onBack = () => this.quit();
    this.setPanel(p);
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
    else if (this.panel && !this.input.capture && !this.input.padCapture) this.panel.handle(this.input);

    if (g && this.mode === 'countdown') {
      this.countdown -= dt;
      if (this.countdown <= 0) {
        this.mode = 'play';
        this.hud.toast(t('msg.go'), 'good', 0.8);
      }
    }

    if (g && this.mode === 'play' && !this.story.active) {
      if (this.input.anyPause()) {
        this.showPause();
      } else {
        this.acc += dt * Number(this.params.get('speed') ?? 1);
        let first = true;
        const inputs: PlayerInput[] = [];
        for (let p = 0; p < this.players; p++) inputs.push(this.input.read(p));
        while (this.acc >= STEP) {
          let stepInputs = first ? inputs : inputs.map((i) => ({ ...i, pick: false, useTap: false, dash: false, throw: false, swap: false }));
          if (this.bot) stepInputs = [this.bot.next()];
          g.step(STEP, stepInputs);
          this.handleEvents(g.events);
          first = false;
          this.acc -= STEP;
        }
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
            const after = g.stars() > 0 && !this.bot && this.levelId !== 'lab' ? scenesAfter(this.levelId) : [];
            this.playStory(after, () => this.showResult());
          }, 1600);
        }
      }
    } else this.acc = 0;

    if (this.mode === 'market' && this.market) this.updateMarket(dt);
    else if (g) {
      if (this.mode !== 'title' && this.mode !== 'menu') this.hud.update(g, this.view, dt);
      this.view.setHudPad(this.mode !== 'title' && this.mode !== 'menu');
      this.view.alpha = this.mode === 'play' ? Math.min(1, this.acc / STEP) : 1;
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
          const st = g.stations[e.station];
          this.view.emit('spark', st.x, 1.2, st.y, 14);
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
