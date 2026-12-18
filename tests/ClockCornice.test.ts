import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { advanceCornice, CLOCK_CORNICE, ClockCornice } from '../src/engine/ClockCornice';

describe('Clock cornice in 11-1', () => {
  it('uses the actual landing tops of the entrance hall and niche', () => {
    const platforms = ALL_LEVELS[60].platforms;
    for (const mark of CLOCK_CORNICE) {
      expect(platforms.some(p => p.type !== 'lava' && !p.crumble &&
        Math.abs(p.x - mark.x) + mark.width / 2 <= p.w / 2 &&
        Math.abs(p.y - p.h / 2 - mark.top) < 2), `mark at ${mark.x}`).toBe(true);
    }
    expect(ClockCornice.create({} as any, {} as any, 62)).toBeUndefined();
  });

  it('follows the gold trim in order using real landings', () => {
    let step = 0;
    expect(advanceCornice(step, 1100, 620, false)).toBe(0);
    expect(advanceCornice(step, 1300, 500, true)).toBe(0);
    for (const mark of CLOCK_CORNICE) {
      step = advanceCornice(step, mark.x, mark.top, true);
    }
    expect(step).toBe(CLOCK_CORNICE.length);
    expect(advanceCornice(step, 1564, 380, true)).toBe(step);
  });

  it('destroys its graphics only once', () => {
    const art = { setDepth: vi.fn().mockReturnThis(), destroy: vi.fn() };
    const scene = { add: { graphics: () => art } };
    const cornice = ClockCornice.create(scene as any, {} as any, 61)!;
    cornice.destroy();
    cornice.destroy();
    expect(art.destroy).toHaveBeenCalledOnce();
  });
});
