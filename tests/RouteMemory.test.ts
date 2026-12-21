import { describe, expect, it } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { ROUTE_PROBES, RouteMemory } from '../src/engine/RouteMemory';

describe('RouteMemory', () => {
  it('only uses probes on the authored collision surfaces', () => {
    for (const [id, probes] of Object.entries(ROUTE_PROBES)) {
      const platforms = ALL_LEVELS[Number(id) - 1].platforms;
      for (const p of probes) {
        expect(platforms.some(platform =>
          platform.x - platform.w / 2 <= p.left &&
          platform.x + platform.w / 2 >= p.right &&
          Math.abs(platform.y - platform.h / 2 - p.top) < 1 &&
          Boolean(platform.crumble) === (p.surface === 'crumble'),
        ), `L${id}: ${p.left}–${p.right} at ${p.top}`).toBe(true);
      }
    }
  });

  it('requires a grounded landing and keeps the last confirmed branch', () => {
    const memory = new RouteMemory(30);
    memory.observe({ x: 1750, feet: 408, grounded: false });
    memory.observe({ x: 1750, feet: 450, grounded: true });
    expect(memory.variant).toBeUndefined();
    memory.observe({ x: 1750, feet: 408, grounded: true });
    expect(memory.variant).toBe('upper');
    memory.observe({ x: 1840, feet: 590, grounded: true });
    expect(memory.variant).toBe('lower');
    memory.observe({ x: 2700, feet: 260, grounded: true });
    expect(memory.variant).toBe('lower');
    memory.reset(32);
    expect(memory.variant).toBeUndefined();
    memory.observe({ x: 1900, feet: 850, grounded: true });
    expect(memory.variant).toBe('lower');
  });

  it('leaves unrecognised levels and skipped branches unknown', () => {
    const memory = new RouteMemory(1);
    memory.observe({ x: 1750, feet: 408, grounded: true });
    expect(memory.variant).toBeUndefined();
    memory.reset(86);
    memory.observe({ x: 400, feet: 500, grounded: true });
    expect(memory.variant).toBeUndefined();
    memory.observe({ x: 2300, feet: 1080, grounded: true });
    expect(memory.variant).toBe('lower');
    memory.observe({ x: 2300, feet: 400, grounded: true });
    expect(memory.variant).toBe('upper');
  });
});
