import { describe, expect, it } from 'vitest';
import { getBiomeGravity } from '../src/config';
import { Physics } from '../src/engine/Physics';
import { ALL_LEVELS } from '../src/data/levels';
import { canTraverseStageRoute, surfaceTop } from './stageRouteJump';
import { WONDER_STAGE_EVENT_LEVELS } from '../src/data/levels/wonderStageEvents';

describe('Wonder stage routes', () => {
  it('adds optional animated platforms to 80 levels and preserves the flower, wind and boss set pieces', () => {
    expect(WONDER_STAGE_EVENT_LEVELS).toHaveLength(80);
    for (const id of [1, 2, 6, 32, 38, 44, 50, 55, 58, 90]) {
      expect(ALL_LEVELS[id - 1].stageEvents).toBeUndefined();
    }

    for (const id of WONDER_STAGE_EVENT_LEVELS) {
      const level = ALL_LEVELS[id - 1];
      const [event] = level.stageEvents ?? [];
      expect(event, `L${id}`).toBeDefined();
      expect(event.targets.length).toBeGreaterThanOrEqual(1);
      expect(event.targets.length).toBeLessThanOrEqual(3);
      expect(event.trigger.x).toBeGreaterThanOrEqual(0);
      expect(event.trigger.x + event.trigger.w).toBeLessThanOrEqual(level.width);
      expect(event.trigger.y).toBeGreaterThanOrEqual(0);
      expect(event.trigger.y + event.trigger.h).toBeLessThanOrEqual(level.height);
      for (const target of event.targets) {
        expect(target.x - target.w / 2).toBeGreaterThanOrEqual(0);
        expect(target.x + target.w / 2).toBeLessThanOrEqual(level.width);
        expect(target.y).toBeGreaterThan(0);
        expect(target.y).toBeLessThan(level.height);
        expect(level.platforms.some(p =>
          Math.abs(p.x - target.x) < (p.w + target.w) / 2 &&
          Math.abs(p.y - target.y) < (p.h + target.h) / 2,
        ), `L${id} route platform overlaps terrain`).toBe(false);
      }
    }
  });
});


it('offers collision-clear normal-speed jumps in both directions on every event route', () => {
  const failures: number[] = [];
  for (const level of ALL_LEVELS) for (const event of level.stageEvents ?? []) {
    const x = event.trigger.x + event.trigger.w / 2;
    const y = event.trigger.y + event.trigger.h;
    const support = level.platforms.find(p => surfaceTop(p) === y &&
      Math.abs(p.x - x) <= p.w / 2 - 29 && !['lava', 'pipe', 'pipe_top'].includes(p.type));
    const physics = new Physics(level.platforms, level.width, level.height, [], getBiomeGravity(level.biome));
    const reachable = physics.getReachablePlatforms(level.playerStart.x, level.playerStart.y);
    if (!support || !reachable.includes(support) || !canTraverseStageRoute(level, support, event.targets, x)) {
      failures.push(level.id);
    }
  }
  expect(failures).toEqual([]);
});
