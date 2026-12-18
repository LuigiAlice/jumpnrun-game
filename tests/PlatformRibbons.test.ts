import { describe, expect, it, vi } from 'vitest';
import { paintPlatformRibbon } from '../src/art/platformRibbons';
import { isRoundedTerrain } from '../src/rendering/terrainCorners';

describe('Soft platform artwork', () => {
  it('paints a continuous highlight and outline without seams between tiles', () => {
    const gradient = { addColorStop: vi.fn() };
    const ctx = { createLinearGradient: vi.fn(() => gradient), fillRect: vi.fn(), stroke: vi.fn(),
      beginPath: vi.fn(), arc: vi.fn(), fill: vi.fn(), globalAlpha: 1 };
    expect(paintPlatformRibbon(ctx as unknown as CanvasRenderingContext2D, 'platform_easy', 200, 24)).toBe(true);
    expect(ctx.createLinearGradient).toHaveBeenCalledWith(0, 0, 0, 24);
    expect(ctx.stroke).toHaveBeenCalledOnce();
    expect(ctx.arc.mock.calls.length).toBeGreaterThan(5);
    expect(ctx.globalAlpha).toBe(1);
  });

  it('leaves other material drawings and special objects unchanged', () => {
    expect(paintPlatformRibbon({} as CanvasRenderingContext2D, 'ground_grass', 200, 24)).toBe(false);
    for (const type of ['grass', 'ice', 'castle', 'platform_medium']) expect(isRoundedTerrain(type)).toBe(true);
    for (const type of ['hidden', 'brick', 'pipe', 'lava', 'water']) expect(isRoundedTerrain(type)).toBe(false);
  });
});
