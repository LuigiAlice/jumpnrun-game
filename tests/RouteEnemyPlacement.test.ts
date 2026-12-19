import { expect, it } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';

it('keeps walkers clear of adjacent steps after reshaping their routes', () => {
  for (const [id, x, type] of [
    [40, 2835, 'forest_imp'], [42, 2610, 'snail'], [76, 6100, 'snail'], [89, 7120, 'robot'],
  ] as const) {
    const level = ALL_LEVELS[id - 1];
    const enemy = level.enemies.find(e => e.type === type && Math.abs(e.x - x) <= 64);
    expect(enemy, `L${id} walker`).toBeDefined();
    const e = enemy!;
    const solid = level.platforms.filter(p => !p.type.startsWith('platform_') &&
      !['lava', 'pipe', 'pipe_top', 'bubble'].includes(p.type));
    expect(solid.filter(p => e.x + 16 > p.x - p.w / 2 + 2 && e.x - 16 < p.x + p.w / 2 - 2 &&
      e.y + 21 > p.y - p.h / 2 + 2 && e.y - 21 < p.y + p.h / 2 - 2), `L${id} overlap`).toEqual([]);
    expect(solid.some(p => e.x - 16 >= p.x - p.w / 2 && e.x + 16 <= p.x + p.w / 2 &&
      p.y - p.h / 2 >= e.y + 19 && p.y - p.h / 2 <= e.y + 61), `L${id} support`).toBe(true);
  }
});
