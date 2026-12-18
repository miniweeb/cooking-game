import { describe, expect, it } from 'vitest';
import { MemoryStorage, SAVE_VERSION, SaveStore, migrateSlot } from '../src/core/save';

describe('save system', () => {
  it('starts empty and creates a slot on demand', () => {
    const s = new SaveStore(new MemoryStorage());
    expect(s.slot(0)).toBeNull();
    s.current();
    expect(s.slot(0)).not.toBeNull();
  });

  it('records levels and persists across loads', () => {
    const mem = new MemoryStorage();
    const s = new SaveStore(mem);
    s.select(1);
    expect(s.recordLevel('1-1', 150, 2)).toBe(true);
    expect(s.recordLevel('1-1', 90, 1)).toBe(false);
    const s2 = new SaveStore(mem);
    expect(s2.active).toBe(1);
    expect(s2.slot(1)!.levels['1-1']).toEqual({ stars: 2, best: 150, plays: 2 });
    expect(s2.slot(0)).toBeNull();
  });

  it('keeps 3 independent slots', () => {
    const s = new SaveStore(new MemoryStorage());
    for (let i = 0; i < 3; i++) {
      s.newSlot(i);
      s.recordLevel(`1-${i + 1}`, 10 * (i + 1), 1);
    }
    expect(Object.keys(s.slot(0)!.levels)).toEqual(['1-1']);
    expect(Object.keys(s.slot(2)!.levels)).toEqual(['1-3']);
    s.deleteSlot(1);
    expect(s.slot(1)).toBeNull();
  });

  it('survives corrupted JSON without crashing and backs it up', () => {
    const mem = new MemoryStorage();
    mem.setItem('cloud9.save', '{"slots": [ {broken');
    const s = new SaveStore(mem);
    expect(s.recovered).toBe(true);
    expect(s.slot(0)).toBeNull();
    expect(mem.getItem('cloud9.save.corrupt')).toContain('broken');
    s.recordLevel('1-1', 50, 1);
    expect(new SaveStore(mem).slot(0)!.levels['1-1'].best).toBe(50);
  });

  it('sanitises garbage fields', () => {
    const mem = new MemoryStorage();
    mem.setItem(
      'cloud9.save',
      JSON.stringify({ active: 99, slots: [{ v: 2, levels: { '1-1': { stars: 9, best: -5 }, hack: {} }, memories: [1, 'm1', 'm1'] }] }),
    );
    const s = new SaveStore(mem);
    expect(s.active).toBe(2);
    expect(s.slot(0)!.levels['1-1']).toEqual({ stars: 3, best: 0, plays: 0 });
    expect(s.slot(0)!.levels.hack).toBeUndefined();
    expect(s.slot(0)!.memories).toEqual(['m1']);
  });

  it('migrates v1 saves', () => {
    const slot = migrateSlot({ v: 1, stars: { '1-1': 2 }, best: { '1-1': 120, '1-2': 40 } })!;
    expect(slot.v).toBe(SAVE_VERSION);
    expect(slot.levels['1-1']).toEqual({ stars: 2, best: 120, plays: 1 });
    expect(slot.levels['1-2'].stars).toBe(0);
  });

  it('refuses saves from a newer version', () => {
    expect(migrateSlot({ v: SAVE_VERSION + 1 })).toBeNull();
  });

  it('exports and imports with checksum', () => {
    const a = new SaveStore(new MemoryStorage());
    a.recordLevel('2-3', 321, 3);
    a.mark('memories', 'mem-2-3');
    const file = a.exportSlot();
    const b = new SaveStore(new MemoryStorage());
    expect(b.importSlot(2, file)).toEqual({ ok: true });
    expect(b.slot(2)!.levels['2-3'].best).toBe(321);
    expect(b.slot(2)!.memories).toEqual(['mem-2-3']);
    const tampered = file.replace('321', '999');
    expect(b.importSlot(0, tampered)).toEqual({ ok: false, error: 'check' });
    expect(b.importSlot(0, 'not json')).toEqual({ ok: false, error: 'parse' });
    expect(b.importSlot(0, '{"magic":"x"}')).toEqual({ ok: false, error: 'magic' });
  });

  it('works without storage (private mode) and when writes throw', () => {
    const s = new SaveStore(null);
    s.recordLevel('1-1', 10, 1);
    expect(s.slot()!.levels['1-1'].best).toBe(10);
    const throwing = new MemoryStorage();
    throwing.setItem = () => {
      throw new Error('quota');
    };
    const t = new SaveStore(throwing);
    expect(() => t.recordLevel('1-1', 10, 1)).not.toThrow();
  });

  it('settings merge with defaults and ignore wrong types', () => {
    const mem = new MemoryStorage();
    const s = new SaveStore(mem);
    s.saveSettings({ lang: 'en', music: 'loud' });
    const got = s.loadSettings({ lang: 'vi', music: 0.5, sfx: 0.8 });
    expect(got).toEqual({ lang: 'en', music: 0.5, sfx: 0.8 });
  });
  it('save code (one line of text) moves a profile to another browser, names with diacritics intact', () => {
    const a = new SaveStore(new MemoryStorage());
    a.current().name = 'Mây Bánh';
    a.recordLevel('1-2', 200, 3);
    const code = a.exportCode();
    expect(code.startsWith('MAYSAVE.')).toBe(true);
    expect(code).not.toMatch(/\s/);
    const b = new SaveStore(new MemoryStorage());
    expect(b.importSlot(2, `  ${code}\n`)).toEqual({ ok: true });
    expect(b.slot(2)!.name).toBe('Mây Bánh');
    expect(b.slot(2)!.levels['1-2'].stars).toBe(3);
    expect(b.importSlot(0, 'MAYSAVE.!!!').ok).toBe(false);
  });
});

describe('v5 migration (4 levels per month)', () => {
  it('moves the old 1-5 boss record onto 1-4', async () => {
    const { migrateSlot } = await import('../src/core/save');
    const s = migrateSlot({ v: 4, levels: { '1-4': { stars: 1, best: 10, plays: 1 }, '1-5': { stars: 3, best: 400, plays: 2 } } })!;
    expect(s.levels['1-4']).toEqual({ stars: 3, best: 400, plays: 2 });
    expect(s.levels['1-5']).toBeUndefined();
  });
});
