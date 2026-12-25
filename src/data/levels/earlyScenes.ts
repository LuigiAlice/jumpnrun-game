import type { LevelData, Platform } from './index';

export const EARLY_SCENE_IDS: ReadonlySet<number> = new Set([3, 4, 5, 6, 8, 9, 12, 14, 19, 24, 25, 26, 28, 30, 36, 54, 66]);
export const CLOUD_HOP = { launchX: 310, launchTop: 580, landingTop: 545 };
/** Falling acorn at the start of the forest chapter; the roll stops at the first hollow-trunk scene. */
export const FOREST_ACORN = {
  x: 360,
  startY: 500,
  landingY: 622,
  fallMs: 620,
  rollSpeed: 300,
  stopX: 1485,
} as const;

export interface CloudRecoveryGuide {
  sourceX: number;
  sourceTop: number;
  landingX: number;
  landingTop: number;
  landingWidth: number;
}

/** Find visible permanent surfaces directly below the authored crumble clouds. */
export function cloudRecoveryGuides(level: Pick<LevelData, 'id' | 'platforms'>): CloudRecoveryGuide[] {
  if (level.id !== 30) return [];
  const surfaces = level.platforms.filter(platform => isVisibleLanding(platform));
  return level.platforms.filter(platform => platform.crumble).flatMap(source => {
    const sourceTop = source.y - source.h / 2;
    const candidates = surfaces.map(landing => {
      const landingTop = landing.y - landing.h / 2;
      const left = Math.max(source.x - source.w / 2, landing.x - landing.w / 2);
      const right = Math.min(source.x + source.w / 2, landing.x + landing.w / 2);
      return { landing, landingTop, left, right, drop: landingTop - sourceTop };
    }).filter(candidate => candidate.right - candidate.left >= 44 &&
      candidate.drop >= 42 && candidate.drop <= 380)
      .sort((a, b) => a.drop - b.drop || (b.right - b.left) - (a.right - a.left));
    const best = candidates[0];
    if (!best) return [];
    const x = Math.max(best.left + 22, Math.min(best.right - 22, source.x));
    return [{ sourceX: x, sourceTop, landingX: x, landingTop: best.landingTop, landingWidth: best.right - best.left }];
  });
}

function isVisibleLanding(platform: Platform): boolean {
  return !platform.crumble && platform.w >= 70 &&
    !['lava', 'water', 'pipe', 'pipe_top', 'hidden', 'brick', 'brick_multi', 'brick_secret'].includes(platform.type);
}

export function forestAcornPose(elapsed: number) {
  const fall = Math.max(0, Math.min(1, elapsed / FOREST_ACORN.fallMs));
  const landed = elapsed >= FOREST_ACORN.fallMs;
  const distance = Math.min(FOREST_ACORN.stopX - FOREST_ACORN.x,
    Math.max(0, elapsed - FOREST_ACORN.fallMs) * FOREST_ACORN.rollSpeed / 1000);
  const x = FOREST_ACORN.x + distance;
  // Hop across the first gap in the path (x=950…1150).
  const hop = Math.max(0, 1 - ((x - 1050) / 130) ** 2);
  return {
    x,
    y: FOREST_ACORN.startY + (FOREST_ACORN.landingY - FOREST_ACORN.startY) * fall * fall - hop * 110,
    angle: distance / 17,
    landed,
  };
}
export const PIPE_SEQUENCE = [
  { x: 2600, y: 456 }, { x: 2950, y: 456 }, { x: 3300, y: 456 },
] as const;
export const PIPE_BRICK = { x: 1950, y: 420 };
export const SECRET_LEDGE = { x: 3450, y: 405 };

export const TERRACES = [
  { name: 'Wiesenweg', x: 480, y: 602, left: 0, right: 900, top: 535, bottom: 640 },
  { name: 'Steininseln', x: 1130, y: 565, left: 900, right: 1550, top: 320, bottom: 580 },
  { name: 'Mittlere Terrassen', x: 2695, y: 477, left: 1550, right: 3650, top: 320, bottom: 640 },
  { name: 'Grubenumgang', x: 4120, y: 736, left: 3650, right: 4590, top: 540, bottom: 800 },
  { name: 'Letzter Aufstieg', x: 4900, y: 595, left: 4590, right: 6000, top: 460, bottom: 620 },
  { name: 'Zielplateau', x: 6080, y: 358, left: 6000, right: 6480, top: 270, bottom: 390 },
] as const;

export const OASIS_FLIGHTS = [
  { x: 658, y: 247, tx: 917, ty: 397 },
  { x: 1047, y: 394, tx: 1271, ty: 551 },
  { x: 1420, y: 552, tx: 1638, ty: 723 },
  { x: 1760, y: 724, tx: 2040, ty: 888 },
  { x: 2120, y: 889, tx: 2460, ty: 1016 },
] as const;

export const SUN_MIRRORS = [
  { x: 2500, y: 1030, tx: 2200, ty: 910 },
  { x: 595, y: 490, tx: 825, ty: 552 },
] as const;
