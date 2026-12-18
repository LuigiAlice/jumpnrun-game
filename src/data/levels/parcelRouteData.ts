import type { LevelData } from './index';

/** Both directions remain readable from the belt arrows. */
export const PARCEL_BELT_SPEEDS = { outgoing: 140, returning: -110 } as const;

/** Apply after the route contours so every piece of the first belt has one speed. */
export function directParcelRoute(level: LevelData): LevelData {
  if (level.id !== 49) return level;
  return {
    ...level,
    cameraMode: 'bidirectional',
    platforms: level.platforms.map(p => p.conveyor === undefined ? p : {
      ...p, conveyor: p.conveyor > 0 ? PARCEL_BELT_SPEEDS.outgoing : PARCEL_BELT_SPEEDS.returning,
    }),
  };
}
