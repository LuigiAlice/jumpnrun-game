import { expect, it } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { Physics } from '../src/engine/Physics';
import { getBiomeGravity } from '../src/config';

it('keeps new early-world routes reachable without temporary surfaces', () => {
  for (const id of [3, 5, 6, 25, 26, 27, 29, 30]) {
    const level = ALL_LEVELS[id - 1];
    const permanent = level.platforms.filter(p => p.type !== 'lava' && p.type !== 'hidden' && !p.crumble);
    const solver = new Physics(permanent, level.width, level.height, [], getBiomeGravity(level.biome));
    expect(solver.isSolvable(level.playerStart.x, level.playerStart.y, level.goal.x, level.goal.y), `L${id}`).toBe(true);
  }
});

it('places a recoverable cloud below the second jump and a landing below the first crumble', () => {
  const cloudHop = ALL_LEVELS[24];
  expect(cloudHop.platforms.some(p => p.x === 1665 && p.y - p.h / 2 === 594)).toBe(true);
  const finale = ALL_LEVELS[29];
  const crumble = finale.platforms.find(p => p.crumble && p.x === 1450)!;
  expect(finale.platforms.some(p => !p.crumble && Math.abs(p.x - crumble.x) < p.w / 2 && p.y - p.h / 2 > crumble.y)).toBe(true);
});

it('keeps the first meadow finale short and puts the first gust over a gap', () => {
  const level = ALL_LEVELS[5];
  expect(level.width).toBeLessThan(9000);
  const wind = level.windZones![0];
  expect(wind.x).toBeLessThan(1200);
  expect(wind.x + wind.w).toBeGreaterThan(1350);
});
