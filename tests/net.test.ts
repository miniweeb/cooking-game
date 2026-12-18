import { describe, expect, it } from 'vitest';
import { Game } from '../src/game/sim';
import { LEVELS } from '../src/game/levels';
import { emptyInput } from '../src/game/types';
import { contentVersion } from '../src/net/peer';

describe('online snapshots', () => {
  it('a guest game mirrors the host after applying snapshots (stations sent only when changed)', () => {
    const host = new Game(LEVELS['1-1'], { seed: 7, players: 2, chefs: 2 });
    const guest = new Game(LEVELS['1-1'], { seed: 7, players: 2, chefs: 2 });
    const prev = new Map<number, string>();
    const first = host.snapshot(prev);
    expect(first.stations.length).toBe(host.stations.length);
    guest.applySnapshot(JSON.parse(JSON.stringify(first)));
    for (let i = 0; i < 240; i++) {
      host.step(1 / 60, [{ ...emptyInput(), moveX: 1 }, { ...emptyInput(), moveY: -1, pick: i === 120 }]);
      if (i % 2) guest.applySnapshot(JSON.parse(JSON.stringify(host.snapshot(prev))));
    }
    const quiet = host.snapshot(prev);
    expect(quiet.stations.length).toBe(0);
    expect(guest.chefs.map((c) => [c.x, c.y])).toEqual(host.chefs.map((c) => [c.x, c.y]));
    expect(guest.stations.map((s) => JSON.stringify(s))).toEqual(host.stations.map((s) => JSON.stringify(s)));
    expect(guest.orders).toEqual(host.orders);
    expect(guest.timeLeft).toBe(host.timeLeft);
    // station objects are updated in place, so the grid still points at them
    const st = guest.stations[0];
    expect(guest.stationAt(st.x, st.y)).toBe(st);
  });

  it('content version changes when game data changes', () => {
    expect(contentVersion([{ a: 1 }])).toBe(contentVersion([{ a: 1 }]));
    expect(contentVersion([{ a: 1 }])).not.toBe(contentVersion([{ a: 2 }]));
  });
});
