import { expect, it } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { getBiomeGravity } from '../src/config';
import { Physics } from '../src/engine/Physics';
import { canTraverseStageRoute } from './stageRouteJump';

const level = ALL_LEVELS[50];
const platformAt = (x: number, y: number) => {
  const platform = level.platforms.find(p => p.x === x && p.y === y);
  if (!platform) throw new Error(`L51 platform missing at ${x}, ${y}`);
  return platform;
};

it('crosses the Pipeworks without timing the lifts', () => {
  const solver = new Physics(level.platforms, level.width, level.height, [], getBiomeGravity(level.biome));
  expect(solver.isSolvable(level.playerStart.x, level.playerStart.y, level.goal.x, level.goal.y)).toBe(true);

  const entry = platformAt(4800, 560);
  const firstTread = platformAt(5255, 512);
  const secondTread = platformAt(5410, 467);
  const upperDeck = platformAt(5850, 420);
  expect(canTraverseStageRoute(level, entry, [firstTread, secondTread, upperDeck], 5110)).toBe(true);
});

it('recovers a missed Pipeworks ascent from the lower maintenance walkway', () => {
  const catchFloor = platformAt(5350, 650);
  const lowerTread = platformAt(5255, 512);
  expect(canTraverseStageRoute(level, catchFloor, [lowerTread], 5255)).toBe(true);
});

it.each([52, 54])('reaches the main flag in factory level %i with the lifts and crumble blocks removed', id => {
  const factoryLevel = ALL_LEVELS[id - 1];
  const floors = factoryLevel.platforms.filter(p => !p.crumble && p.type !== 'hidden' && p.type !== 'lava');
  const solver = new Physics(floors, factoryLevel.width, factoryLevel.height, [], getBiomeGravity(factoryLevel.biome));
  const goalFloor = solver.findPlatformUnderPoint(factoryLevel.goal.x, factoryLevel.goal.y);
  expect(goalFloor).toBeTruthy();
  expect(solver.getReachablePlatforms(factoryLevel.playerStart.x, factoryLevel.playerStart.y)).toContain(goalFloor);
});
