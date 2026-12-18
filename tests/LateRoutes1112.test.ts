import { expect, it } from 'vitest';
import { HAUNTED_MANSION_LEVELS } from '../src/data/levels/haunted-mansion';
import { RUINS_LEVELS } from '../src/data/levels/ruins';
import { applyLevelIdentity } from '../src/data/levels/variety';
import { expandClassicLevel } from '../src/data/levels/classicExpansion';
import { directLateRoutes1112, LATE_PROFILE_IDS } from '../src/data/levels/lateRoutes1112';
import { ALL_LEVELS } from '../src/data/levels';
import { Physics } from '../src/engine/Physics';
import { getBiomeGravity } from '../src/config';

const top = (p: { y: number; h: number }) => p.y - p.h / 2;
const left = (p: { x: number; w: number }) => p.x - p.w / 2;
const right = (p: { x: number; w: number }) => p.x + p.w / 2;

it('shapes nine distinct stretches while preserving fixed routes and source data', () => {
  expect(LATE_PROFILE_IDS).toHaveLength(9);
  const sources = [...HAUNTED_MANSION_LEVELS, ...RUINS_LEVELS];
  for (const id of LATE_PROFILE_IDS) {
    const source = applyLevelIdentity(expandClassicLevel(sources.find(l => l.id === id)!));
    const saved = JSON.stringify(source);
    const routed = directLateRoutes1112(source);
    expect(JSON.stringify(source)).toBe(saved);
    expect(routed.cameraMode).toBe('bidirectional');
    const changed = routed.platforms.filter(p => !source.platforms.some(q =>
      p.x === q.x && p.y === q.y && p.w === q.w && p.h === q.h && p.type === q.type
    )).sort((a, b) => left(a) - left(b));
    expect(changed.length, `L${id}`).toBeGreaterThan(2);
    expect(new Set(changed.map(top)).size).toBeGreaterThan(1);
    for (let i = 1; i < changed.length; i++) {
      expect(left(changed[i])).toBeCloseTo(right(changed[i - 1]));
      expect(Math.abs(top(changed[i]) - top(changed[i - 1]))).toBeLessThanOrEqual(80);
    }
    const permanent = routed.platforms.filter(p => p.type !== 'lava' && p.type !== 'hidden' && !p.crumble);
    const physics = new Physics(permanent, routed.width, routed.height, [], getBiomeGravity(routed.biome));
    const goal = physics.findPlatformUnderPoint(routed.goal.x, routed.goal.y);
    expect(goal && physics.getReachablePlatforms(routed.playerStart.x, routed.playerStart.y).includes(goal), `L${id} start`).toBe(true);
    for (const cp of routed.checkpoints ?? []) {
      expect(goal && physics.getReachablePlatforms(cp.x, cp.y - 40).includes(goal), `L${id} checkpoint`).toBe(true);
    }
    expect(ALL_LEVELS[id - 1].platforms).toEqual(routed.platforms);
  }
  for (const id of [62, 68, 70]) {
    const level = ALL_LEVELS[id - 1];
    expect(directLateRoutes1112(level)).toBe(level);
  }
});
