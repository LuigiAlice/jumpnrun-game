import { describe, expect, it } from 'vitest';
import { getLevel } from '../src/data/levels/index';

describe('Walkable terrain seams', () => {
  it.each([
    [46, 2300, 2340, 300, 'stone'],
    [37, 1910, 1950, 670, 'stone'],
    [54, 4450, 4500, 660, 'metal'],
    [36, 14250, 14300, 560, 'wood'],
    [88, 4400, 4450, 680, 'castle'],
  ] as const)('level %i has continuous %s–%s terrain', (id, left, right, top, type) => {
    const level = getLevel(id - 1);
    const surfaces = level.platforms
      .filter(p => p.type === type && !p.crumble && p.y - p.h / 2 === top)
      .map(p => [p.x - p.w / 2, p.x + p.w / 2] as const)
      .sort((a, b) => a[0] - b[0]);

    let coveredUntil = left;
    for (const [start, end] of surfaces) {
      if (start > coveredUntil) break;
      coveredUntil = Math.max(coveredUntil, end);
      if (coveredUntil >= right) break;
    }
    expect(coveredUntil).toBeGreaterThanOrEqual(right);
  });
});
