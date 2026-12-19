import { expect, it } from 'vitest';
import { basketTexture, FUNGI, goldenFind } from '../src/art/forestFinds';
import { ALL_LEVELS } from '../src/data/levels';

it('gives each biome its own mushroom and chooses an existing gold pickup', () => {
  expect(new Set(Object.values(FUNGI).map(([name]) => name)).size).toBe(15);
  for (const level of ALL_LEVELS) {
    expect(FUNGI[level.biome]).toBeDefined();
    const gold = goldenFind(level.coins, level.width);
    if (level.coins.length) expect(level.coins.filter(c => c === gold)).toHaveLength(1);
    else expect(gold).toBeUndefined();
  }
});

it('fills the basket in five stages and starts a fresh basket after 25', () => {
  expect([0, 1, 5, 6, 11, 16, 25, 26].map(basketTexture)).toEqual([
    'basket_0', 'basket_1', 'basket_1', 'basket_2', 'basket_3', 'basket_4', 'basket_5', 'basket_1',
  ]);
});
