import { expect, it } from 'vitest';
import { ALL_LEVELS, type Platform } from '../src/data/levels';
import { FOREST_LEVELS } from '../src/data/levels/forest';
import { VILLAGE_LEVELS } from '../src/data/levels/village';
import { BEACH_ISLAND_LEVELS } from '../src/data/levels/beach-island';
import { FACTORY_LEVELS } from '../src/data/levels/factory';
import { VOLCANO_LAVA_LEVELS } from '../src/data/levels/volcano-lava';
import { expandClassicLevel } from '../src/data/levels/classicExpansion';
import { applyLevelIdentity } from '../src/data/levels/variety';
import { directMiddleRoutes, MIDDLE_PROFILE_IDS } from '../src/data/levels/middleRoutes';
import { addPearlDiveRoute } from '../src/data/levels/pearlDiveRoute';
import { directParcelRoute } from '../src/data/levels/parcelRouteData';

const same = (a: Platform, b: Platform) =>
  a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h && a.type === b.type;
const left = (p: Platform) => p.x - p.w / 2;
const right = (p: Platform) => p.x + p.w / 2;
const top = (p: Platform) => p.y - p.h / 2;

it('reshapes each authored stretch into continuous, varied ground without mutating its source', () => {
  const sources = [...FOREST_LEVELS, ...VILLAGE_LEVELS, ...BEACH_ISLAND_LEVELS,
    ...FACTORY_LEVELS, ...VOLCANO_LAVA_LEVELS];
  for (const id of MIDDLE_PROFILE_IDS) {
    const source = applyLevelIdentity(expandClassicLevel(sources.find(l => l.id === id)!));
    const before = JSON.stringify(source);
    const routed = directMiddleRoutes(source);
    expect(JSON.stringify(source), `L${id} source`).toBe(before);
    expect(routed.cameraMode).toBe('bidirectional');
    expect(directParcelRoute(addPearlDiveRoute(routed)).platforms, `L${id} integration`)
      .toEqual(ALL_LEVELS[id - 1].platforms);
    const removed = source.platforms.filter(p => !routed.platforms.some(q => same(p, q)));
    const added = routed.platforms.filter(p => !source.platforms.some(q => same(p, q))).sort((a, b) => left(a) - left(b));
    expect(removed, `L${id} source ground`).toHaveLength(1);
    expect(added.length, `L${id} contour`).toBeGreaterThan(2);
    expect(left(added[0])).toBeCloseTo(left(removed[0]));
    expect(right(added[added.length - 1])).toBeCloseTo(right(removed[0]));
    expect(new Set(added.map(p => top(p))).size).toBeGreaterThan(1);
    for (let i = 1; i < added.length; i++) {
      expect(right(added[i - 1]), `L${id} seam`).toBeCloseTo(left(added[i]));
      expect(Math.abs(top(added[i - 1]) - top(added[i])), `L${id} step`).toBeLessThanOrEqual(135);
    }
    expect(added.every(p => p.type === removed[0].type)).toBe(true);
  }
});
