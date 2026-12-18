// Out-of-game menus: level select, save profiles, settings (incl. rebinding).
import { getLang, setLang, t } from '../core/i18n';
import {
  ACTIONS,
  BUTTON_ACTIONS,
  DEFAULT_KEYS,
  DEFAULT_PAD,
  findConflicts,
  keyLabel,
  padLabel,
  type Action,
  type Input,
} from '../core/input';
import { SLOT_COUNT, cleanName, type SaveStore } from '../core/save';
import { ACHIEVEMENTS, SKINS, buySkin, skinOf, statValue } from '../game/meta';
import { portrait } from './portraits';
import { TEXT_SCALES, type GameSettings, type Party } from '../core/settings';
import { ALL_DEVICES, type Device } from '../core/input';
import { LEVELS, levelIds } from '../game/levels';
import { worldScenes } from '../game/story';
import { icon } from './icons';
import { Panel, navHint, type MenuItem } from './screens';

export interface MenuHost {
  ui: HTMLElement;
  input: Input;
  save: SaveStore;
  settings: GameSettings;
  readonly players: number;
  setPanel(p: Panel | null): void;
  notify(msg: string, kind?: 'info' | 'good' | 'bad'): void;
  applySettings(): void;
  startLevel(id: string): void;
  replayWorld(world: number): void;
  onSkinsChanged(): void;
}

export { WORLDS, LEVELS_PER_WORLD } from '../game/levels';
import { LEVELS_PER_WORLD, WORLDS } from '../game/levels';

const actLabel = (a: Action) => t(['up', 'down', 'left', 'right'].includes(a) ? `act.${a}` : `ctl.${a}`);

function tabsHtml(labels: string[], active: number, input: Input): string {
  const pad = input.lastDevice === 'gamepad';
  const l = pad ? padLabel(input.lastPadStyle, 4) : 'Q';
  const r = pad ? padLabel(input.lastPadStyle, 5) : 'E';
  return `<div class="tabs"><kbd>${l}</kbd>${labels
    .map((k, i) => `<span class="tab ${i === active ? 'on' : ''}" data-tab="${i}">${k}</span>`)
    .join('')}<kbd>${r}</kbd></div>`;
}

function wireTabs(p: Panel, go: (i: number) => void) {
  p.el.querySelectorAll<HTMLElement>('[data-tab]').forEach((el) => el.addEventListener('click', () => go(Number(el.dataset.tab))));
}

// ------------------------------------------------------------------ level select
export function isUnlocked(save: SaveStore, id: string): boolean {
  const ids = levelIds().filter((x) => x !== 'lab');
  const i = ids.indexOf(id);
  if (i <= 0) return i === 0;
  return (save.slot()?.levels[ids[i - 1]]?.stars ?? 0) > 0;
}

export function levelSelect(host: MenuHost, world: number, onBack: () => void, onWorld: (w: number) => void, focus = 0): Panel {
  const slot = host.save.slot();
  const items: MenuItem[] = [];
  for (let i = 1; i <= LEVELS_PER_WORLD; i++) {
    const id = `${world}-${i}`;
    const lv = LEVELS[id];
    const day = (world - 1) * LEVELS_PER_WORLD + i;
    const rec = slot?.levels[id];
    const open = !!lv && isUnlocked(host.save, id);
    const stars = [0, 1, 2].map((s) => icon(s < (rec?.stars ?? 0) ? 'star' : 'starEmpty', 'icon small')).join('');
    items.push({
      label: '',
      cls: `level-card ${open ? '' : 'locked'} ${i === LEVELS_PER_WORLD ? 'boss' : ''}`,
      html: () =>
        `<span class="lv-day">${t('brief.day', { n: day })}</span><span class="lv-id">${id}</span>` +
        (lv
          ? open
            ? `<span class="lv-stars">${stars}</span><span class="lv-best">${rec ? t('levels.best', { n: rec.best }) : '&nbsp;'}</span>`
            : `<span class="lv-lock">🔒 ${t('levels.locked')}</span>`
          : `<span class="lv-lock">${t('levels.soon')}</span>`),
      action: () => {
        if (open) host.startLevel(id);
        else host.notify(t(lv ? 'levels.lockedMsg' : 'levels.soon'), 'bad');
      },
    });
  }
  const seen = slot?.scenesSeen ?? [];
  if (worldScenes(world).some((s) => seen.includes(s)))
    items.push({ label: `📖 ${t('story.replay')}`, action: () => host.replayWorld(world), cls: 'wide' });
  items.push({ label: t('menu.back'), action: onBack, cls: 'wide' });
  const worldKeys = Array.from({ length: WORLDS }, (_, i) => t('levels.world', { n: i + 1 }));
  const html = `<h2>${t('menu.levels')}</h2>${tabsHtml(worldKeys, world - 1, host.input)}
    <p class="world-name"><b>${t(`world.${world}`)}</b></p>`;
  const p = new Panel(host.ui, 'levels', html, items, { cols: LEVELS_PER_WORLD, focus, footer: navHint(host.input) });
  const go = (w: number) => onWorld(w);
  p.onTab = (d) => go(((world - 1 + d + WORLDS) % WORLDS) + 1);
  p.onBack = onBack;
  wireTabs(p, (i) => go(i + 1));
  return p;
}

// ------------------------------------------------------------------ profiles
function fmtTime(sec: number): string {
  const m = Math.round(sec / 60);
  return m < 60 ? `${m}′` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
}

export function slotsMenu(host: MenuHost, onBack: () => void, focus = host.save.active): Panel {
  const items: MenuItem[] = [];
  for (let i = 0; i < SLOT_COUNT; i++) {
    const s = host.save.slot(i);
    items.push({
      label: '',
      cls: `slot-card ${i === host.save.active ? 'active' : ''}`,
      html: () =>
        `<b>${t('menu.profile', { n: i + 1 })}${s?.name ? ` · ${s.name}` : ''}</b>${i === host.save.active ? ` <em>${t('slot.active')}</em>` : ''}<br><span>${
          s ? t('slot.info', { stars: host.save.totalStars(i), days: Object.keys(s.levels).length, time: fmtTime(s.playTime) }) : t('slot.empty')
        }</span>`,
      action: () => host.setPanel(slotActions(host, i, onBack)),
    });
  }
  items.push({ label: t('menu.back'), action: onBack });
  const p = new Panel(host.ui, 'slots', `<h2>${t('menu.profiles')}</h2>`, items, { focus, footer: navHint(host.input) });
  p.onBack = onBack;
  return p;
}

function slotActions(host: MenuHost, i: number, onBack: () => void): Panel {
  const back = () => host.setPanel(slotsMenu(host, onBack, i));
  const s = host.save.slot(i);
  const items: MenuItem[] = [];
  if (s) items.push({ label: t('slot.use'), cls: 'primary', action: () => (host.save.select(i), onBack()) });
  else items.push({ label: t('slot.new'), cls: 'primary', action: () => (host.save.newSlot(i), host.setPanel(nameMenu(host, onBack))) });
  if (s) items.push({ label: `✏️ ${t('name.edit')}`, action: () => (host.save.select(i), host.setPanel(nameMenu(host, back))) });
  if (s)
    items.push({
      label: t('slot.export'),
      action: () => {
        downloadText(`cloud9-profile-${i + 1}.json`, host.save.exportSlot(i));
        markBackup(host.save.totalStars(i));
        host.notify(t('slot.exported'), 'good');
      },
    });
  if (s)
    items.push({
      label: t('slot.copyCode'),
      action: () => {
        const code = host.save.exportCode(i);
        navigator.clipboard?.writeText(code).then(
          () => host.notify(t('slot.codeCopied'), 'good'),
          () => host.notify(t('slot.codeFail'), 'bad'),
        );
        markBackup(host.save.totalStars(i));
      },
    });
  items.push({ label: t('slot.pasteCode'), action: () => host.setPanel(pasteSave(host, i, back)) });
  items.push({
    label: t('slot.import'),
    action: () =>
      pickFile((text) => {
        const r = host.save.importSlot(i, text);
        if (r.ok) host.notify(t('slot.imported'), 'good');
        else host.notify(t(`slot.err.${r.error}`), 'bad');
        back();
      }),
  });
  if (s) items.push({ label: t('slot.delete'), cls: 'danger', action: () => host.setPanel(confirmDelete(host, i, back)) });
  items.push({ label: t('menu.back'), action: back });
  const p = new Panel(host.ui, 'slots', `<h2>${t('menu.profile', { n: i + 1 })}</h2>`, items, { footer: navHint(host.input) });
  p.onBack = back;
  return p;
}

function pasteSave(host: MenuHost, i: number, back: () => void): Panel {
  const p = new Panel(host.ui, 'net', `<h2>${t('slot.pasteCode')}</h2><p class="net-step">${t('slot.pasteHint', { n: i + 1 })}</p><textarea class="net-code paste" placeholder="MAYSAVE.…"></textarea>`, [
    {
      label: t('slot.import'),
      cls: 'primary',
      action: () => {
        const r = host.save.importSlot(i, (p.el.querySelector('.paste') as HTMLTextAreaElement).value);
        if (r.ok) host.notify(t('slot.imported'), 'good');
        else host.notify(t(`slot.err.${r.error}`), 'bad');
        if (r.ok) back();
      },
    },
    { label: t('menu.back'), action: back },
  ]);
  p.onBack = back;
  return p;
}

const BACKUP_KEY = 'cloud9-backup-stars';
function markBackup(stars: number): void {
  try {
    localStorage.setItem(BACKUP_KEY, String(stars));
  } catch {
    /* storage off: nothing to remember */
  }
}
/** Every 10 new stars since the last backup, a gentle reminder (the save lives only in this browser). */
export function backupDue(stars: number): boolean {
  try {
    const last = Number(localStorage.getItem(BACKUP_KEY) ?? 0);
    if (stars - last < 10) return false;
    localStorage.setItem(BACKUP_KEY, String(stars));
    return true;
  } catch {
    return false;
  }
}

function confirmDelete(host: MenuHost, i: number, back: () => void): Panel {
  const p = new Panel(
    host.ui,
    'confirm',
    `<h2>⚠</h2><p class="warn">${t('slot.confirmDelete', { n: i + 1 })}</p>`,
    [
      { label: t('slot.cancel'), action: back, cls: 'primary' },
      { label: t('slot.yesDelete'), action: () => (host.save.deleteSlot(i), back()), cls: 'danger' },
    ],
    { horizontal: true },
  );
  p.onBack = back;
  return p;
}

function downloadText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function pickFile(done: (text: string) => void) {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.json,application/json';
  inp.addEventListener('change', () => {
    const f = inp.files?.[0];
    if (f && f.size < 1_000_000) void f.text().then(done);
  });
  inp.click();
}

// ------------------------------------------------------------------ settings
const TABS = ['set.tab.general', 'set.tab.audio', 'set.tab.controls'];

export interface SettingsState {
  tab: number;
  dev: number;
  focus: number;
}

const onOff = (v: boolean) => t(v ? 'set.on' : 'set.off');
const pct = (v: number) => `${Math.round(v * 100)}%`;

export function padConflicts(binds: Record<Action, number[]>): Set<Action> {
  const out = new Set<Action>();
  const seen = new Map<number, Action>();
  for (const a of ACTIONS)
    for (const b of binds[a]) {
      const prev = seen.get(b);
      if (prev && prev !== a) out.add(prev).add(a);
      else seen.set(b, a);
    }
  return out;
}

export function settingsMenu(host: MenuHost, st: SettingsState, onBack: () => void): Panel {
  const s = host.settings;
  let panel: Panel | null = null;
  const re = (patch: Partial<SettingsState> = {}) => {
    Object.assign(st, { focus: panel?.focused ?? st.focus }, patch);
    host.setPanel(settingsMenu(host, st, onBack));
  };
  const change = () => {
    host.applySettings();
  };
  const items: MenuItem[] = [];
  let footer = '';
  let top = '';
  if (st.tab === 0) {
    items.push({
      label: () => t('menu.language'),
      value: () => (getLang() === 'vi' ? 'Tiếng Việt' : 'English'),
      adjust: () => setLang(getLang() === 'vi' ? 'en' : 'vi'),
    });
    items.push({
      label: t('set.textSize'),
      value: () => t(`set.size.${TEXT_SCALES.indexOf(s.textScale)}`),
      adjust: (d) => {
        const i = Math.max(0, Math.min(TEXT_SCALES.length - 1, TEXT_SCALES.indexOf(s.textScale) + d));
        s.textScale = TEXT_SCALES[i];
        change();
      },
    });
    items.push({ label: t('set.shake'), value: () => onOff(s.shake), adjust: () => ((s.shake = !s.shake), change()) });
  } else if (st.tab === 1) {
    const vol = (k: 'music' | 'sfx'): MenuItem => ({
      label: t(`set.${k}`),
      value: () => `<span class="meter"><i style="width:${s[k] * 100}%"></i></span>${pct(s[k])}`,
      adjust: (d) => {
        s[k] = Math.round(Math.max(0, Math.min(1, s[k] + d * 0.1)) * 10) / 10;
        change();
      },
    });
    items.push(vol('music'), vol('sfx'));
  } else {
    const inp = s.input;
    const isPad = st.dev >= 2;
    const p = st.dev % 2;
    items.push({
      label: t('set.device'),
      value: () => t(`set.dev.${st.dev}`),
      adjust: (d) => re({ dev: (st.dev + d + 4) % 4, focus: 0 }),
    });
    const kConf = findConflicts(inp.keys, 2);
    const pConf = padConflicts(inp.pads[p]);
    const bad = new Set<Action>();
    if (!isPad) for (const c of kConf) [c.p === p ? c.a : null, c.p2 === p ? c.a2 : null].forEach((a) => a && bad.add(a));
    else pConf.forEach((a) => bad.add(a));
    const acts = isPad ? BUTTON_ACTIONS : ACTIONS;
    for (const a of acts) {
      items.push({
        label: actLabel(a),
        cls: bad.has(a) ? 'conflict' : '',
        value: () => {
          const list = isPad
            ? inp.pads[p][a].map((b) => `<kbd class="pad">${padLabel(host.input.lastPadStyle, b)}</kbd>`)
            : inp.keys[p][a].map((c) => `<kbd>${keyLabel(c)}</kbd>`);
          return list.join('') || '—';
        },
        action: () => capture(host, isPad, (v) => {
          if (isPad) inp.pads[p][a] = [v as number];
          else inp.keys[p][a] = [v as string];
          change();
          re();
        }, () => re(), a),
      });
    }
    if (isPad) {
      items.push({
        label: t('set.deadzone'),
        value: () => pct(inp.deadzone),
        adjust: (d) => {
          inp.deadzone = Math.round(Math.max(0.05, Math.min(0.6, inp.deadzone + d * 0.05)) * 100) / 100;
          change();
        },
      });
      items.push({ label: t('set.rumble'), value: () => onOff(inp.rumble), adjust: () => ((inp.rumble = !inp.rumble), change(), host.input.rumble(0, 0.6, 200)) });
    }
    items.push({
      label: t('set.reset'),
      action: () => {
        if (isPad) inp.pads[p] = structuredClone(DEFAULT_PAD);
        else inp.keys[p] = structuredClone(DEFAULT_KEYS[p]);
        change();
        host.notify(t('set.resetDone'), 'good');
        re();
      },
    });
    const warn: string[] = [];
    if (!isPad)
      for (const c of kConf)
        warn.push(t('set.conflict', { key: keyLabel(c.code), a: `P${c.p + 1} ${actLabel(c.a)}`, b: `P${c.p2 + 1} ${actLabel(c.a2)}` }));
    else if (pConf.size) {
      const list = [...pConf].map(actLabel);
      warn.push(t('set.conflict', { key: '', a: list[0], b: list.slice(1).join(', ') }));
    }
    const pads = host.input.connectedPads();
    top = warn.map((w) => `<p class="warn">⚠ ${w}</p>`).join('');
    footer =
      (isPad
        ? `<p class="note">${pads.length ? t('set.padFound', { list: pads.map((x, i) => `${i + 1}. ${x.style}`).join(' · ') }) : t('set.noPad')} ${t('set.padMove')}</p>`
        : '');
  }
  items.push({ label: t('menu.back'), action: onBack });
  const html = `<h2>${t('set.title')}</h2>${tabsHtml(TABS.map((k) => t(k)), st.tab, host.input)}${top}`;
  panel = new Panel(host.ui, 'settings', html, items, { focus: Math.min(st.focus, items.length - 1), footer: footer + navHint(host.input) });
  panel.onTab = (d) => re({ tab: (st.tab + d + TABS.length) % TABS.length, focus: 0 });
  panel.onBack = onBack;
  wireTabs(panel, (i) => re({ tab: i, focus: 0 }));
  return panel;
}

/** Wait for a key or button; Esc cancels (unless binding pause itself). */
function capture(host: MenuHost, pad: boolean, done: (v: string | number) => void, cancel: () => void, a: Action) {
  host.notify(t(pad ? 'set.pressPad' : 'set.press'), 'info');
  document.querySelector('.panel .btn.focus')?.classList.add('capturing');
  const input = host.input;
  const onDone = done;
  const onCancel = cancel;
  done = (v) => (host.notify(''), onDone(v));
  cancel = () => (host.notify(''), onCancel());
  if (pad) {
    input.padCapture = (b) => {
      input.capture = null;
      done(b);
    };
    input.capture = () => {
      input.padCapture = null;
      cancel();
    };
  } else {
    input.capture = (code) => {
      if (code === 'Escape' && a !== 'pause') cancel();
      else done(code);
    };
  }
}

// ------------------------------------------------------------------ lobby
export { CHARACTERS } from '../game/chars';

export function partySummary(p: Party): string {
  return p.players === 1 ? t('lobby.sum1', { n: p.soloChefs }) : t('lobby.sumN', { n: p.players });
}

export function deviceName(input: Input, d: Device): string {
  const name = t(`lobby.dev.${d}`);
  if (d.startsWith('pad') && !input.connectedPads()[Number(d.slice(3))]) return `${name} <small>(${t('lobby.missing')})</small>`;
  return name;
}

export function lobbyMenu(host: MenuHost, onBack: () => void, focus = 0): Panel {
  const party = host.settings.party;
  let panel: Panel | null = null;
  const re = () => host.setPanel(lobbyMenu(host, onBack, panel?.focused ?? focus));
  const save = () => host.applySettings();
  const items: MenuItem[] = [
    {
      label: t('menu.players'),
      value: () => t(`menu.players${party.players}`),
      adjust: () => {
        party.players = party.players === 1 ? 2 : 1;
        save();
        re();
      },
    },
  ];
  if (party.players === 1)
    items.push({
      label: t('lobby.solo'),
      value: () => t(party.soloChefs === 1 ? 'lobby.solo1' : 'lobby.solo2'),
      adjust: () => ((party.soloChefs = party.soloChefs === 1 ? 2 : 1), save()),
    });
  else
    for (let k = 0; k < party.players; k++)
      items.push({
        label: `<span class="pdot p${k}"></span>P${k + 1}`,
        value: () => deviceName(host.input, party.devices[k]),
        adjust: (d) => {
          const i = ALL_DEVICES.indexOf(party.devices[k]);
          party.devices[k] = ALL_DEVICES[(i + d + ALL_DEVICES.length) % ALL_DEVICES.length];
          save();
          re();
        },
      });
  items.push({ label: t('lobby.done'), action: onBack, cls: 'primary' });
  const used = party.devices.slice(0, party.players);
  const dupe = party.players > 1 ? used.find((d, i) => used.indexOf(d) !== i) : undefined;
  const top = dupe ? `<p class="warn">⚠ ${t('lobby.dupe', { dev: t(`lobby.dev.${dupe}`) })}</p>` : '';
  panel = new Panel(host.ui, 'lobby', `<h2>${t('lobby.title')}</h2>${top}`, items, {
    focus,
    footer: (party.players > 1 ? `<p class="note">${t('lobby.hint')}</p>` : '') + navHint(host.input),
  });
  panel.onBack = onBack;
  // press-to-assign: any device that presses a button is given to the highlighted player
  panel.onTick = () => {
    const k = panel!.focused - 1;
    if (party.players < 2 || k < 0 || k >= party.players) return;
    for (const d of ALL_DEVICES)
      if (d !== party.devices[k] && host.input.deviceActive(d)) {
        // swap with whoever had it so two players never share a device by accident
        const other = party.devices.indexOf(d);
        if (other >= 0) party.devices[other] = party.devices[k];
        party.devices[k] = d;
        save();
        re();
        return;
      }
  };
  return panel;
}

// ------------------------------------------------------------------ wardrobe
const SHOP_CHARS = ['may', 'khoi', 'vy', 'teo'];

export function shopMenu(host: MenuHost, tab: number, onBack: () => void, focus = 0): Panel {
  const slot = host.save.current();
  const char = SHOP_CHARS[tab];
  const equipped = skinOf(slot, char).id;
  const skins = SKINS.filter((s) => s.char === char);
  let panel: Panel | null = null;
  const re = (f = panel?.focused ?? focus) => host.setPanel(shopMenu(host, tab, onBack, f));
  const items: MenuItem[] = skins.map((s) => {
    const owned = s.price === 0 || slot.ownedSkins.includes(s.id);
    const state = s.id === equipped ? t('shop.equipped') : owned ? t('shop.equip') : t('shop.buy', { n: s.price });
    return {
      label: '',
      cls: `skin-card ${s.id === equipped ? 'on' : ''} ${!owned && slot.coins < s.price ? 'poor' : ''}`,
      html: () => `<span class="sk-por">${portrait(char, 'happy', s)}</span><b>${t(`skin.${s.id}`)}</b><span class="sk-state">${state}</span>`,
      action: () => {
        if (s.id === equipped) return;
        if (!buySkin(slot, s.id)) return host.notify(t('shop.poor'), 'bad');
        if (!owned) host.notify(t('shop.bought'), 'good');
        host.save.persist();
        host.onSkinsChanged();
        re();
      },
    };
  });
  items.push({ label: t('menu.back'), action: onBack, cls: 'wide' });
  const tabs = tabsHtml(SHOP_CHARS.map((c) => t(`char.${c}`)), tab, host.input);
  const html = `<h2>${t('shop.title')}</h2><p class="coins">${icon('coin', 'icon small')} ${t('shop.coins', { n: slot.coins })}</p>${tabs}`;
  panel = new Panel(host.ui, 'shop', html, items, { cols: skins.length, focus, footer: navHint(host.input) });
  const go = (i: number) => host.setPanel(shopMenu(host, i, onBack, 0));
  panel.onTab = (d) => go((tab + d + SHOP_CHARS.length) % SHOP_CHARS.length);
  panel.onBack = onBack;
  wireTabs(panel, go);
  return panel;
}

// ------------------------------------------------------------------ achievements
export function achievementsMenu(host: MenuHost, onBack: () => void, focus = 0): Panel {
  const slot = host.save.current();
  const items: MenuItem[] = ACHIEVEMENTS.map((a) => {
    const done = slot.achievements.includes(a.id);
    const v = Math.min(a.goal, statValue(slot, a.stat));
    return {
      label: '',
      cls: `ach-card ${done ? 'done' : ''}`,
      html: () =>
        `<span class="ach-ico">${icon(done ? 'star' : 'starEmpty', 'icon')}</span><span class="ach-txt"><b>${t(`ach.${a.id}.name`)}</b><small>${t(`ach.${a.id}.desc`)}</small>
         <span class="meter"><i style="width:${(v / a.goal) * 100}%"></i></span><small>${t('ach.progress', { n: v, goal: a.goal })} · ${t('ach.reward', { n: a.reward })}</small></span>`,
    };
  });
  items.push({ label: t('menu.back'), action: onBack, cls: 'wide' });
  const html = `<h2>${t('ach.title')}</h2><p class="coins">${t('ach.count', { n: slot.achievements.length, total: ACHIEVEMENTS.length })}</p>`;
  const p = new Panel(host.ui, 'achievements', html, items, { cols: 2, focus, footer: navHint(host.input) });
  p.onBack = onBack;
  return p;
}

// ------------------------------------------------------------------ player name
export function nameMenu(host: MenuHost, done: () => void): Panel {
  const slot = host.save.current();
  const suggestions = t('name.suggestions').split(',').map((s) => s.trim());
  const html = `<h2>${t('name.title')}</h2><input class="name-input" maxlength="16" placeholder="${t('name.placeholder')}" value="${slot.name.replace(/"/g, '')}">`;
  let panel: Panel | null = null;
  const field = () => panel!.el.querySelector('input') as HTMLInputElement;
  const ok = () => {
    const name = cleanName(field().value) || suggestions[Math.floor(Math.random() * suggestions.length)];
    slot.name = name;
    host.save.persist();
    host.notify(t('name.hello', { name }), 'good');
    done();
  };
  panel = new Panel(
    host.ui,
    'name',
    html,
    [
      { label: t('name.ok'), action: ok, cls: 'primary' },
      { label: `🎲 ${t('name.random')}`, action: () => (field().value = suggestions[Math.floor(Math.random() * suggestions.length)]) },
    ],
    { horizontal: true },
  );
  const inp = field();
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') ok();
    e.stopPropagation();
  });
  setTimeout(() => inp.focus(), 50);
  panel.onBack = done;
  return panel;
}
