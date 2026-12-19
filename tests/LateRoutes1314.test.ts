import { describe, expect, it } from 'vitest';
import type { LevelData, Platform } from '../src/data/levels';
import { CANYON_BASE_LEVELS } from '../src/data/levels/canyon-base';
import { SPACE_STAR_LEVELS } from '../src/data/levels/space-star';
import { expandClassicLevel } from '../src/data/levels/classicExpansion';
import { applyLevelIdentity } from '../src/data/levels/variety';
import { CANYON_SPACE_ROUTE_IDS, directCanyonSpaceRoutes } from '../src/data/levels/lateRoutes1314';
import { Physics } from '../src/engine/Physics';
import { getBiomeGravity } from '../src/config';

const top = (p: Platform) => p.y - p.h / 2;
const left = (p: Platform) => p.x - p.w / 2;
const right = (p: Platform) => p.x + p.w / 2;
const sources = [...CANYON_BASE_LEVELS, ...SPACE_STAR_LEVELS]
  .map(level => applyLevelIdentity(expandClassicLevel(level)));
const levels = sources.filter(level => CANYON_SPACE_ROUTE_IDS.includes(level.id)).map(directCanyonSpaceRoutes);

describe('Canyon and space route contours', () => {
  it('sculpts two distinct continuous stretches per level and leaves the source intact', () => {
    expect(CANYON_SPACE_ROUTE_IDS).toEqual([73,75,76,77,78,79,81,82,83,84]);
    for (const level of levels) {
      const source = sources.find(l => l.id === level.id)!;
      const snapshot = JSON.stringify(source);
      const result = directCanyonSpaceRoutes(source);
      expect(JSON.stringify(source)).toBe(snapshot);
      expect(result.cameraMode).toBe('bidirectional');
      const equal = (p: Platform, q: Platform) =>
        p.x === q.x && p.y === q.y && p.w === q.w && p.h === q.h && p.type === q.type;
      const removed = source.platforms.filter(p => !result.platforms.some(q => equal(p, q)));
      const added = result.platforms.filter(p => !source.platforms.some(q => equal(p, q)));
      expect(removed, `L${level.id} source stretches`).toHaveLength(2);
      for (const original of removed) {
        const parts = added.filter(p => left(p) >= left(original) - 0.01 && right(p) <= right(original) + 0.01 &&
          p.type === original.type && Math.abs(top(p) - top(original)) <= 110).sort((a,b) => left(a) - left(b));
        expect(parts.length, `L${level.id}`).toBeGreaterThan(2);
        expect(left(parts[0])).toBeCloseTo(left(original));
        expect(right(parts[parts.length - 1])).toBeCloseTo(right(original));
        expect(new Set(parts.map(top)).size).toBeGreaterThan(1);
        for (let i = 1; i < parts.length; i++) expect(right(parts[i-1])).toBeCloseTo(left(parts[i]));
      }
    }
    const identity = sources.find(l => l.id === 80)!;
    expect(directCanyonSpaceRoutes(identity)).toBe(identity);
  });

  it('keeps the fixed route to the goal reachable in each biome', () => {
    for (const level of levels) {
      const permanent: LevelData = { ...level, platforms: level.platforms.filter(p =>
        !p.crumble && p.type !== 'lava' && p.type !== 'hidden'), movingPlatforms: [] };
      const physics = new Physics(permanent.platforms, level.width, level.height, [], getBiomeGravity(level.biome));
      expect(physics.isSolvable(level.playerStart.x, level.playerStart.y, level.goal.x, level.goal.y),
        `L${level.id}`).toBe(true);
    }
  });

  it('keeps the whole body of ground enemies clear of neighbouring steps', () => {
    const walkers = new Set(['forest_imp', 'snail', 'hedgehog', 'robot', 'crab', 'crystal_beetle', 'pinecone']);
    const solid = new Set(['grass', 'stone', 'brick', 'brick_secret', 'brick_multi', 'cave', 'castle',
      'metal', 'wood', 'sand', 'snow', 'sandstone', 'ground', 'cloud', 'water', 'hidden', 'ruins', 'space']);
    const overlaps = (e: { x: number; y: number }, platforms: readonly Platform[]) => platforms.some(p =>
      solid.has(p.type) && e.x + 16 > left(p) + 2 && e.x - 16 < right(p) - 2 &&
      e.y + 21 > top(p) + 2 && e.y - 21 < p.y + p.h / 2 - 2);
    for (const level of levels) {
      const source = sources.find(l => l.id === level.id)!;
      level.enemies.forEach((enemy, i) => {
        const before = source.enemies[i];
        if (!walkers.has(enemy.type) || !before || overlaps(before, source.platforms)) return;
        expect(overlaps(enemy, level.platforms), `L${level.id}, enemy ${i} (${enemy.type})`).toBe(false);
      });
    }
    const snail = levels.find(l => l.id === 76)!.enemies[5];
    expect(snail).toMatchObject({ type: 'snail', y: 715 });
    expect(snail.x).toBeGreaterThanOrEqual(6116);
    expect(snail.x).toBeLessThanOrEqual(6132);
  });
});
