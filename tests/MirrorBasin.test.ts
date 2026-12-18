import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { advanceBasin, initialBasinState, MIRROR_BASIN, MirrorBasin } from '../src/engine/MirrorBasin';

const water = { x: 2300, bottom: 1260, vx: 0, grounded: true, delta: 100 };

describe('Mirror basin in 12-4', () => {
  it('reveals only after a continuous pause on the basin floor', () => {
    let state = initialBasinState();
    for (let i = 0; i < 6; i++) state = advanceBasin(state, water);
    expect(state.revealed).toBe(false);
    expect(advanceBasin(state, { ...water, vx: 300 }).still).toBe(0);
    expect(advanceBasin(state, { ...water, grounded: false }).still).toBe(0);
    state = advanceBasin(state, water);
    expect(state.revealed).toBe(true);
    expect(advanceBasin(state, { ...water, x: 0 }).revealed).toBe(true);
  });

  it('finds the niche only on its landing after the reflection opens', () => {
    const niche = { ...water, x: MIRROR_BASIN.niche.x, bottom: MIRROR_BASIN.niche.top };
    expect(advanceBasin(initialBasinState(), niche).found).toBe(false);
    const open = advanceBasin(initialBasinState(), { ...water, delta: 650 });
    expect(advanceBasin(open, { ...niche, grounded: false }).found).toBe(false);
    expect(advanceBasin(open, niche).found).toBe(true);
  });

  it('places the reflection and niche on real permanent surfaces with reachable steps', () => {
    const level = ALL_LEVELS[69];
    for (const point of [MIRROR_BASIN.water, MIRROR_BASIN.niche]) {
      const top = 'y' in point ? point.y : point.top;
      expect(level.platforms.some(p => !p.crumble && p.type !== 'lava' &&
        Math.abs(p.x - point.x) < p.w / 2 && Math.abs(p.y - p.h / 2 - top) < 2)).toBe(true);
    }
    const { water: floor, ledge, niche } = MIRROR_BASIN;
    expect(floor.y - ledge.top).toBeLessThan(202);
    expect(ledge.top - niche.top).toBeLessThan(202);
    expect(ledge.x - floor.x).toBeLessThan(250);
    expect(niche.x - ledge.x).toBeLessThan(250);
    expect(MirrorBasin.create({} as any, {} as any, 69)).toBeUndefined();
  });

  it('releases the optional collider and graphics once', () => {
    const art = { setDepth: vi.fn().mockReturnThis(), destroy: vi.fn() };
    const ledge = { body: { checkCollision: {}, enable: true }, destroy: vi.fn() };
    const collider = { world: {}, destroy: vi.fn() };
    const scene = {
      add: { graphics: () => art, zone: () => ledge },
      physics: { add: { existing: vi.fn(), collider: () => collider } },
    };
    const basin = MirrorBasin.create(scene as any, {} as any, 70)!;
    expect(ledge.body.enable).toBe(false);
    basin.destroy();
    basin.destroy();
    expect(collider.destroy).toHaveBeenCalledOnce();
    expect(ledge.destroy).toHaveBeenCalledOnce();
    expect(art.destroy).toHaveBeenCalledOnce();
  });
});
