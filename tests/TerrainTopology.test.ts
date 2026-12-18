import { describe, expect, it } from 'vitest';
import { terrainCorners } from '../src/rendering/terrainCorners';

/** Define bounds directly in the tests while the renderer uses centered rectangles. */
const rectangle = (left: number, top: number, right: number, bottom: number) => ({
  x: (left + right) / 2,
  y: (top + bottom) / 2,
  w: right - left,
  h: bottom - top,
});

const all = { topLeft: true, topRight: true, bottomLeft: true, bottomRight: true };

describe('Exposed terrain corners', () => {
  it('rounds an isolated rectangle and ignores the same object in the neighbours', () => {
    const slab = rectangle(0, 0, 100, 40);
    expect(terrainCorners(slab, [slab])).toEqual(all);
  });

  it('keeps continuous floor seams square', () => {
    const left = rectangle(-100, 0, 0, 40);
    const slab = rectangle(0, 0, 100, 40);
    const right = rectangle(100, 0, 200, 40);
    expect(terrainCorners(slab, [left, slab, right])).toEqual({
      topLeft: false, topRight: false, bottomLeft: false, bottomRight: false,
    });
  });

  it('rounds the exposed upper step while keeping the joined lower corner square', () => {
    const slab = rectangle(0, 0, 100, 40);
    const lower = rectangle(100, 20, 200, 60);
    expect(terrainCorners(slab, [slab, lower])).toEqual({
      topLeft: true, topRight: true, bottomLeft: true, bottomRight: false,
    });
    expect(terrainCorners(lower, [slab, lower])).toEqual({
      topLeft: false, topRight: true, bottomLeft: true, bottomRight: true,
    });
  });

  it('suppresses a corner when an overlapping surface enters its rounding radius', () => {
    const slab = rectangle(0, 0, 100, 40);
    const neighbour = rectangle(95, 5, 125, 25);
    expect(terrainCorners(slab, [slab, neighbour], 12)).toEqual({
      topLeft: true, topRight: false, bottomLeft: true, bottomRight: true,
    });
    expect(terrainCorners(slab, [slab, neighbour], 4).topRight).toBe(true);
  });

  it('keeps vertically stacked surfaces joined', () => {
    const top = rectangle(0, -40, 100, 0);
    const slab = rectangle(0, 0, 100, 40);
    expect(terrainCorners(slab, [top, slab])).toEqual({
      topLeft: false, topRight: false, bottomLeft: true, bottomRight: true,
    });
    expect(terrainCorners(top, [top, slab])).toEqual({
      topLeft: true, topRight: true, bottomLeft: false, bottomRight: false,
    });
  });

  it('leaves diagonally touching rectangles independently rounded', () => {
    const slab = rectangle(0, 0, 100, 40);
    const diagonal = rectangle(-100, -40, 0, 0);
    expect(terrainCorners(slab, [slab, diagonal])).toEqual(all);
    expect(terrainCorners(diagonal, [slab, diagonal])).toEqual(all);
  });
});
