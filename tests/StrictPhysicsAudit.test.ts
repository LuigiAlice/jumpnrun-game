import { it, expect } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { Physics } from '../src/engine/Physics';
import { getBiomeGravity } from '../src/config';

it('reaches every authored goal and bonus platform with real biome ballistics', () => {
  const missingGoals: number[] = [];
  const missingPlatforms: {id:number; count:number; examples:string[]}[] = [];
  for (const level of ALL_LEVELS) {
    const solver = new Physics(level.platforms, level.width, level.height, level.movingPlatforms || [], getBiomeGravity(level.biome));
    if (!solver.isSolvable(level.playerStart.x, level.playerStart.y, level.goal.x, level.goal.y)) missingGoals.push(level.id);
    const result = solver.isFullyTraversableToGoal(level.playerStart.x, level.playerStart.y, level.goal.x);
    if (!result.traversable) missingPlatforms.push({id:level.id, count:result.unreachablePlatforms.length, examples:result.unreachablePlatforms.slice(0,3).map(p=>`${p.x},${p.y},${p.type}`)});
  }
  expect(missingGoals, 'Physically unreachable goals').toEqual([]);
  expect(missingPlatforms, JSON.stringify(missingPlatforms)).toEqual([]);
});

it('reaches bonus flags and can still finish from every checkpoint without using lava or hidden blocks', () => {
  for (const level of ALL_LEVELS) {
    const safePlatforms = level.platforms.filter(platform => platform.type !== 'lava' && platform.type !== 'hidden');
    const solver = new Physics(safePlatforms, level.width, level.height, level.movingPlatforms || [], getBiomeGravity(level.biome));
    const goalFloor = solver.findPlatformUnderPoint(level.goal.x, level.goal.y);
    const fromStart = solver.getReachablePlatforms(level.playerStart.x, level.playerStart.y);
    expect(goalFloor && fromStart.includes(goalFloor), `L${level.id} safe route to main flag`).toBe(true);
    for (const flag of level.goals ?? []) {
      expect(solver.isSolvable(level.playerStart.x, level.playerStart.y, flag.x, flag.y),
        `L${level.id} bonus flag at ${flag.x},${flag.y}`).toBe(true);
    }
    for (const checkpoint of level.checkpoints ?? []) {
      expect(solver.isSolvable(checkpoint.x, checkpoint.y - 40, level.goal.x, level.goal.y),
        `L${level.id} checkpoint at ${checkpoint.x},${checkpoint.y}`).toBe(true);
    }
  }
});

it('spawns big players clear of terrain at every checkpoint', () => {
  for (const level of ALL_LEVELS) {
    for (const { x, y } of level.checkpoints ?? []) {
      const respawnY = y - 40;
      const overlap = level.platforms.find(platform =>
        Math.abs(platform.x - x) < platform.w / 2 + 12 &&
        platform.y - platform.h / 2 < respawnY + 24 &&
        platform.y + platform.h / 2 > respawnY - 24,
      );
      expect(overlap, `L${level.id} checkpoint at ${x},${y}`).toBeUndefined();
    }
  }
});

it('connects every start to the main flag on permanent terrain', () => {
  const missing: string[] = [];
  for (const level of ALL_LEVELS) {
    const permanent = level.platforms.filter(p => p.type !== 'lava' && p.type !== 'hidden' && !p.crumble);
    const physics = new Physics(permanent, level.width, level.height, [], getBiomeGravity(level.biome));
    const goalFloor = physics.findPlatformUnderPoint(level.goal.x, level.goal.y);
    const reachable = physics.getReachablePlatforms(level.playerStart.x, level.playerStart.y);
    const world = Math.ceil(level.id / 6);
    const stage = ((level.id - 1) % 6) + 1;
    const name = `${world}-${stage} (${level.name})`;
    if (!goalFloor || !reachable.includes(goalFloor)) missing.push(`${name}: start`);
    for (const { x, y } of level.checkpoints ?? []) {
      if (!goalFloor || !physics.getReachablePlatforms(x, y - 40).includes(goalFloor)) {
        missing.push(`${name}: checkpoint at ${x},${y}`);
      }
    }
  }

  expect(missing, 'These main routes depend on a moving, crumbling or otherwise unsafe platform').toEqual([]);
});
