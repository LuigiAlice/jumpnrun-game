import type { LevelData, Platform } from './index';

/** The pearl passes above the first stone and below the second one. */
export const PEARL_DIVE_PATH = [
  { x: 1545, y: 588 }, { x: 1600, y: 570 }, { x: 1788, y: 570 },
  { x: 1840, y: 612 }, { x: 2072, y: 612 }, { x: 2130, y: 552 },
] as const;

export const PEARL_RING = { x: 2130, y: 552, radiusX: 42, radiusY: 28 } as const;
export const PEARL_RED_COINS = [
  { x: 2172, y: 552 }, { x: 2151, y: 577 }, { x: 2109, y: 577 },
  { x: 2088, y: 552 }, { x: 2109, y: 527 }, { x: 2151, y: 527 },
] as const;

/** A wide, one-way step lets swimmers jump back onto the shore outside the water zone. */
export const PEARL_RETURN_STEP: Platform = { x: 2200, y: 602, w: 80, h: 24, type: 'platform_easy' };

/** Apply after the ordinary level transformations. The main pier stays untouched. */
export function addPearlDiveRoute(level: LevelData): LevelData {
  if (level.id !== 43 || level.platforms.some(p => p.x === PEARL_RETURN_STEP.x &&
      p.y === PEARL_RETURN_STEP.y && p.w === PEARL_RETURN_STEP.w && p.type === PEARL_RETURN_STEP.type)) return level;
  return { ...level, platforms: [...level.platforms, { ...PEARL_RETURN_STEP }] };
}
