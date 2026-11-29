import { expect, it } from 'vitest';
import { standsOnMovingPlatform } from '../src/engine/MoverSupport';

it('uses the actual feet and the platform footprint before it moves', () => {
  const player = { left: 100, right: 124, bottom: 300 };
  const oldPlatform = { left: 122, right: 240, top: 300 };
  expect(standsOnMovingPlatform(player, oldPlatform, true, 0)).toBe(true);
  expect(standsOnMovingPlatform(player, { ...oldPlatform, left: 124 }, true, 0)).toBe(false);
  expect(standsOnMovingPlatform(player, { ...oldPlatform, top: 311 }, true, 0)).toBe(false);
  expect(standsOnMovingPlatform(player, oldPlatform, false, 160)).toBe(false);
  expect(standsOnMovingPlatform(player, oldPlatform, true, -900)).toBe(false);
});
