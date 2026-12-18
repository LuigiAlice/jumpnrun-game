import type { LevelData, Platform } from './index';

// Individual courtyard, tower terrace and arena-approach contours.
// Existing split routes in 86/87 and the open boss floor in 90 stay intact.
type Contour = { center: number; top: number; offsets: readonly number[] };
export const CASTLE_CONTOURS: Readonly<Record<number, Contour>> = {
  85: { center: 5200, top: 652, offsets: [0, -35, -70, -105, -70, -35, 0] },
  88: { center: 9800, top: 680, offsets: [0, -40, -85, -115, -75, -35, 0] },
  89: { center: 7500, top: 660, offsets: [0, 45, 90, 90, 45, 0] },
};

const topOf = (p: Platform) => p.y - p.h / 2;

/** Reshape one uninterrupted stretch and keep its surface objects on the new contour. */
export function directLateRoute15(level: LevelData): LevelData {
  const contour = CASTLE_CONTOURS[level.id];
  if (!contour) return level;
  const index = level.platforms.findIndex(p => p.type === 'castle' && p.x === contour.center &&
    topOf(p) === contour.top && p.w >= 600 && !p.crumble);
  // A second pass over an already reshaped level is harmless.
  if (index < 0) return level;
  const ground = level.platforms[index];
  const left = ground.x - ground.w / 2;
  const width = ground.w / contour.offsets.length;
  const bottom = ground.y + ground.h / 2;
  const pieces = contour.offsets.map((offset, i): Platform => {
    const top = contour.top + offset;
    const h = Math.max(40, bottom - top);
    return { ...ground, x: left + (i + 0.5) * width, y: top + h / 2, w: width, h };
  });
  const shift = <T extends { x: number; y: number }>(p: T): T => {
    if (p.x < left || p.x >= left + ground.w || p.y > contour.top || p.y < contour.top - 85) return p;
    const i = Math.min(contour.offsets.length - 1, Math.floor((p.x - left) / width));
    return { ...p, y: p.y + contour.offsets[i] };
  };
  const shiftSurface = <T extends { x: number; y: number }>(p: T): T => {
    if (p.x < left || p.x >= left + ground.w || p.y !== contour.top) return p;
    const i = Math.min(contour.offsets.length - 1, Math.floor((p.x - left) / width));
    return { ...p, y: p.y + contour.offsets[i] };
  };
  return {
    ...level, cameraMode: 'bidirectional',
    platforms: [...level.platforms.slice(0, index), ...pieces, ...level.platforms.slice(index + 1)],
    coins: level.coins.map(shift),
    questionBlocks: level.questionBlocks.map(shift),
    enemies: level.enemies.map(shift).map(e =>
      level.id === 89 && e.type === 'robot' && e.x === 7100 ? { ...e, x: 7120 } : e),
    decorations: level.decorations.map(shift),
    springs: level.springs?.map(shiftSurface),
    spikes: level.spikes?.map(p => {
      if (p.x < left || p.x >= left + ground.w || p.y !== contour.top - 8) return p;
      const i = Math.min(contour.offsets.length - 1, Math.floor((p.x - left) / width));
      return { ...p, y: p.y + contour.offsets[i] };
    }),
  };
}
