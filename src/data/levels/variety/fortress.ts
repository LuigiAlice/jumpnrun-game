import type { LevelData, Platform, PlatformType } from '../index';

const deck = (left: number, right: number, top: number, type: PlatformType, depth = 48): Platform =>
  ({ x: (left + right) / 2, y: top + depth / 2, w: right - left, h: depth, type });
const line = (left: number, right: number, y: number, count: number) =>
  Array.from({ length: count }, (_, i) => ({ x: Math.round(left + (right - left) * i / Math.max(1, count - 1)), y }));

/** Exposed upper bridge versus a much longer maintenance descent with an actual stair exit. */
function castleMoat(): LevelData {
  const platforms: Platform[] = [
    deck(0, 700, 500, 'castle', 200),
    deck(820, 1120, 460, 'wood', 48), deck(1260, 1550, 420, 'castle', 72),
    deck(1690, 1970, 460, 'wood', 44), deck(2110, 2440, 400, 'metal', 64),
    deck(2580, 2870, 440, 'wood', 48), deck(3010, 3360, 420, 'castle', 72),
    deck(3480, 3740, 460, 'wood', 44), deck(3850, 4020, 460, 'platform_easy', 24),
    deck(4150, 4600, 500, 'castle', 200),
    deck(860, 1100, 650, 'stone', 64), deck(1160, 1420, 800, 'metal', 60),
    deck(1480, 1720, 950, 'stone', 68), deck(1770, 2940, 1080, 'castle', 200),
    deck(3000, 3240, 960, 'metal', 60), deck(3300, 3540, 840, 'stone', 64),
    deck(3600, 3830, 720, 'metal', 56), deck(3910, 4120, 620, 'stone', 48),
  ];
  return {
    id: 86, biome: 'castle-final', name: 'Zugbrücke oder Burggraben?', width: 4680, height: 1440,
    platforms, movingPlatforms: [], playerStart: { x: 150, y: 456 }, goal: { x: 4410, y: 492 }, timeBonus: 130,
    coins: [
      ...line(260, 590, 452, 4), ...line(870, 1060, 412, 3), ...line(1310, 1490, 372, 3),
      ...line(1740, 1920, 412, 3), ...line(2170, 2380, 352, 3), ...line(2640, 2810, 392, 3),
      ...line(3070, 3300, 372, 3), ...line(3530, 3680, 412, 3), { x: 3940, y: 412 },
      { x: 980, y: 602 }, { x: 1290, y: 752 }, { x: 1600, y: 902 },
      ...line(1890, 2810, 1032, 9), { x: 3120, y: 912 }, { x: 3420, y: 792 },
      { x: 3720, y: 672 }, { x: 4060, y: 572 }, ...line(4240, 4470, 452, 3),
    ],
    questionBlocks: [{ x: 360, y: 380, contents: 'mushroom' }, { x: 2250, y: 960, contents: 'flower' }],
    enemies: [
      { x: 1400, y: 402, type: 'snail' }, { x: 2270, y: 382, type: 'hedgehog' },
      { x: 2630, y: 1062, type: 'forest_imp' }, { x: 3190, y: 402, type: 'snail' },
    ],
    decorations: [
      { x: 500, y: 540, type: 'banner' }, { x: 1490, y: 470, type: 'chain' },
      { x: 1900, y: 1130, type: 'torch' }, { x: 2860, y: 1130, type: 'torch' },
      { x: 3660, y: 520, type: 'chain' }, { x: 4400, y: 550, type: 'banner' },
    ],
    checkpoints: [{ x: 2300, y: 1052 }, { x: 3100, y: 392 }],
  };
}

/** A low entrance, a broad central cell and a raised gallery around two open light wells. */
function dungeonRooms(): LevelData {
  const platforms: Platform[] = [
    deck(0, 850, 1160, 'castle', 220),
    deck(390, 700, 970, 'stone', 32), // Entrance roof, with 158px of corridor headroom.
    deck(900, 1120, 1040, 'metal', 44),
    deck(1170, 1690, 920, 'castle', 84),
    deck(1750, 1970, 1050, 'stone', 100),
    deck(2030, 2560, 1180, 'castle', 220),
    deck(2120, 2400, 990, 'platform_medium', 24), // Optional cell balcony; does not obstruct jumping out.
    deck(2620, 2840, 1060, 'metal', 48),
    deck(2910, 3110, 940, 'stone', 48),
    deck(3160, 3500, 820, 'castle', 100),
    deck(2870, 3070, 690, 'metal', 40),
    deck(2550, 2780, 570, 'stone', 44),
    deck(2860, 3090, 450, 'platform_easy', 24),
    deck(3200, 3700, 450, 'castle', 140),
  ];
  return {
    id: 87, biome: 'castle-final', name: 'Kerkerkammern und Lichthöfe', width: 3780, height: 1460,
    platforms, movingPlatforms: [], playerStart: { x: 150, y: 1116 }, goal: { x: 3500, y: 442 }, timeBonus: 140,
    coins: [
      ...line(260, 770, 1112, 5), ...line(460, 640, 922, 3), { x: 1010, y: 992 },
      ...line(1250, 1590, 872, 4), { x: 1860, y: 1002 }, ...line(2090, 2490, 1132, 5),
      ...line(2170, 2350, 942, 3), { x: 2730, y: 1012 }, { x: 3010, y: 892 },
      ...line(3210, 3440, 772, 3), { x: 2980, y: 642 }, { x: 2670, y: 522 },
      { x: 2980, y: 402 }, ...line(3260, 3520, 402, 4),
    ],
    questionBlocks: [{ x: 260, y: 1040, contents: 'mushroom' }, { x: 2470, y: 1060, contents: 'flower' }],
    enemies: [
      { x: 1440, y: 902, type: 'crystal_beetle' }, { x: 2370, y: 1162, type: 'snail' },
      { x: 3370, y: 802, type: 'forest_imp' },
    ],
    decorations: [
      { x: 460, y: 1010, type: 'chain' }, { x: 960, y: 1080, type: 'torch' },
      { x: 1610, y: 970, type: 'banner' }, { x: 2110, y: 1230, type: 'torch' },
      { x: 2500, y: 1230, type: 'torch' }, { x: 3420, y: 870, type: 'chain' },
      { x: 2710, y: 620, type: 'banner' }, { x: 3520, y: 510, type: 'boss-flag' },
    ],
    checkpoints: [{ x: 2460, y: 1152 }, { x: 3320, y: 792 }],
  };
}

export const FORTRESS_VARIETY_IDS = [86, 87] as const;
export function rewriteFortressLevel(level: LevelData): LevelData {
  if (level.id === 86) return castleMoat();
  if (level.id === 87) return dungeonRooms();
  return level;
}
