import { expect, it } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';

const NON_SUPPORTING = new Set(['lava', 'pipe', 'pipe_top', 'hidden']);
const PLAYER_HALF_WIDTH = 11;
const PLAYER_HALF_HEIGHT = 16;

it('places every level start immediately above a permanent, unobstructed landing surface', () => {
  for (const level of ALL_LEVELS) {
    const { x, y } = level.playerStart;
    const foot = y + PLAYER_HALF_HEIGHT;
    const support = level.platforms.filter(platform => {
      const top = platform.y - platform.h / 2;
      return !NON_SUPPORTING.has(platform.type) && !platform.crumble &&
        !platform.type.startsWith('platform_') &&
        top >= foot && top <= foot + 32;
    }).map(platform => [
      platform.x - platform.w / 2, platform.x + platform.w / 2,
    ]).sort((a, b) => a[0] - b[0]);
    // The footprint may straddle two adjacent pieces of the same floor.
    let supportedUntil = x - PLAYER_HALF_WIDTH;
    for (const [left, right] of support) {
      if (left > supportedUntil) break;
      supportedUntil = Math.max(supportedUntil, right);
    }
    expect(supportedUntil, `L${level.id} (${level.name}) needs permanent ground under the full spawn footprint`)
      .toBeGreaterThanOrEqual(x + PLAYER_HALF_WIDTH);

    const obstruction = level.platforms.find(platform =>
      !NON_SUPPORTING.has(platform.type) &&
      platform.x - platform.w / 2 < x + PLAYER_HALF_WIDTH &&
      platform.x + platform.w / 2 > x - PLAYER_HALF_WIDTH &&
      platform.y - platform.h / 2 < foot &&
      platform.y + platform.h / 2 > y - PLAYER_HALF_HEIGHT,
    );
    expect(obstruction, `L${level.id} (${level.name}) has terrain inside the spawn body`).toBeUndefined();
  }
});

it.each([
  [4, 'grass', 740, 100, 1850],
  [22, 'snow', 800, 0, 2650],
  [61, 'castle', 720, 0, 1760],
] as const)('level %i has continuous recovery ground below the first climb', (id, type, top, start, end) => {
  const level = ALL_LEVELS[id - 1];
  const intervals = level.platforms.filter(p => p.type === type && !p.crumble && p.y - p.h / 2 === top)
    .map(p => [p.x - p.w / 2, p.x + p.w / 2]).sort((a, b) => a[0] - b[0]);
  let coveredUntil = start;
  for (const [left, right] of intervals) {
    if (left > coveredUntil) break;
    coveredUntil = Math.max(coveredUntil, right);
  }
  expect(coveredUntil, `L${id} recovery floor`).toBeGreaterThanOrEqual(end);
});

it('keeps the first snow climb reachable in both directions', () => {
  const level = ALL_LEVELS[21];
  expect(level.cameraMode).toBe('bidirectional');
  const step = level.platforms.find(p => p.type === 'snow' && p.y - p.h / 2 === 720 &&
    p.x - p.w / 2 <= 2350 && p.x + p.w / 2 >= 2650);
  const valley = level.platforms.find(p => p.type === 'snow' && p.x - p.w / 2 === 2650);
  const firstTread = level.platforms.find(p => p.type === 'platform_medium' && p.y - p.h / 2 === 710);
  expect(step).toBeDefined();
  expect(valley).toBeDefined();
  expect(firstTread).toBeDefined();
  const top = (p: { y: number; h: number }) => p.y - p.h / 2;
  expect(top(step!) - top(valley!)).toBeLessThanOrEqual(110);
  expect(800 - top(firstTread!)).toBeLessThanOrEqual(90);
  expect(ALL_LEVELS[3].cameraMode).toBe('bidirectional');
});

it('keeps a return floor beneath the first solid mansion stairs', () => {
  const level = ALL_LEVELS[60];
  expect(level.platforms.some(p => p.type === 'castle' && p.y - p.h / 2 === 780 &&
    p.x - p.w / 2 <= 1760 && p.x + p.w / 2 >= 2300)).toBe(true);
  expect(level.platforms.some(p => p.type === 'castle' && p.y - p.h / 2 === 480 &&
    p.x - p.w / 2 === 2300 && p.y + p.h / 2 >= 920)).toBe(true);
});

it.each([
  [11, 700, 800, 740, 640],
  [75, 1200, 1500, 860, 740],
] as const)('level %i has a reachable landing below the first gap', (id, left, right, floorTop, exitTop) => {
  const level = ALL_LEVELS[id - 1];
  const landing = level.platforms.find(p => p.y - p.h / 2 === floorTop &&
    p.x - p.w / 2 <= left && p.x + p.w / 2 >= right);
  expect(landing).toBeDefined();
  expect(floorTop - exitTop).toBeLessThan(900 ** 2 / (2 * 2000));
  expect(level.platforms.some(p => p.x - p.w / 2 === right && p.y - p.h / 2 === exitTop &&
    p.y + p.h / 2 >= floorTop)).toBe(true);
});
