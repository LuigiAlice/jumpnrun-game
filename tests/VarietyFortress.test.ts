import { describe, expect, it } from 'vitest';
import type { LevelData } from '../src/data/levels';
import { FORTRESS_VARIETY_IDS, rewriteFortressLevel } from '../src/data/levels/variety/fortress';
import { Physics } from '../src/engine/Physics';

const source = (id: number): LevelData => ({
  id, name: 'old', biome: 'castle-final', width: 15000, height: 1000,
  platforms: [], coins: [], questionBlocks: [], enemies: [], decorations: [],
  playerStart: { x: 150, y: 600 }, goal: { x: 14500, y: 600 }, timeBonus: 100,
  keys: [{ x: 12000, y: 500 }], doors: [{ x: 12500, y: 500, w: 32, h: 64 }],
  springs: [{ x: 13500, y: 500 }], coinGoal: 30,
});
const levels = FORTRESS_VARIETY_IDS.map(id => rewriteFortressLevel(source(id)));
const top = (p: { y: number; h: number }) => p.y - p.h / 2;
const solver = (level: LevelData) => new Physics(level.platforms, level.width, level.height, [], 2000);

describe('Fortress main-route identities', () => {
  it('makes the moat a genuine high bridge and long lower maintenance route with a safe exit', () => {
    const level = levels[0];
    const upper = level.platforms.filter(p => top(p) <= 500);
    const lower = level.platforms.filter(p => top(p) > 500);
    expect(upper.length).toBeGreaterThanOrEqual(9);
    expect(lower.some(p => p.w > 1000 && top(p) === 1080)).toBe(true);
    expect(new Set(lower.map(top)).size).toBeGreaterThanOrEqual(6);
    // The bridge and the deep path can each carry the player without using the other.
    for (const platforms of [upper, level.platforms.filter(p => !upper.includes(p) || p === level.platforms[0] || p === level.platforms[9])]) {
      const route = { ...level, platforms };
      expect(solver(route).isSolvable(level.playerStart.x, level.playerStart.y, level.goal.x, level.goal.y)).toBe(true);
    }
  });

  it('leads the dungeon through distinct low rooms and a return gallery rather than one long floor', () => {
    const level = levels[1];
    const returnSteps = level.platforms.slice(9, 13);
    expect(returnSteps[1].x).toBeLessThan(returnSteps[0].x);
    expect(returnSteps[2].x).toBeLessThan(returnSteps[1].x);
    expect(returnSteps[3].x).toBeGreaterThan(returnSteps[2].x);
    expect(level.playerStart.y - level.goal.y).toBeGreaterThan(650);
    expect(level.platforms.some(p => p.x === 545 && top(p) === 970)).toBe(true);
    const withoutReturnGallery = { ...level, platforms: level.platforms.filter(p => p !== level.platforms[10] && p !== level.platforms[11]) };
    expect(solver(withoutReturnGallery).isSolvable(level.playerStart.x, level.playerStart.y, level.goal.x, level.goal.y)).toBe(false);
  });

  it('keeps both goals and every bonus platform reachable without moving or special elements', () => {
    for (const level of levels) {
      expect(solver(level).isSolvable(level.playerStart.x, level.playerStart.y, level.goal.x, level.goal.y), `L${level.id} goal`).toBe(true);
      expect(solver(level).isFullyTraversableToGoal(level.playerStart.x, level.playerStart.y, level.goal.x).unreachablePlatforms, `L${level.id} platforms`).toEqual([]);
      expect(solver(level).isGoalOnPlatform(level.goal.x, level.goal.y)).toBe(true);
      for (const coin of level.coins) {
        expect(level.platforms.some(p => Math.abs(p.x - coin.x) < p.w / 2 + 7 && coin.y + 7 > top(p) && coin.y - 7 < p.y + p.h / 2), `L${level.id} buried coin ${coin.x},${coin.y}`).toBe(false);
      }
      for (const block of level.questionBlocks) for (const p of level.platforms) {
        if (Math.abs(p.x - block.x) >= p.w / 2 + 16) continue;
        const gap = block.y - 16 - (p.y + p.h / 2);
        if (gap >= 0) expect(gap, `L${level.id} QB ${block.x} headroom`).toBeGreaterThanOrEqual(56);
        expect(block.y + 16 > top(p) && block.y - 16 < p.y + p.h / 2, `L${level.id} QB buried`).toBe(false);
      }
    }
  });

  it('replaces obsolete coordinates deterministically and leaves all other level objects untouched', () => {
    for (const id of FORTRESS_VARIETY_IDS) {
      const original = source(id), before = structuredClone(original);
      const result = rewriteFortressLevel(original);
      expect(original).toEqual(before);
      expect(rewriteFortressLevel(result)).toEqual(result);
      expect(result.keys).toBeUndefined(); expect(result.doors).toBeUndefined();
      expect(result.springs).toBeUndefined(); expect(result.coinGoal).toBeUndefined();
      expect(result.movingPlatforms).toEqual([]);
    }
    const final = source(90);
    expect(rewriteFortressLevel(final)).toBe(final);
  });
});
