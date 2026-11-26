import { describe, expect, it } from 'vitest';
import type { LevelData, Platform } from '../src/data/levels';
import { rewriteTempleLevel } from '../src/data/levels/variety/temples';
import { Physics } from '../src/engine/Physics';

const source = (id: number): LevelData => ({
  id, name: 'Obsolete horizontal ruins', biome: 'ruins', width: 16000, height: 900,
  platforms: [], movingPlatforms: [], coins: [], questionBlocks: [], enemies: [], decorations: [],
  playerStart: { x: 150, y: 600 }, goal: { x: 15800, y: 600 }, timeBonus: 100,
  coinGoal: 30, keys: [{ x: 15000, y: 600 }], spikes: [{ x: 14500, y: 600 }],
});
const levels = [68, 70].map(id => rewriteTempleLevel(source(id)));
const top = (p: Platform) => p.y - p.h / 2;
const solver = (level: LevelData) => new Physics(level.platforms, level.width, level.height, [], 2000);

describe('Courtyards and sunken temple identities', () => {
  it('makes the temple courts a long arcade route over two broad independent courtyards', () => {
    const level = levels[0];
    const courts = level.platforms.filter(p => p.w >= 800 && top(p) === 1000);
    expect(courts).toHaveLength(2);
    const arcade = level.platforms.filter(p => top(p) <= 700 && p.w >= 300);
    expect(arcade.length).toBeGreaterThanOrEqual(6);
    expect(Math.max(...arcade.map(p => p.x + p.w / 2)) - Math.min(...arcade.map(p => p.x - p.w / 2))).toBeGreaterThan(3000);
    // Ordinary lower stairs connect both courts without relying on the roof crossings.
    const lower = level.platforms.slice(0, 11);
    expect(solver({ ...level, platforms: lower }).isSolvable(level.playerStart.x, level.playerStart.y, level.goal.x, level.goal.y)).toBe(true);
  });

  it('descends deeply into the excavation before a concentrated climb to the lookout', () => {
    const level = levels[1];
    const basin = level.platforms.find(p => p.w >= 800 && top(p) === 1260)!;
    expect(basin).toBeDefined();
    expect(top(basin) - top(level.platforms[0])).toBe(900);
    expect(level.goal.y).toBeGreaterThan(level.playerStart.y);
    const exitSteps = level.platforms.filter(p => p.x > 3000);
    expect(exitSteps).toHaveLength(5);
    expect(exitSteps.map(top)).toEqual([1130, 1000, 870, 740, 620]);
    expect(level.checkpoints?.some(cp => cp.x > basin.x - basin.w / 2 && cp.x < basin.x + basin.w / 2)).toBe(true);
  });

  it('keeps all goals and bonus platforms reachable with normal walk ballistics and safe object placement', () => {
    for (const level of levels) {
      expect(solver(level).isSolvable(level.playerStart.x, level.playerStart.y, level.goal.x, level.goal.y), `L${level.id} goal`).toBe(true);
      expect(solver(level).isFullyTraversableToGoal(level.playerStart.x, level.playerStart.y, level.goal.x).unreachablePlatforms, `L${level.id} platforms`).toEqual([]);
      expect(solver(level).isGoalOnPlatform(level.goal.x, level.goal.y)).toBe(true);
      expect(new Set(level.platforms.map(p => p.type)).size).toBeGreaterThanOrEqual(3);
      expect(new Set(level.platforms.map(top)).size).toBeGreaterThanOrEqual(4);
      for (const coin of level.coins) expect(level.platforms.some(p => Math.abs(p.x - coin.x) < p.w / 2 + 7
        && coin.y + 7 > top(p) && coin.y - 7 < p.y + p.h / 2), `L${level.id} buried coin`).toBe(false);
      for (const qb of level.questionBlocks) for (const p of level.platforms) {
        if (Math.abs(qb.x - p.x) >= p.w / 2 + 16) continue;
        const gap = qb.y - 16 - (p.y + p.h / 2);
        if (gap >= 0) expect(gap, `L${level.id} block headroom`).toBeGreaterThanOrEqual(56);
        expect(qb.y + 16 <= top(p) || qb.y - 16 >= p.y + p.h / 2, `L${level.id} block inside terrain`).toBe(true);
      }
    }
  });

  it('fully replaces stale object coordinates deterministically without changing source or other levels', () => {
    for (const id of [68, 70]) {
      const original = source(id), before = structuredClone(original);
      const rewritten = rewriteTempleLevel(original);
      expect(original).toEqual(before);
      expect(rewriteTempleLevel(rewritten)).toEqual(rewritten);
      expect(rewritten.coinGoal).toBeUndefined();
      expect(rewritten.keys).toBeUndefined();
      expect(rewritten.spikes).toBeUndefined();
      expect(rewritten.movingPlatforms).toEqual([]);
    }
    const other = source(67);
    expect(rewriteTempleLevel(other)).toBe(other);
  });
});
