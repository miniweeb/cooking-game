import foods from '../../src/data/foods.json';
export const RAW_FOODS = Object.entries(foods.foods as Record<string, { raw?: boolean }>)
  .filter(([, v]) => v.raw)
  .map(([k]) => k);
