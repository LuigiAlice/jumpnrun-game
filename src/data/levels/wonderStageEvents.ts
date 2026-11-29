import type { LevelData, PlatformType } from './index';

interface RoutePlan {
  at: number;
  y?: number;
  direction: 'raise' | 'shift' | 'drop';
  distance: number;
  surface: PlatformType;
  targets?: { dx: number; dy: number; w: number; type?: PlatformType }[];
}

/** Authored optional route moments for the first five worlds.
 * Their platforms supplement each level's solver-checked route.
 */
const ROUTES: Record<number, RoutePlan> = {
  3: { at: 1680, y: 440, direction: 'shift', distance: 112, surface: 'brick' },
  4: { at: 1850, y: 500, direction: 'raise', distance: 100, surface: 'grass' },
  5: { at: 2600, y: 460, direction: 'shift', distance: 140, surface: 'stone', targets: [{ dx: 174, dy: -94, w: 112 }, { dx: 300, dy: -188, w: 112 }, { dx: 450, dy: -258, w: 112 }] },
  7: { at: 2450, y: 520, direction: 'drop', distance: 100, surface: 'sand' },
  8: { at: 1950, y: 560, direction: 'drop', distance: 120, surface: 'sandstone' },
  9: { at: 1680, y: 440, direction: 'raise', distance: 96, surface: 'sandstone' },
  10: { at: 2220, y: 500, direction: 'shift', distance: 128, surface: 'sand' },
  11: { at: 2600, y: 500, direction: 'shift', distance: 100, surface: 'sandstone' },
  12: { at: 2750, y: 560, direction: 'drop', distance: 100, surface: 'stone' },
  13: { at: 1920, y: 470, direction: 'shift', distance: 100, surface: 'stone', targets: [{ dx: 150, dy: -22, w: 112 }, { dx: 300, dy: -140, w: 112 }, { dx: 450, dy: -210, w: 112 }] },
  14: { at: 2000, y: 430, direction: 'raise', distance: 84, surface: 'stone' },
  15: { at: 2600, y: 460, direction: 'shift', distance: 120, surface: 'water', targets: [{ dx: 78, dy: -46, w: 112 }, { dx: 300, dy: -140, w: 112 }, { dx: 450, dy: -210, w: 112 }] },
  16: { at: 2400, y: 470, direction: 'drop', distance: 90, surface: 'stone' },
  17: { at: 2800, y: 500, direction: 'shift', distance: 120, surface: 'stone', targets: [{ dx: 150, dy: -70, w: 112 }, { dx: 300, dy: -140, w: 112 }, { dx: 450, dy: -162, w: 112 }] },
  18: { at: 2500, y: 550, direction: 'raise', distance: 96, surface: 'stone', targets: [{ dx: 150, dy: -70, w: 112 }, { dx: 300, dy: -92, w: 112 }, { dx: 450, dy: -210, w: 112 }] },
  19: { at: 1750, y: 500, direction: 'shift', distance: 100, surface: 'snow' },
  20: { at: 1950, y: 500, direction: 'shift', distance: 110, surface: 'snow' },
  21: { at: 2250, y: 470, direction: 'raise', distance: 84, surface: 'ice' },
  22: { at: 2600, y: 430, direction: 'raise', distance: 96, surface: 'snow' },
  23: { at: 2900, y: 470, direction: 'shift', distance: 120, surface: 'snow' },
  24: { at: 2800, y: 500, direction: 'drop', distance: 100, surface: 'ice' },
  25: { at: 1800, y: 420, direction: 'raise', distance: 90, surface: 'cloud' },
  26: { at: 2050, y: 450, direction: 'shift', distance: 130, surface: 'cloud' },
  27: { at: 2200, y: 420, direction: 'raise', distance: 90, surface: 'cloud' },
  28: { at: 900, y: 1100, direction: 'shift', distance: 100, surface: 'cloud', targets: [{ dx: 150, dy: -70, w: 112 }, { dx: 300, dy: -92, w: 112 }, { dx: 450, dy: -114, w: 112 }] },
  29: { at: 1210, y: 580, direction: 'shift', distance: 120, surface: 'cloud', targets: [{ dx: 150, dy: -70, w: 112 }, { dx: 300, dy: -140, w: 112 }, { dx: 450, dy: -210, w: 112 }] },
  30: { at: 2800, y: 460, direction: 'drop', distance: 100, surface: 'cloud' },
  31: { at: 1600, y: 500, direction: 'raise', distance: 110, surface: 'wood', targets: [{ dx: 130, dy: -130, w: 130 }, { dx: 310, dy: -114, w: 150 }] },
  33: { at: 1400, y: 560, direction: 'drop', distance: 105, surface: 'wood', targets: [{ dx: 130, dy: -120, w: 130 }, { dx: 300, dy: -170, w: 140 }] },
  34: { at: 2500, y: 440, direction: 'drop', distance: 100, surface: 'wood', targets: [{ dx: 130, dy: -115, w: 140 }, { dx: 310, dy: -155, w: 150 }] },
  35: { at: 3200, y: 500, direction: 'shift', distance: 100, surface: 'wood', targets: [{ dx: 140, dy: -130, w: 135 }, { dx: 320, dy: -90, w: 145 }] },
  36: { at: 4200, y: 520, direction: 'drop', distance: 110, surface: 'wood', targets: [{ dx: 130, dy: -120, w: 145 }, { dx: 310, dy: -180, w: 140 }] },
  37: { at: 1100, y: 600, direction: 'raise', distance: 105, surface: 'stone', targets: [{ dx: 130, dy: -125, w: 140 }, { dx: 310, dy: -190, w: 150 }] },
  39: { at: 3300, y: 650, direction: 'shift', distance: 95, surface: 'stone', targets: [{ dx: 130, dy: -76, w: 140 }, { dx: 310, dy: -76, w: 145 }] },
  40: { at: 1870, y: 460, direction: 'raise', distance: 100, surface: 'stone', targets: [{ dx: 130, dy: -110, w: 135 }, { dx: 300, dy: -170, w: 135 }] },
  41: { at: 3000, y: 500, direction: 'shift', distance: 120, surface: 'wood', targets: [{ dx: 140, dy: -110, w: 150 }, { dx: 330, dy: -170, w: 150 }] },
  42: { at: 1460, y: 648, direction: 'shift', distance: 105, surface: 'wood', targets: [{ dx: 130, dy: -115, w: 145 }, { dx: 310, dy: -175, w: 145 }] },
  43: { at: 1450, y: 440, direction: 'drop', distance: 95, surface: 'sand', targets: [{ dx: 120, dy: -115, w: 140 }, { dx: 300, dy: -160, w: 150 }] },
  45: { at: 2100, y: 420, direction: 'raise', distance: 100, surface: 'sand', targets: [{ dx: 130, dy: -110, w: 145 }, { dx: 310, dy: -175, w: 150 }] },
  46: { at: 3100, y: 400, direction: 'shift', distance: 110, surface: 'stone', targets: [{ dx: 130, dy: -120, w: 135 }, { dx: 310, dy: -136, w: 145 }] },
  47: { at: 3500, y: 470, direction: 'shift', distance: 95, surface: 'water', targets: [{ dx: 130, dy: -110, w: 140 }, { dx: 310, dy: -170, w: 145 }] },
  48: { at: 4600, y: 390, direction: 'raise', distance: 100, surface: 'water', targets: [{ dx: 130, dy: -110, w: 145 }, { dx: 320, dy: -170, w: 145 }] },
  49: { at: 1900, y: 460, direction: 'raise', distance: 105, surface: 'metal', targets: [{ dx: 130, dy: -120, w: 130 }, { dx: 300, dy: -185, w: 140 }] },
  51: { at: 2300, y: 400, direction: 'shift', distance: 100, surface: 'metal', targets: [{ dx: 130, dy: -120, w: 140 }, { dx: 310, dy: -120, w: 145 }] },
  52: { at: 2170, y: 540, direction: 'shift', distance: 105, surface: 'metal', targets: [{ dx: 130, dy: -120, w: 140 }, { dx: 310, dy: -180, w: 145 }] },
  53: { at: 4600, y: 440, direction: 'shift', distance: 110, surface: 'metal', targets: [{ dx: 130, dy: -115, w: 140 }, { dx: 320, dy: -170, w: 145 }] },
  54: { at: 4100, y: 420, direction: 'drop', distance: 110, surface: 'metal', targets: [{ dx: 130, dy: -120, w: 140 }, { dx: 310, dy: -175, w: 150 }] },
  56: { at: 4200, y: 500, direction: 'shift', distance: 110, surface: 'stone', targets: [{ dx: 130, dy: -130, w: 140 }, { dx: 310, dy: -190, w: 150 }] },
  57: { at: 3100, y: 420, direction: 'raise', distance: 100, surface: 'stone', targets: [{ dx: 130, dy: -115, w: 140 }, { dx: 310, dy: -175, w: 145 }] },
  59: { at: 4000, y: 450, direction: 'shift', distance: 110, surface: 'stone', targets: [{ dx: 130, dy: -120, w: 140 }, { dx: 310, dy: -180, w: 150 }] },
  60: { at: 5800, y: 360, direction: 'raise', distance: 115, surface: 'stone', targets: [{ dx: 130, dy: -125, w: 140 }, { dx: 310, dy: -200, w: 150 }] },
  61: { at: 1150, direction: 'raise', distance: 120, surface: 'castle', targets: [{ dx: 110, dy: -168, w: 150 }, { dx: 170, dy: -142, w: 132 }, { dx: 330, dy: -140, w: 150 }] },
  62: { at: 3200, direction: 'shift', distance: 110, surface: 'wood', targets: [{ dx: 140, dy: -120, w: 140 }, { dx: 340, dy: -100, w: 160 }] },
  63: { at: 3000, direction: 'raise', distance: 100, surface: 'castle', targets: [{ dx: 120, dy: -100, w: 130 }, { dx: 290, dy: -180, w: 130 }, { dx: 450, dy: -100, w: 150 }] },
  64: { at: 2850, direction: 'shift', distance: 120, surface: 'stone', targets: [{ dx: 140, dy: -150, w: 140 }, { dx: 320, dy: -150, w: 140 }] },
  65: { at: 4200, direction: 'drop', distance: 125, surface: 'castle', targets: [{ dx: 150, dy: -120, w: 130 }, { dx: 320, dy: -120, w: 130 }] },
  66: { at: 7800, direction: 'drop', distance: 135, surface: 'stone', targets: [{ dx: 150, dy: -130, w: 140 }, { dx: 330, dy: -130, w: 140 }] },
  67: { at: 2700, direction: 'raise', distance: 100, surface: 'ruins', targets: [{ dx: 110, dy: -100, w: 120 }, { dx: 250, dy: -155, w: 120 }, { dx: 400, dy: -105, w: 140 }] },
  68: { at: 2750, direction: 'shift', distance: 130, surface: 'stone', targets: [{ dx: 106, dy: -140, w: 145 }, { dx: 310, dy: -130, w: 145 }] },
  69: { at: 3200, direction: 'shift', distance: 115, surface: 'ruins', targets: [{ dx: 130, dy: -115, w: 140 }, { dx: 310, dy: -100, w: 130 }] },
  70: { at: 4300, direction: 'drop', distance: 120, surface: 'sandstone', targets: [{ dx: 130, dy: -125, w: 140 }, { dx: 300, dy: -210, w: 140 }, { dx: 480, dy: -125, w: 140 }] },
  71: { at: 4400, direction: 'raise', distance: 105, surface: 'stone', targets: [{ dx: 130, dy: -106, w: 130 }, { dx: 276, dy: -106, w: 130 }] },
  72: { at: 5600, direction: 'drop', distance: 130, surface: 'ruins', targets: [{ dx: 140, dy: -145, w: 140 }, { dx: 320, dy: -145, w: 140 }] },
  73: { at: 2100, direction: 'drop', distance: 115, surface: 'sandstone', targets: [{ dx: 150, dy: -120, w: 125 }, { dx: 320, dy: -180, w: 125 }] },
  74: { at: 2600, direction: 'shift', distance: 115, surface: 'stone', targets: [{ dx: 135, dy: -120, w: 160 }, { dx: 340, dy: -250, w: 180 }] },
  75: { at: 3300, direction: 'raise', distance: 130, surface: 'stone', targets: [{ dx: 130, dy: -170, w: 130 }, { dx: 310, dy: -240, w: 130 }] },
  76: { at: 3700, direction: 'raise', distance: 110, surface: 'stone', targets: [{ dx: 120, dy: -120, w: 130 }, { dx: 290, dy: -210, w: 140 }, { dx: 470, dy: -120, w: 130 }] },
  77: { at: 2520, y: 680, direction: 'shift', distance: 120, surface: 'stone', targets: [{ dx: 150, dy: -125, w: 150 }, { dx: 340, dy: -125, w: 150 }] },
  78: { at: 6200, direction: 'drop', distance: 135, surface: 'stone', targets: [{ dx: 140, dy: -120, w: 135 }, { dx: 330, dy: -175, w: 135 }] },
  79: { at: 2200, direction: 'raise', distance: 105, surface: 'space', targets: [{ dx: 130, dy: -140, w: 150 }, { dx: 330, dy: -215, w: 170 }] },
  80: { at: 2350, direction: 'shift', distance: 130, surface: 'space', targets: [{ dx: 130, dy: -145, w: 130 }, { dx: 320, dy: -235, w: 130 }] },
  81: { at: 3400, direction: 'shift', distance: 115, surface: 'metal', targets: [{ dx: 140, dy: -130, w: 160 }, { dx: 340, dy: -170, w: 160 }] },
  82: { at: 3900, direction: 'raise', distance: 110, surface: 'space', targets: [{ dx: 130, dy: -150, w: 140 }, { dx: 320, dy: -250, w: 140 }] },
  83: { at: 2810, y: 780, direction: 'drop', distance: 120, surface: 'space', targets: [{ dx: 150, dy: -106, w: 150 }, { dx: 350, dy: -106, w: 150 }] },
  84: { at: 3850, y: 880, direction: 'drop', distance: 135, surface: 'space', targets: [{ dx: 140, dy: -120, w: 140 }, { dx: 320, dy: -200, w: 140 }, { dx: 500, dy: -140, w: 140 }] },
  85: { at: 1500, direction: 'raise', distance: 120, surface: 'castle', targets: [{ dx: 130, dy: -130, w: 140 }, { dx: 310, dy: -205, w: 140 }] },
  86: { at: 1500, direction: 'drop', distance: 140, surface: 'castle', targets: [{ dx: 140, dy: -145, w: 150 }, { dx: 330, dy: -145, w: 150 }] },
  87: { at: 3500, direction: 'shift', distance: 125, surface: 'stone', targets: [{ dx: 106, dy: -116, w: 140 }, { dx: 310, dy: -210, w: 140 }] },
  88: { at: 4400, direction: 'raise', distance: 125, surface: 'castle', targets: [{ dx: 120, dy: -130, w: 130 }, { dx: 300, dy: -220, w: 130 }, { dx: 470, dy: -130, w: 130 }] },
  89: { at: 5000, direction: 'shift', distance: 120, surface: 'castle', targets: [{ dx: 140, dy: -135, w: 145 }, { dx: 330, dy: -135, w: 145 }] },
};

export function addWonderStageEvent(level: LevelData): LevelData {
  const plan = ROUTES[level.id];
  if (!plan || level.stageEvents?.length) return level;
  const base = Math.min(plan.at, level.width - 800);
  const support = level.platforms
    .filter(platform => platform.w >= 160 && platform.y - platform.h / 2 >= 290 &&
      !['lava', 'pipe', 'pipe_top'].includes(platform.type))
    .sort((left, right) => {
      const gap = (platform: typeof left) => Math.max(0, Math.abs(platform.x - base) - platform.w / 2);
      const verticalGap = (platform: typeof left) => plan.y === undefined
        ? 0
        : Math.abs(platform.y - platform.h / 2 - plan.y);
      return gap(left) - gap(right) || verticalGap(left) - verticalGap(right);
    })[0];
  if (!support) return level;
  const platformY = support.y - support.h / 2;
  const triggerX = Math.min(support.x + support.w / 2 - 30, Math.max(support.x - support.w / 2 + 30, base));
  const targets = plan.targets || [{ dx: 150, dy: -70, w: 112 }, { dx: 300, dy: -140, w: 112 }, { dx: 450, dy: -210, w: 112 }];
  const surfaces = targets.map(target => ({
    x: Math.min(level.width - target.w / 2 - 20, triggerX + target.dx),
    y: Math.max(40, Math.min(level.height - 30, platformY + target.dy)),
    w: target.w,
    h: 20,
    type: target.type || plan.surface,
  }));
  for (const target of surfaces) {
    const isClear = (x: number, y: number) => level.platforms.every(p =>
      Math.abs(p.x - x) >= (p.w + target.w) / 2 ||
      Math.abs(p.y - y) >= (p.h + target.h) / 2,
    );
    if (isClear(target.x, target.y)) continue;
    const offsets = [-24, 24, -48, 48, -72, 72];
    const openY = offsets.map(offset => target.y + offset)
      .find(y => y >= 40 && y <= level.height - 30 && isClear(target.x, y));
    if (openY !== undefined) target.y = openY;
  }
  return {
    ...level,
    stageEvents: [{
      trigger: { x: triggerX - 28, y: Math.max(0, Math.min(level.height - 74, platformY - 74)), w: 56, h: 74 },
      targets: surfaces,
      action: plan.direction,
      distance: plan.distance,
    }],
  };
}

export const WONDER_STAGE_EVENT_LEVELS = Object.keys(ROUTES).map(Number);
