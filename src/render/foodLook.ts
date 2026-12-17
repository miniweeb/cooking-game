// Visual vocabulary for foods: one spec drives both the 3D model and the SVG icon.
export type Shape =
  | 'sack'
  | 'carton'
  | 'block'
  | 'balls'
  | 'berry'
  | 'pile'
  | 'bowl'
  | 'swirl'
  | 'cake'
  | 'cupcake'
  | 'donut'
  | 'croissant'
  | 'puff'
  | 'macaron'
  | 'pizza'
  | 'blob'
  | 'sheet'
  | 'rings'
  | 'slices'
  | 'cubes'
  | 'bar'
  | 'sticks'
  | 'layers'
  | 'charred';

export interface Look {
  shape: Shape;
  c1: number;
  c2?: number;
  c3?: number;
  n?: number;
}

const L = (shape: Shape, c1: number, c2?: number, c3?: number, n?: number): Look => ({ shape, c1, c2, c3, n });

export const FOOD_LOOK: Record<string, Look> = {
  flour: L('sack', 0xf3ead8, 0x6aa9e9),
  flour_sifted: L('pile', 0xffffff, 0xd9e8f5),
  almond: L('sack', 0xe9c9a0, 0xc77d3a),
  almond_sifted: L('pile', 0xf0d6b0, 0xd9e8f5),
  egg: L('balls', 0xfff6e6, 0xf8e3c4, undefined, 2),
  sugar: L('sack', 0xffffff, 0xff8fab),
  butter: L('block', 0xffe08a, 0xfff3c4),
  milk: L('carton', 0xffffff, 0x4cc9f0),
  cream: L('carton', 0xffffff, 0x5aa9e6),
  cocoa: L('sack', 0x7b4a2e, 0xffd166),
  matcha: L('sack', 0x8bbf5a, 0xfff3dc),
  chocolate: L('bar', 0x5a3221, 0x7b4a2e),
  choco_shaved: L('pile', 0x6b3a26, 0xfff3dc),
  strawberry: L('berry', 0xe8304a, 0x4caf50),
  strawberry_sliced: L('slices', 0xe8304a, 0xffb3c0),
  mango: L('balls', 0xffb627, 0xff9505, undefined, 1),
  mango_diced: L('cubes', 0xffb627, 0xff9505),
  blueberry: L('balls', 0x4361ee, 0x3a0ca3, undefined, 5),
  sprinkles: L('pile', 0xff70a6, 0x70d6ff, 0xffd670),
  salted_egg: L('balls', 0xff9f1c, 0xffbf69, undefined, 3),
  salted_egg_chopped: L('cubes', 0xff9f1c, 0xffbf69),
  floss: L('pile', 0xc68b59, 0xa86b3c),
  tomato: L('balls', 0xe63946, 0x4caf50, undefined, 2),
  tomato_chopped: L('bowl', 0xd62828, 0xc9d3dc),
  cheese: L('block', 0xffd166, 0xffe8a3),
  cheese_grated: L('pile', 0xffd166, 0xfff3dc),
  sausage: L('sticks', 0xc1440e, 0xe76f51, undefined, 2),
  sausage_sliced: L('slices', 0xc1440e, 0xe9967a),
  crackers: L('block', 0xe0a458, 0xc98b3c),
  crumbs: L('pile', 0xd9a066, 0xc98b3c),
  cream_cheese: L('block', 0xfffaf0, 0x9bd0f5),
  mascarpone: L('carton', 0xfffaf0, 0x2ec4b6),
  ladyfinger: L('sticks', 0xf2c46d, 0xfff3dc, undefined, 3),

  batter: L('bowl', 0xf7dc94, 0xc9d3dc),
  batter_choco: L('bowl', 0x7b4a2e, 0xc9d3dc),
  batter_matcha: L('bowl', 0x9ccc65, 0xc9d3dc),
  sponge: L('cake', 0xf2c46d, 0xd99a3f),
  sponge_choco: L('cake', 0x7b4a2e, 0x5a3221),
  sponge_matcha: L('cake', 0x9ccc65, 0x7cb342),
  cream_whipped: L('swirl', 0xfffbf2),
  cake_frosted: L('cake', 0xfffbf2, 0xf2c46d, 0xfffbf2),
  cake_frosted_choco: L('cake', 0xfffbf2, 0x7b4a2e, 0xfffbf2),
  cake_frosted_matcha: L('cake', 0xfffbf2, 0x9ccc65, 0xfffbf2),
  cupcake: L('cupcake', 0xf2c46d, 0xff8fab),
  cream_piped: L('swirl', 0xffe5ec),
  butter_sauce: L('bowl', 0xfff1a8, 0xfff8ec),
  dough: L('blob', 0xf6e2b3),
  dough_sheet: L('sheet', 0xf6e2b3),
  dough_chilled: L('sheet', 0xe3f2fd, 0xf6e2b3),
  croissant_raw: L('croissant', 0xf6e2b3),
  croissant: L('croissant', 0xe9a23b),
  donut_rings: L('rings', 0xf6e2b3),
  donut: L('donut', 0xe9a23b, 0xffd6a5),
  ganache: L('bowl', 0x4a2617, 0xc9d3dc),
  ganache_piped: L('swirl', 0x5a3221),
  custard: L('bowl', 0xffe066, 0xc9d3dc),
  custard_piped: L('swirl', 0xffe066),
  choux_paste: L('bowl', 0xf3d9a4, 0xc9d3dc),
  choux_raw: L('puff', 0xf6e2b3),
  choux_shell: L('puff', 0xe9a23b),
  meringue: L('swirl', 0xffffff),
  macaron_batter: L('bowl', 0xffafcc, 0xc9d3dc),
  macaron_raw: L('macaron', 0xffd6e0, 0xffd6e0),
  macaron_shell: L('macaron', 0xffafcc, 0xfff3dc),
  pizza_raw: L('pizza', 0xf6e2b3, 0xd62828, 0xffd166),
  pizza: L('pizza', 0xe9a23b, 0xd62828, 0xffd166),
  pizza_sausage_raw: L('pizza', 0xf6e2b3, 0xd62828, 0xc1440e),
  pizza_sausage: L('pizza', 0xe9a23b, 0xd62828, 0xc1440e),
  espresso: L('bowl', 0x3b2416, 0xffffff),
  ladyfinger_soaked: L('sticks', 0x9c6b3c, 0x6f4426, undefined, 3),
  mascarpone_cream: L('bowl', 0xfff5e1, 0xc9d3dc),
  tiramisu_set: L('layers', 0xfff5e1, 0x9c6b3c),
  tiramisu: L('layers', 0x6f4426, 0x9c6b3c, 0xfff5e1),
  cheese_batter: L('bowl', 0xfff8e1, 0xc9d3dc),
  cheesecake_baked: L('cake', 0xffe8a3, 0xe0a458),
  cheesecake_set: L('cake', 0xfff3c4, 0xd9a066),
  cheesecake_icy: L('cake', 0xcfefff, 0x9bd0f5),
  cheesecake_torched: L('cake', 0x8c5a2b, 0xd9a066, 0xfff3c4),
  charred: L('charred', 0x2f2a28),
};

export const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
