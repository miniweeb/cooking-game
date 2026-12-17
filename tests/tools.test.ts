import { describe, expect, it } from 'vitest';
import { Game } from '../src/game/sim';
import { emptyInput, type PlayerInput, type Station, type StationType } from '../src/game/types';
import { labLevel } from './lab';

const mk = () => new Game(labLevel(['cream_cake']), { seed: 1 });
const st = (g: Game, t: StationType) => g.stations.find((s) => s.type === t)!;
const run = (g: Game, n: number, inp: Partial<PlayerInput> = {}) => {
  for (let i = 0; i < n; i++) g.step(1 / 60, [{ ...emptyInput(), ...inp }]);
};
/** Put chef 0 next to station `s`, facing it. */
function face(g: Game, s: Station) {
  const c = g.chefs[0];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (const [dx, dy] of dirs) {
    if (!g.solid(s.x + dx, s.y + dy)) {
      c.x = s.x + dx;
      c.y = s.y + dy;
      c.face = Math.atan2(-dy, -dx);
      c.vx = c.vy = 0;
      expect(g.targetStation(c)).toBe(s);
      return;
    }
  }
  throw new Error('no access');
}

/** An empty counter the chef can stand next to. */
const freeCounter = (g: Game) =>
  g.stations.find((s) => s.type === 'counter' && !s.item && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !g.solid(s.x + dx, s.y + dy)))!;

describe('tool mechanics', () => {
  it('rolling pin needs repeated taps, holding does nothing', () => {
    const g = mk();
    const r = st(g, 'roller');
    r.item = g.makeItem('food', 'dough');
    face(g, r);
    run(g, 120, { use: true });
    expect(r.item.food).toBe('dough');
    for (let i = 0; i < 7; i++) {
      run(g, 1, { use: true, useTap: true });
      run(g, 1);
    }
    expect(r.item.food).toBe('dough_sheet');
  });

  it('donut burns if not flipped, cooks if flipped', () => {
    const g = mk();
    const f = st(g, 'fryer');
    f.item = g.makeItem('food', 'donut_rings');
    run(g, 60 * 7);
    expect(f.item.food).toBe('charred');

    const g2 = mk();
    const f2 = st(g2, 'fryer');
    f2.item = g2.makeItem('food', 'donut_rings');
    run(g2, 60 * 3);
    expect(f2.item.flip).toBe(1);
    face(g2, f2);
    run(g2, 1, { useTap: true, use: true });
    expect(f2.item.flip).toBe(2);
    run(g2, 60 * 4);
    expect(f2.item.food).toBe('donut');
  });

  it('freezer over-freezes, counter thaws it back', () => {
    const g = mk();
    const fz = st(g, 'freezer');
    const tin = g.makeItem('tin');
    tin.contents = ['cheesecake_baked'];
    fz.item = tin;
    run(g, 60 * 6);
    expect(tin.contents).toEqual(['cheesecake_set']);
    run(g, 60 * 7);
    expect(tin.contents).toEqual(['cheesecake_icy']);
    expect(fz.fire).toBe(0);
    fz.item = null;
    const counter = g.stations.find((s) => s.type === 'counter' && !s.item)!;
    counter.item = tin;
    run(g, 60 * 6);
    expect(tin.contents).toEqual(['cheesecake_set']);
  });

  it('torch caramelises then burns if held too long', () => {
    const g = mk();
    const counter = g.stations.find((s) => s.type === 'counter' && !s.item && s.y === 6)!;
    const tin = g.makeItem('tin');
    tin.contents = ['cheesecake_set'];
    counter.item = tin;
    face(g, counter);
    g.chefs[0].held = g.makeItem('torch');
    run(g, 60 * 2.2, { use: true });
    expect(tin.contents).toEqual(['cheesecake_torched']);
    run(g, 60 * 3, { use: true });
    expect(tin.contents).toEqual(['charred']);
  });

  it('piping bag has 3 charges and adds piped cream to a plate', () => {
    const g = mk();
    const counter = g.stations.find((s) => s.type === 'counter' && !s.item && s.y === 6)!;
    const plate = g.makeItem('plate');
    plate.contents = ['cupcake'];
    counter.item = plate;
    face(g, counter);
    const bag = g.makeItem('piping');
    bag.contents = ['cream_whipped'];
    bag.count = 3;
    g.chefs[0].held = bag;
    run(g, 60 * 1.5, { use: true });
    expect(plate.contents).toContain('cream_piped');
    expect(bag.count).toBe(2);
  });

  it('coffee machine brews only after a tap', () => {
    const g = mk();
    const cm = st(g, 'coffee');
    cm.item = g.makeItem('cup');
    run(g, 60 * 4);
    expect(cm.item.contents).toEqual([]);
    face(g, cm);
    run(g, 1, { useTap: true, use: true });
    run(g, 60 * 3.2);
    expect(cm.item.contents).toEqual(['espresso']);
  });

  it('espresso + ladyfinger combine instantly in a dish', () => {
    const g = mk();
    const counter = g.stations.find((s) => s.type === 'counter' && !s.item && s.y === 6)!;
    const dish = g.makeItem('dish');
    dish.contents = ['espresso'];
    counter.item = dish;
    expect(g.insert(counter, g.makeItem('food', 'ladyfinger'))).toBe(true);
    expect(dish.contents).toEqual(['ladyfinger_soaked']);
  });

  it('mixer chains: meringue + almond -> macaron batter', () => {
    const g = mk();
    const m = st(g, 'mixer');
    g.insert(m, g.makeItem('food', 'egg'));
    g.insert(m, g.makeItem('food', 'sugar'));
    run(g, 60 * 4.2);
    expect(m.mixer!.out).toBe('meringue');
    expect(g.insert(m, g.makeItem('food', 'almond_sifted'))).toBe(true);
    run(g, 60 * 3.2);
    expect(m.mixer!.out).toBe('macaron_batter');
  });

  it('mixer bowl can be carried off, filled on a counter, and mixed again', () => {
    const g = mk();
    const m = st(g, 'mixer');
    g.insert(m, g.makeItem('food', 'egg'));
    face(g, m);
    run(g, 1, { pick: true });
    const bowl = g.chefs[0].held!;
    expect(bowl.type).toBe('bowl');
    expect(bowl.contents).toEqual(['egg']);
    expect(m.mixer!.away).toBe(true);
    // a bowl-less stand neither mixes nor accepts food
    expect(g.insert(m, g.makeItem('food', 'sugar'))).toBe(false);
    // set it on a counter and tip sugar in there
    const counter = freeCounter(g);
    face(g, counter);
    run(g, 1, { pick: true });
    expect(counter.item).toBe(bowl);
    expect(g.insert(counter, g.makeItem('food', 'sugar'))).toBe(true);
    expect(bowl.contents).toEqual(['egg', 'sugar']);
    run(g, 60 * 5);
    expect(bowl.mix!.out).toBeNull(); // no mixing off the stand
    run(g, 1, { pick: true });
    face(g, m);
    run(g, 1, { pick: true });
    expect(m.mixer!.away).toBe(false);
    run(g, 60 * 4.2);
    expect(m.mixer!.out).toBe('meringue');
  });

  it('finished batter is poured from a carried bowl into a tin', () => {
    const g = mk();
    const m = st(g, 'mixer');
    m.mixer!.out = 'batter';
    face(g, m);
    run(g, 1, { pick: true });
    const bowl = g.chefs[0].held!;
    expect(bowl.contents).toEqual(['batter']);
    const counter = freeCounter(g);
    const tin = g.makeItem('tin');
    counter.item = tin;
    face(g, counter);
    run(g, 1, { pick: true });
    expect(tin.contents).toEqual(['batter']);
    expect(bowl.contents).toEqual([]);
    expect(g.chefs[0].held).toBe(bowl);
  });

  it('turntable frosts sponge + cream on a plate', () => {
    const g = mk();
    const tt = st(g, 'turntable');
    const plate = g.makeItem('plate');
    plate.contents = ['sponge', 'cream_whipped'];
    tt.item = plate;
    face(g, tt);
    run(g, 60 * 2.6, { use: true });
    expect(plate.contents).toEqual(['cake_frosted']);
  });

  it('pizza oven cooks fast and burns fast', () => {
    const g = mk();
    const z = st(g, 'pizzaOven');
    const peel = g.makeItem('peel');
    peel.contents = ['dough_sheet', 'tomato_chopped', 'cheese_grated'];
    z.item = peel;
    run(g, 60 * 4.2);
    expect(peel.contents).toEqual(['pizza']);
    run(g, 60 * 4);
    expect(peel.contents).toEqual(['charred']);
  });

  it('fridge never burns', () => {
    const g = mk();
    const fr = st(g, 'fridge');
    fr.item = g.makeItem('food', 'dough_sheet');
    run(g, 60 * 40);
    expect(fr.item.food).toBe('dough_chilled');
  });
});
