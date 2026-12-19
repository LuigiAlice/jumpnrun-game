import { describe, expect, it } from 'vitest';
import { getLevel } from '../src/data/levels/index';

describe('Sandy Shores start', () => {
  it('catches a missed jump below the first one-way step', () => {
    const level = getLevel(42);
    const beach = level.platforms.find(p => p.type === 'sand' &&
      p.x - p.w / 2 === 900 && p.x + p.w / 2 === 1140 && p.y - p.h / 2 === 620);
    expect(beach).toBeDefined();
    const step = level.platforms.find(p => p.type === 'platform_easy' &&
      p.x - p.w / 2 === 940 && p.x + p.w / 2 === 1100 && p.y - p.h / 2 === 510);
    expect(step).toBeDefined();
    const shore = level.platforms.find(p => p.type === 'sand' &&
      p.x - p.w / 2 === 1140 && p.y - p.h / 2 === 550);
    expect(shore).toBeDefined();
    expect(shore!.y + shore!.h / 2).toBeGreaterThanOrEqual(620);
  });
});
