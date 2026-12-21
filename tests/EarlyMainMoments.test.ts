import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { EARLY_MOMENTS, EarlyMainMoments } from '../src/engine/EarlyMainMoments';
import { getBiomeGravity } from '../src/config';
import { Physics } from '../src/engine/Physics';

function fixture(id: number) {
  const graphics = new Proxy({}, {
    get: (_, key) => key === 'destroy' ? destroy : (..._args: unknown[]) => graphics,
  });
  const destroy = vi.fn();
  const body = { enable: true, center: { x: 0 }, bottom: 0, blocked: { down: false }, touching: { down: false } };
  const scene = { add: { graphics: () => graphics } };
  const moment = new EarlyMainMoments(scene as never, { body } as never, ALL_LEVELS[id - 1]);
  function position(x: number, feet: number, grounded: boolean) {
    body.center.x = x;
    body.bottom = feet;
    body.blocked.down = grounded;
    moment.update(16);
  }
  return { moment, position, destroy };
}

describe('EarlyMainMoments', () => {
  it('places all thirty moments on authored collision surfaces', () => {
    expect(Object.keys(EARLY_MOMENTS).map(Number)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    for (const [id, cue] of Object.entries(EARLY_MOMENTS)) {
      const platforms = ALL_LEVELS[Number(id) - 1].platforms;
      const end = cue.end ?? cue.x;
      expect(platforms.some(p => !['lava', 'pipe', 'pipe_top', 'hidden', 'brick', 'brick_multi', 'brick_secret'].includes(p.type) &&
        p.x - p.w / 2 <= cue.x && p.x + p.w / 2 >= end && Math.abs(p.y - p.h / 2 - cue.top) < 1),
      `L${id}: ${cue.x}–${end} at ${cue.top}`).toBe(true);
    }
  });

  it('can reach every marked surface from the authored start with biome gravity', () => {
    for (const [id, cue] of Object.entries(EARLY_MOMENTS)) {
      const level = ALL_LEVELS[Number(id) - 1];
      const platforms = level.platforms.filter(p =>
        !['lava', 'pipe', 'pipe_top', 'hidden', 'brick', 'brick_multi', 'brick_secret'].includes(p.type));
      const physics = new Physics(platforms, level.width, level.height, level.movingPlatforms ?? [], getBiomeGravity(level.biome));
      const reachable = physics.getReachablePlatforms(level.playerStart.x, level.playerStart.y);
      expect(reachable.some(p => p.x - p.w / 2 <= cue.x && p.x + p.w / 2 >= (cue.end ?? cue.x) &&
        Math.abs(p.y - p.h / 2 - cue.top) < 1), `L${id}: reachable marker`).toBe(true);
    }
  }, 30000);

  it('responds to a real crossing near the path and preserves the result', () => {
    const f = fixture(1);
    f.position(330, 530, true);
    f.position(360, 800, false);
    expect(f.moment.hasResponded).toBe(false);
    f.position(330, 530, true);
    f.position(360, 530, true);
    expect(f.moment.hasResponded).toBe(true);
    f.position(1000, 530, true);
    expect(f.moment.hasResponded).toBe(true);
    f.moment.destroy();
    f.moment.destroy();
    expect(f.destroy).toHaveBeenCalledOnce();
  });

  it('requires an airborne-to-ground transition in the landing area', () => {
    const f = fixture(2);
    f.position(1200, 490, true);
    expect(f.moment.hasResponded).toBe(false);
    f.position(1190, 450, false);
    f.position(1200, 490, true);
    expect(f.moment.hasResponded).toBe(true);
    const missed = fixture(2);
    missed.position(1100, 450, false);
    missed.position(1110, 490, true);
    missed.position(1200, 490, true);
    expect(missed.moment.hasResponded).toBe(false);
  });
});
