import { describe, expect, it } from 'vitest';
import { getLevel } from '../src/data/levels/index';

describe('Cliff Ascent start', () => {
  it('keeps a continuous beach below the one-way stairs and a solid cliff at its end', () => {
    const level = getLevel(45);
    const beach = level.platforms.filter(p => p.type === 'sand' && p.y - p.h / 2 === 700)
      .sort((a, b) => a.x - b.x);
    let coveredUntil = 0;
    for (const p of beach) {
      if (p.x - p.w / 2 > coveredUntil) break;
      coveredUntil = Math.max(coveredUntil, p.x + p.w / 2);
    }
    expect(coveredUntil).toBeGreaterThanOrEqual(1720);
    const cliff = level.platforms.find(p => p.type === 'stone' &&
      p.x - p.w / 2 === 1720 && p.y - p.h / 2 === 300);
    expect(cliff).toBeDefined();
    expect(cliff!.y + cliff!.h / 2).toBeGreaterThanOrEqual(880);
  });
});
