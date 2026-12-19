import type { LevelData, Platform, PlatformType } from '../index';
import { coinTrail, createDeco, createEnemy, createQB, seg } from '../helpers';

const deck = (left: number, right: number, top: number, type: PlatformType, depth = 48): Platform =>
  seg(left, right, top, depth, type);

/** Enter the pyramid at ground level, turn west in its inner gallery, then
 * emerge on its upper sun terrace. Open stair wells avoid solid ceiling traps. */
function pyramidGalleries(): LevelData {
  return {
    id: 9, biome: 'desert', name: 'Durch die Pyramide zur Sonnenterrasse', width: 3560, height: 1500,
    platforms: [
      deck(0, 2460, 1280, 'sand', 180),
      deck(2480, 2680, 1160, 'sandstone', 52),
      deck(2260, 2440, 1040, 'ruins', 44),
      deck(680, 2200, 920, 'sandstone', 72),
      deck(430, 610, 800, 'ruins', 52),
      deck(190, 370, 680, 'sandstone', 48),
      deck(520, 740, 560, 'ruins', 40),
      deck(820, 2160, 560, 'sandstone', 100),
      deck(2300, 3500, 600, 'sand', 180),
      deck(1280, 1500, 420, 'ruins', 32),
    ],
    movingPlatforms: [], playerStart: { x: 150, y: 1236 }, goal: { x: 3300, y: 592 },
    coins: [
      ...coinTrail(300, 1232, 2250, 1232, 11), { x: 2580, y: 1112 }, { x: 2350, y: 992 },
      ...coinTrail(2050, 872, 800, 872, 8), { x: 520, y: 752 }, { x: 280, y: 632 },
      ...coinTrail(580, 512, 680, 512, 3), ...coinTrail(940, 512, 1180, 512, 3),
      ...coinTrail(1580, 512, 2030, 512, 4), ...coinTrail(1320, 372, 1460, 372, 3),
      ...coinTrail(2390, 552, 3210, 552, 7),
    ],
    questionBlocks: [createQB(380, 1160, 'mushroom'), createQB(1680, 800, 'flower'), createQB(2990, 480, 'oneup')],
    enemies: [createEnemy(980, 1262, 'forest_imp'), createEnemy(2020, 1262, 'crystal_beetle'), createEnemy(1570, 902, 'snail'), createEnemy(1870, 542, 'forest_imp'), createEnemy(2850, 582, 'snail')],
    decorations: [createDeco(580, 1320, 'pyramid'), createDeco(1380, 1310, 'rock'), createDeco(780, 970, 'torch'), createDeco(2130, 970, 'torch'), createDeco(1390, 390, 'sun'), createDeco(3200, 650, 'palm')],
    checkpoints: [{ x: 1900, y: 892 }],
    springs: [{ x: 3070, y: 600 }], // Retain pilot spring distribution; the terrace needs no launch.
    timeBonus: 140,
  };
}

/** Walk through low root chambers, then cross open glades. The broken root
 * ridges above are visible optional routes, rather than another compulsory tower. */
function rootChambers(): LevelData {
  return {
    id: 33, biome: 'forest', name: 'Unter Wurzeln und durch Lichtungen', width: 4480, height: 1120,
    platforms: [
      deck(0, 900, 760, 'grass', 180),
      deck(300, 780, 610, 'wood', 40),
      deck(950, 1350, 820, 'stone', 160),
      deck(1360, 1650, 710, 'grass', 140),
      deck(1660, 2280, 650, 'wood', 120),
      deck(1750, 2100, 500, 'wood', 36),
      deck(2310, 2640, 790, 'stone', 180),
      deck(2660, 3020, 870, 'grass', 150),
      deck(2710, 2960, 710, 'wood', 36),
      deck(3050, 3300, 760, 'stone', 100),
      deck(3320, 3570, 650, 'grass', 120),
      deck(3610, 4420, 580, 'grass', 180),
      // An open glade links two different roof heights without sealing their undersides.
      deck(1000, 1190, 650, 'wood', 28),
      deck(1250, 1480, 530, 'wood', 32),
      deck(2240, 2460, 560, 'wood', 28),
    ],
    movingPlatforms: [], playerStart: { x: 150, y: 716 }, goal: { x: 4250, y: 572 },
    coins: [
      ...coinTrail(170, 710, 760, 710, 5), ...coinTrail(370, 562, 710, 562, 4),
      ...coinTrail(1020, 772, 1290, 772, 4), ...coinTrail(1035, 602, 1150, 602, 3),
      ...coinTrail(1290, 482, 1430, 482, 3), ...coinTrail(1760, 602, 2180, 602, 5),
      ...coinTrail(1810, 452, 2040, 452, 3), ...coinTrail(2360, 742, 2580, 742, 3),
      ...coinTrail(2720, 822, 2960, 822, 4), ...coinTrail(2760, 662, 2910, 662, 3),
      ...coinTrail(2300, 512, 2400, 512, 3), ...coinTrail(3690, 532, 4270, 532, 6),
    ],
    questionBlocks: [createQB(180, 640, 'mushroom'), createQB(2450, 670, 'flower'), createQB(3980, 460, 'oneup')],
    enemies: [createEnemy(690, 742, 'forest_imp'), createEnemy(1460, 692, 'snail'), createEnemy(1960, 482, 'forest_imp'), createEnemy(2870, 852, 'crystal_beetle'), createEnemy(3850, 562, 'snail')],
    decorations: [createDeco(220, 805, 'tree'), createDeco(580, 650, 'log'), createDeco(1300, 880, 'mushroom'), createDeco(1930, 540, 'log'), createDeco(2480, 850, 'tree'), createDeco(2830, 750, 'vine'), createDeco(4130, 630, 'tree')],
    checkpoints: [{ x: 2190, y: 622 }, { x: 3450, y: 622 }],
    timeBonus: 120,
  };
}

/** Replace obsolete object coordinates completely and keep unrelated levels identical. */
export function rewriteInteriorLevel(level: LevelData): LevelData {
  if (level.id === 9) return pyramidGalleries();
  if (level.id === 33) return rootChambers();
  return level;
}
