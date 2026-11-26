import { describe, expect, it } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { WONDER_STAGE_EVENT_LEVELS } from '../src/data/levels/wonderStageEvents';

describe('Wonder stage routes', () => {
  it('adds optional animated platforms to 87 levels and preserves the flower, wind and boss set pieces', () => {
    expect(WONDER_STAGE_EVENT_LEVELS).toHaveLength(87);
    expect(ALL_LEVELS[0].stageEvents).toBeUndefined();
    expect(ALL_LEVELS[5].stageEvents).toBeUndefined();
    expect(ALL_LEVELS[89].stageEvents).toBeUndefined();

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
      }
    }
  });
});
