import { describe, expect, it } from 'vitest';
import { DEFAULT_KEYS, DEFAULT_PAD, findConflicts, padLabel, padStyle } from '../src/core/input';
import { defaultSettings, sanitizeSettings } from '../src/core/settings';
import { padConflicts, isUnlocked } from '../src/ui/menus';
import { MemoryStorage, SaveStore } from '../src/core/save';

describe('settings', () => {
  it('sanitizes garbage to defaults', () => {
    expect(sanitizeSettings(null)).toEqual(defaultSettings());
    expect(sanitizeSettings('x')).toEqual(defaultSettings());
    const s = sanitizeSettings({ lang: 'fr', music: 9, sfx: 'a', textScale: 7, shake: 1, input: { deadzone: -1, keys: [{ pick: [5] }], pads: 'no' } });
    expect(s.lang).toBe('vi');
    expect(s.music).toBe(1);
    expect(s.sfx).toBe(defaultSettings().sfx);
    expect(s.textScale).toBe(1);
    expect(s.shake).toBe(true);
    expect(s.input.deadzone).toBe(0.05);
    expect(s.input.keys[0].pick).toEqual(DEFAULT_KEYS[0].pick);
  });
  it('keeps valid custom bindings', () => {
    const s = sanitizeSettings({ lang: 'en', input: { keys: [{ pick: ['KeyJ'] }], pads: [{ dash: [7] }], rumble: false } });
    expect(s.lang).toBe('en');
    expect(s.input.keys[0].pick).toEqual(['KeyJ']);
    expect(s.input.pads[0].dash).toEqual([7]);
    expect(s.input.rumble).toBe(false);
  });
});

describe('bindings', () => {
  it('default keys have no conflicts', () => {
    expect(findConflicts(DEFAULT_KEYS, 2)).toEqual([]);
    expect(padConflicts(DEFAULT_PAD).size).toBe(0);
  });
  it('detects duplicate keys across players', () => {
    const keys = structuredClone(DEFAULT_KEYS);
    keys[1].pick = ['Space'];
    const c = findConflicts(keys, 2);
    expect(c).toHaveLength(1);
    expect(c[0]).toMatchObject({ p: 0, a: 'pick', p2: 1, a2: 'pick', code: 'Space' });
  });
  it('detects duplicate pad buttons', () => {
    const pad = structuredClone(DEFAULT_PAD);
    pad.dash = [0];
    expect([...padConflicts(pad)].sort()).toEqual(['dash', 'pick']);
  });
  it('labels pad buttons per controller family', () => {
    expect(padStyle('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)')).toBe('xbox');
    expect(padStyle('DualSense Wireless Controller (Vendor: 054c)')).toBe('playstation');
    expect(padStyle('USB Gamepad')).toBe('generic');
    expect(padLabel('xbox', 0)).toBe('A');
    expect(padLabel('playstation', 0)).toBe('✕');
  });
});

describe('level unlocks', () => {
  it('first level open, next needs a star', () => {
    const save = new SaveStore(new MemoryStorage());
    expect(isUnlocked(save, '1-1')).toBe(true);
    expect(isUnlocked(save, '9-9')).toBe(false);
  });
});
