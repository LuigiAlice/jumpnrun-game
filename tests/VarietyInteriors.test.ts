import { describe, expect, it } from 'vitest';
import type { LevelData, Platform } from '../src/data/levels';
import { rewriteInteriorLevel } from '../src/data/levels/variety/interiors';
import { Physics } from '../src/engine/Physics';

const source = (id: number): LevelData => ({
  id, name: 'Obsolete long route', biome: id === 9 ? 'desert' : 'forest', width: 15000, height: 1000,
  platforms: [], coins: [], questionBlocks: [], enemies: [], decorations: [],
  playerStart: { x: 100, y: 700 }, goal: { x: 14500, y: 700 }, timeBonus: 90,
  cannons: [{ x: 14000, y: 800, dir: 1 }], coinGoal: 25, keys: [{ x: 13000, y: 500 }],
});
const levels = [9, 33].map(id => rewriteInteriorLevel(source(id)));
const top = (p: Platform) => p.y - p.h / 2;

function solver(level: LevelData, platforms = level.platforms) {
  return new Physics(platforms, level.width, level.height, [], 2000);
}

describe('Pyramid and root chamber identities', () => {
  it('makes the pyramid return through an inner gallery before emerging on the upper terrace', () => {
    const level = levels[0];
    expect(level.width).toBeLessThan(4000);
    expect(level.playerStart.y - level.goal.y).toBeGreaterThan(600);
    const gallery = level.platforms.find(p => top(p) === 920)!;
    expect(gallery.w).toBeGreaterThan(1400);
    // Without the west stair the inner return cannot be replaced by walking east.
    const blockedExit = level.platforms.filter(p => !(p.x < 750 && top(p) >= 560 && top(p) <= 800));
    expect(solver(level, blockedExit).isSolvable(level.playerStart.x, level.playerStart.y, level.goal.x, level.goal.y)).toBe(false);
    expect(level.springs).toHaveLength(1);
    const beetle = level.enemies.find(e => e.type === 'crystal_beetle')!;
    expect(level.platforms.some(p => Math.abs(p.x - beetle.x) < p.w / 2 && top(p) === beetle.y + 18)).toBe(true);
  });

  it('alternates low root ceilings and open glades while keeping upper ridges optional', () => {
    const level = levels[1];
    const roofs = level.platforms.filter(p => p.type === 'wood' && p.h <= 40);
    expect(roofs).toHaveLength(6);
    for (const [x, floorTop, roofTop] of [[540, 760, 610], [1920, 650, 500], [2830, 870, 710]]) {
      const roof = roofs.find(p => Math.abs(p.x - x) < p.w / 2 && top(p) === roofTop)!;
      expect(roof).toBeDefined();
      expect(floorTop - (roof.y + roof.h / 2)).toBeGreaterThanOrEqual(100);
    }
    const withoutRoofs = level.platforms.filter(p => !roofs.includes(p));
    expect(solver(level, withoutRoofs).isSolvable(level.playerStart.x, level.playerStart.y, level.goal.x, level.goal.y)).toBe(true);
    expect(level.checkpoints).toHaveLength(2);
  });

  it('keeps every goal and reward reachable without movers, gates or special launches', () => {
    for (const level of levels) {
      const physics = solver(level);
      expect(physics.isSolvable(level.playerStart.x, level.playerStart.y, level.goal.x, level.goal.y), `L${level.id} goal`).toBe(true);
      expect(physics.isFullyTraversableToGoal(level.playerStart.x, level.playerStart.y, level.goal.x).unreachablePlatforms, `L${level.id} bonus ledges`).toEqual([]);
      expect(physics.isGoalOnPlatform(level.goal.x, level.goal.y)).toBe(true);
      expect(new Set(level.platforms.map(p => p.type)).size).toBeGreaterThanOrEqual(3);
      expect(new Set(level.platforms.map(top)).size).toBeGreaterThanOrEqual(4);
      for (const spring of level.springs ?? []) expect(level.platforms.some(p => Math.abs(p.x - spring.x) < p.w / 2 && top(p) === spring.y)).toBe(true);
    }
  });

  it('leaves coins and question blocks clear of solid terrain with big-player headroom', () => {
    for (const level of levels) {
      for (const coin of level.coins) expect(level.platforms.some(p => Math.abs(p.x - coin.x) < p.w / 2 + 7
        && coin.y + 7 > top(p) && coin.y - 7 < p.y + p.h / 2), `L${level.id} buried coin ${coin.x},${coin.y}`).toBe(false);
      for (const qb of level.questionBlocks) for (const p of level.platforms) {
        if (Math.abs(qb.x - p.x) >= p.w / 2 + 16) continue;
        expect(qb.y + 16 > top(p) && qb.y - 16 < p.y + p.h / 2, `L${level.id} buried QB`).toBe(false);
        const clearance = qb.y - 16 - (p.y + p.h / 2);
        if (clearance >= 0) expect(clearance).toBeGreaterThanOrEqual(56);
      }
    }
  });

  it('replaces stale optional fields deterministically without changing source or unrelated levels', () => {
    for (const id of [9, 33]) {
      const original = source(id), before = JSON.stringify(original);
      const result = rewriteInteriorLevel(original);
      expect(JSON.stringify(original)).toBe(before);
      expect(rewriteInteriorLevel(result)).toEqual(result);
      for (const key of ['cannons', 'coinGoal', 'keys'] as const) expect(result[key]).toBeUndefined();
    }
    const original = source(10);
    expect(rewriteInteriorLevel(original)).toBe(original);
  });
});
