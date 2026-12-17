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
import { Panel, briefHtml, langLabel, resultHtml, titleHtml } from './ui/screens';

type Mode = 'title' | 'brief' | 'countdown' | 'play' | 'pause' | 'result';
const STEP = 1 / 60;

export class App {
  private input = new Input();
  private view: SceneView;
  private hud: Hud;
  private ui: HTMLElement;
  private game: Game | null = null;
  private levelId = levelIds()[0];
  private players: 1 | 2 = 1;
  private mode: Mode = 'title';
  private panel: Panel | null = null;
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
    window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
    window.addEventListener('keydown', () => audio.unlock(), { once: true });
    const settings = this.save.loadSettings({ lang: 'vi' as string });
    setLang(settings.lang === 'en' ? 'en' : 'vi');
    onLangChange(() => {
      this.save.saveSettings({ lang: getLang() });
      this.refreshPanel();
    });
    const lv = this.params.get('level');
    if (lv && LEVELS[lv]) this.levelId = lv;
    if (this.params.has('lab')) {
      const pool = this.params.get('lab') ? this.params.get('lab')!.split(',') : Object.keys(RECIPES);
      LEVELS.lab = labLevel(pool, 600);
      this.levelId = 'lab';
    }
    if (this.params.has('autostart') || this.params.has('bot')) {
      this.startBrief(1);
      if (!this.params.has('brief')) this.beginCountdown();
    } else this.showTitle();
    requestAnimationFrame((ts) => this.frame(ts));
  }

  // ---------------------------------------------------------------- screens
  private setPanel(p: Panel | null) {
    this.panel?.destroy();
    this.panel = p;
  }

  private refreshPanel() {
    if (this.mode === 'title') this.showTitle();
    else if (this.mode === 'brief') this.showBrief();
    else if (this.mode === 'pause') this.showPause();
  }

  private showTitle() {
    this.mode = 'title';
    this.hud.show(false);
    this.setPanel(
      new Panel(this.ui, 'title', titleHtml(), [
        { label: `${t('menu.play')} · ${t('menu.players1')}`, action: () => this.startBrief(1), cls: 'primary' },
        { label: `${t('menu.play')} · ${t('menu.players2')}`, action: () => this.startBrief(2) },
        { label: langLabel(), action: () => setLang(getLang() === 'vi' ? 'en' : 'vi') },
      ]),
    );
  }

  private startBrief(players: 1 | 2) {
    this.players = players;
    this.input.players = players;
    this.game = new Game(LEVELS[this.levelId], { seed: (Math.random() * 1e9) | 0, players });
    this.view.build(this.game);
    this.bot = this.params.has('bot') ? new Bot(this.game, 0) : null;
    this.showBrief();
  }

  private showBrief() {
    this.mode = 'brief';
    this.hud.show(false);
    const p = new Panel(this.ui, 'brief-panel', briefHtml(LEVELS[this.levelId], this.input, this.players), [
      { label: t('brief.start'), action: () => this.beginCountdown(), cls: 'primary' },
      { label: t('menu.back'), action: () => this.showTitle() },
    ], true);
    p.onBack = () => this.showTitle();
    this.setPanel(p);
  }

  private beginCountdown() {
    this.setPanel(null);
    this.hud.reset();
    this.hud.show(true);
    this.mode = 'countdown';
    this.countdown = 1.6;
    this.resultShown = false;
    this.hud.toast(t('msg.ready'), 'info', 1.0);
    audio.startMusic();
  }

  private showPause() {
    this.mode = 'pause';
    const p = new Panel(this.ui, 'pause', `<h2>${t('pause.title')}</h2>`, [
      { label: t('pause.resume'), action: () => this.resume(), cls: 'primary' },
      { label: t('pause.restart'), action: () => this.restart() },
      { label: t('pause.brief'), action: () => this.showBrief() },
      { label: langLabel(), action: () => setLang(getLang() === 'vi' ? 'en' : 'vi') },
      { label: t('pause.quit'), action: () => this.quit() },
    ]);
    p.onBack = () => this.resume();
    this.setPanel(p);
  }

  private resume() {
    this.setPanel(null);
    this.mode = 'play';
  }

  private restart() {
    audio.stopMusic();
    this.startBrief(this.players);
    this.beginCountdown();
  }

  private quit() {
    audio.stopMusic();
    this.showTitle();
  }

  private showResult() {
    const g = this.game!;
    this.mode = 'result';
    audio.stopMusic();
    const stars = g.stars();
    if (this.levelId !== 'lab' && !this.bot) this.newBest = this.save.recordLevel(this.levelId, g.score, stars, g.level.duration);
    for (let i = 0; i < stars; i++) setTimeout(() => audio.play('star'), 300 + i * 350);
    const ids = levelIds();
    const nextId = ids[ids.indexOf(this.levelId) + 1];
    const items = [
      { label: t('result.retry'), action: () => this.restart(), cls: stars ? '' : 'primary' },
      ...(stars && nextId ? [{ label: t('result.next'), action: () => ((this.levelId = nextId), this.startBrief(this.players)), cls: 'primary' }] : []),
      { label: t('result.menu'), action: () => this.quit() },
    ];
    const p = new Panel(this.ui, 'result', resultHtml(g.score, stars, g.delivered, g.failed, g.tipsTotal, stars > 0, this.newBest), items, true);
    p.onBack = () => this.quit();
    this.setPanel(p);
  }

  // ---------------------------------------------------------------- loop
  private frame(ts: number) {
    const dt = Math.min(0.1, (ts - this.last) / 1000);
    this.last = ts;
    const g = this.game;

    if (this.panel) this.panel.handle(this.input);

    if (g && this.mode === 'countdown') {
      this.countdown -= dt;
      if (this.countdown <= 0) {
        this.mode = 'play';
        this.hud.toast(t('msg.go'), 'good', 0.8);
      }
    }

    if (g && this.mode === 'play') {
      if (this.input.wasPressed(0, 'pause') || (this.players === 2 && this.input.wasPressed(1, 'pause'))) {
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
        if (g.ended && !this.resultShown) {
          this.resultShown = true;
          setTimeout(() => this.showResult(), 1600);
        }
      }
    } else this.acc = 0;

    if (g) {
      if (this.mode !== 'title') this.hud.update(g, this.view, dt);
      this.view.update(dt);
    }
    this.input.endFrame();
    requestAnimationFrame((t2) => this.frame(t2));
  }

  private handleEvents(events: GameEvent[]) {
    const g = this.game!;
    this.hud.onEvents(events, g, this.view);
    for (const e of events) {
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
          this.view.addShake(0.6);
          break;
        case 'burnt':
          audio.play('burnt');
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
