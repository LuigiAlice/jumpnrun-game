import type { LevelData, Platform, PlatformType } from '../index';

const deck = (left: number, right: number, top: number, type: PlatformType, depth = 64): Platform =>
  ({ x: (left + right) / 2, y: top + depth / 2, w: right - left, h: depth, type });
const trail = (left: number, right: number, y: number, count: number) =>
  Array.from({ length: count }, (_, i) => ({ x: Math.round(left + (right - left) * i / Math.max(1, count - 1)), y }));

/** Two roofed courts separated by a stepped altar. The upper arcade gives a
 * long exposed crossing; the broad courts form an independently usable route. */
function templeCourts(): LevelData {
  return {
    id: 68, biome: 'ruins', name: 'Tempelhöfe unter den Steinbögen', width: 4800, height: 1320,
    platforms: [
      deck(0, 600, 880, 'ruins', 200),
      deck(600, 1500, 1000, 'stone', 200),
      deck(1500, 1750, 880, 'sandstone', 96),
      deck(1750, 2000, 760, 'ruins', 100),
      deck(2000, 2250, 640, 'stone', 84),
      deck(2250, 2760, 640, 'ruins', 140),
      deck(2790, 3590, 1000, 'stone', 220),
      deck(3600, 3850, 860, 'sandstone', 96),
      deck(3850, 4080, 740, 'ruins', 88),
      deck(4080, 4320, 620, 'sandstone', 104),
      deck(4320, 4760, 620, 'ruins', 200),
      // Start-side stairs and wide roof pieces describe a masonry arcade,
      // not a string of tiny floating platforms.
      deck(490, 690, 760, 'sandstone', 48),
      deck(760, 980, 640, 'ruins', 52),
      deck(1100, 1500, 520, 'stone', 56),
      deck(1590, 1980, 520, 'ruins', 64),
      deck(2100, 2520, 500, 'sandstone', 48),
      deck(2620, 3000, 600, 'ruins', 56),
      deck(3100, 3420, 700, 'sandstone', 60),
    ], movingPlatforms: [],
    playerStart: { x: 150, y: 836 }, goal: { x: 4560, y: 612 }, timeBonus: 130,
    coins: [
      ...trail(250, 500, 832, 4), ...trail(760, 1380, 952, 7),
      { x: 590, y: 712 }, { x: 870, y: 592 }, ...trail(1170, 1430, 472, 4),
      ...trail(1660, 1900, 472, 4), ...trail(2180, 2440, 452, 4),
      ...trail(2700, 2920, 552, 4), ...trail(3160, 3360, 652, 3),
      { x: 1630, y: 832 }, { x: 1860, y: 712 },
      ...trail(2890, 3470, 952, 6), { x: 3720, y: 812 }, { x: 3960, y: 692 },
      ...trail(4190, 4660, 572, 5),
    ],
    questionBlocks: [{ x: 330, y: 760, contents: 'mushroom' }, { x: 3250, y: 880, contents: 'flower' }],
    enemies: [
      { x: 1080, y: 982, type: 'crystal_beetle' }, { x: 1800, y: 502, type: 'snail' },
      { x: 3200, y: 982, type: 'forest_imp' }, { x: 4400, y: 602, type: 'hedgehog' },
    ],
    decorations: [
      { x: 420, y: 950, type: 'moss' }, { x: 1250, y: 1060, type: 'statue' },
      { x: 1650, y: 590, type: 'pillar' }, { x: 2400, y: 710, type: 'statue' },
      { x: 3240, y: 1060, type: 'pillar' }, { x: 4480, y: 690, type: 'moss' },
    ],
    checkpoints: [{ x: 2460, y: 612 }, { x: 3380, y: 972 }],
  };
}

/** An asymmetric excavation: short exposed descent, a long sunken hall,
 * then a narrow seven-step climb which opens into a broad summit lookout. */
function sunkenExcavation(): LevelData {
  return {
    id: 70, biome: 'ruins', name: 'Die versunkene Stufenpyramide', width: 4600, height: 1740,
    platforms: [
      deck(0, 650, 360, 'ruins', 240),
      deck(730, 1050, 530, 'sandstone', 140),
      deck(1130, 1430, 710, 'stone', 150),
      deck(1510, 1790, 900, 'ruins', 160),
      deck(1860, 2130, 1080, 'sandstone', 140),
      deck(2190, 3000, 1260, 'stone', 250),
      deck(3070, 3280, 1130, 'ruins', 72),
      deck(3320, 3520, 1000, 'sandstone', 68),
      deck(3560, 3770, 870, 'ruins', 76),
      deck(3810, 4020, 740, 'sandstone', 80),
      deck(4050, 4570, 620, 'ruins', 220),
      // Two low side shelves break up the hall without placing an overhead
      // slab across the exit's launch corridor.
      deck(2380, 2600, 1120, 'platform_medium', 24),
      deck(2700, 2910, 1010, 'stone', 44),
    ], movingPlatforms: [],
    playerStart: { x: 150, y: 316 }, goal: { x: 4380, y: 612 }, timeBonus: 125,
    coins: [
      ...trail(250, 540, 312, 4), ...trail(790, 1000, 482, 4),
      ...trail(1190, 1380, 662, 4), ...trail(1570, 1740, 852, 3),
      ...trail(1920, 2080, 1032, 3), ...trail(2280, 2890, 1212, 7),
      ...trail(2430, 2550, 1072, 3), ...trail(2750, 2860, 962, 3),
      { x: 3170, y: 1082 }, { x: 3420, y: 952 }, { x: 3660, y: 822 },
      { x: 3910, y: 692 }, ...trail(4150, 4450, 572, 5),
    ],
    questionBlocks: [{ x: 370, y: 240, contents: 'mushroom' }, { x: 2310, y: 1140, contents: 'flower' }],
    enemies: [
      { x: 900, y: 512, type: 'forest_imp' }, { x: 1650, y: 882, type: 'snail' },
      { x: 2800, y: 1242, type: 'crystal_beetle' }, { x: 4140, y: 602, type: 'forest_imp' },
    ],
    decorations: [
      { x: 530, y: 420, type: 'pillar' }, { x: 1250, y: 790, type: 'moss' },
      { x: 1980, y: 1160, type: 'statue' }, { x: 2500, y: 1370, type: 'pillar' },
      { x: 3420, y: 1070, type: 'moss' }, { x: 4340, y: 710, type: 'statue' },
    ],
    checkpoints: [{ x: 2260, y: 1232 }, { x: 3910, y: 712 }],
  };
}

export function rewriteTempleLevel(level: LevelData): LevelData {
  if (level.id === 68) return templeCourts();
  if (level.id === 70) return sunkenExcavation();
  return level;
}
