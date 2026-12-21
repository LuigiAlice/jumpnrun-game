import { describe, expect, it } from 'vitest';
import { drawLateDiscovery, drawLateDiscoveryFind } from '../src/engine/LateDiscoveryIllustrations';
import { WORLD_SCENES_1115, worldSceneSteps } from '../src/engine/WorldScenes1115';

describe('LateDiscoveryIllustrations', () => {
  const cases = WORLD_SCENES_1115.filter(([id]) => id !== 61 && id !== 70 && id !== 82 && id !== 89);

  it('covers the 25 remaining side discoveries', () => {
    expect(cases).toHaveLength(25);
  });

  it.each(cases)('draws a finite, changing stage for discovery %i', (id, x, floor, action) => {
    const calls: unknown[][] = [];
    const graphic = new Proxy({}, {
      get: (_target, method) => (...args: unknown[]) => {
        calls.push([method, ...args]);
        return graphic;
      },
    });
    const draw = (step: number, age: number) => {
      calls.length = 0;
      expect(drawLateDiscovery(graphic as never, id, x, floor, step, worldSceneSteps(action),
        age, 200, 300, 0x9c6a9c, 0xf1c5df, 0x64517e)).toBe(true);
      expect(calls.length).toBeGreaterThan(0);
      expect(calls.flat().filter(value => typeof value === 'number' && !Number.isFinite(value))).toEqual([]);
      return JSON.stringify(calls);
    };
    expect(draw(worldSceneSteps(action), 500)).not.toBe(draw(0, 0));
  });

  it.each([1, 61, 70, 82, 89, 90])('leaves separately staged discovery %i alone', id => {
    expect(drawLateDiscovery({} as never, id, 0, 0, 0, 2, 0, 0, 0, 1, 2, 3)).toBe(false);
  });

  it.each(cases)('draws a finite themed find for discovery %i', id => {
    const calls: unknown[][] = [];
    const graphic = new Proxy({}, {
      get: (_target, method) => (...args: unknown[]) => {
        calls.push([method, ...args]);
        return graphic;
      },
    });
    expect(drawLateDiscoveryFind(graphic as never, id, 40, 50, 0xb78452, 0xffdc92, 0x765540)).toBe(true);
    expect(calls.length).toBeGreaterThan(0);
    expect(calls.flat().filter(value => typeof value === 'number' && !Number.isFinite(value))).toEqual([]);
  });
});
