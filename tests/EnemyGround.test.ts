import { describe, expect, it } from 'vitest';
import { hasWalkerSupport, isWalkerSurface, walkerSpawn } from '../src/engine/EnemyGround';
import { ALL_LEVELS, type Platform } from '../src/data/levels';

const snow: Platform = { x: 100, y: 120, w: 200, h: 40, type: 'snow' };

describe('Ground walkers', () => {
  it('aligns the full body above snow and ice at spawn', () => {
    const ice = { ...snow, type: 'ice' as const };
    expect(walkerSpawn({ x: 80, y: 72 }, 28, 42, [snow])).toEqual({ x: 80, y: 78.5 });
    expect(walkerSpawn({ x: 80, y: 72 }, 28, 42, [ice])).toEqual({ x: 80, y: 78.5 });
    const level = ALL_LEVELS[22];
    const heights: Record<string, number> = { forest_imp: 42, hedgehog: 32, robot: 34, snail: 34 };
    for (const enemy of level.enemies) {
      const height = heights[enemy.type];
      const spawn = walkerSpawn(enemy, 28, height, level.platforms)!;
      expect(spawn.x).toBe(enemy.x);
      expect(level.platforms.some(p => isWalkerSurface(p.type) &&
        spawn.x - 14 >= p.x - p.w / 2 && spawn.x + 14 <= p.x + p.w / 2 &&
        Math.abs(spawn.y + height / 2 - (p.y - p.h / 2)) <= 1)).toBe(true);
    }
  });

  it('rejects invisible and hazardous support and keeps the body clear of nearby solids', () => {
    for (const type of ['hidden', 'lava', 'pipe'] as const) {
      expect(walkerSpawn({ x: 80, y: 72 }, 28, 42, [{ ...snow, type }])).toBeUndefined();
    }
    expect(walkerSpawn({ x: 80, y: 72 }, 28, 42, [{ ...snow, type: 'water' }])).toEqual({ x: 80, y: 78.5 });
    const wall: Platform = { x: 100, y: 60, w: 200, h: 50, type: 'stone' };
    const spawn = walkerSpawn({ x: 80, y: 72 }, 28, 42, [snow, wall]);
    expect(spawn).toEqual({ x: 80, y: 13.5 });
  });

  it('turns before the leading foot leaves a ledge in either direction', () => {
    const spans = [{ left: 0, right: 100, top: 80 }];
    expect(hasWalkerSupport({ left: 65, right: 90, bottom: 80 }, 100, 16, spans)).toBe(true);
    expect(hasWalkerSupport({ left: 74, right: 99, bottom: 80 }, 100, 16, spans)).toBe(false);
    expect(hasWalkerSupport({ left: 1, right: 26, bottom: 80 }, -100, 16, spans)).toBe(false);
    expect(hasWalkerSupport({ left: 10, right: 35, bottom: 80 }, -100, 16, spans)).toBe(true);
    expect(hasWalkerSupport({ left: 65, right: 90, bottom: 80 }, 100, 16,
      [...spans, { left: 100, right: 200, top: 80 }])).toBe(true);
    expect(hasWalkerSupport({ left: 65, right: 90, bottom: 80 }, 100, 16,
      [{ left: 0, right: 200, top: 140 }])).toBe(false);
  });
});
