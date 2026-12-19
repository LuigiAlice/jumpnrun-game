import type { LevelData, Platform } from './index';

type Contour = readonly [left: number, right: number, surface: number, offsets: readonly number[]];

/** Short exposed crests, sheltered depressions and descending shelves alternate.
 * Coordinates are in world pixels; the old recovery decks and special routes
 * remain in place. L74 and L80 already have separately authored main routes. */
const CONTOURS: Readonly<Record<number, readonly Contour[]>> = {
  73: [[1850, 2630, 760, [0, 40, 95, 95, 40, 0]], [6900, 7490, 760, [0, -35, -85, -85, 0]]],
  75: [[1600, 2290, 740, [0, 40, 80, 40, 0]], [8560, 9400, 840, [0, -35, -80, -110, -55, 0]]],
  76: [[350, 790, 800, [0, -40, -85, -45, 0]], [5900, 6500, 640, [0, 40, 95, 95, 40, 0]]],
  77: [[6400, 6920, 680, [0, 35, 75, 35, 0]], [8200, 8780, 700, [0, -40, -95, -50, 0]]],
  78: [[2600, 3650, 760, [0, -40, -85, -110, -60, 0]], [12050, 13350, 750, [0, 55, 110, 110, 65, 20, 0]]],
  79: [[250, 550, 820, [0, 35, 75, 35, 0]], [7600, 7850, 460, [0, 25, 55, 20, 0]]],
  81: [[2180, 3000, 840, [0, -40, -90, -50, 0]], [10900, 11300, 280, [0, 45, 85, 40, 0]]],
  82: [[350, 950, 1020, [0, -35, -75, -40, 0]], [9800, 10250, 600, [0, 45, 85, 40, 0]]],
  83: [[700, 1250, 860, [0, -40, -80, -40, 0]], [9800, 10200, 580, [0, 35, 80, 40, 0]]],
  84: [[3500, 3950, 880, [0, -35, -75, -40, 0]], [10150, 10600, 140, [0, 35, 80, 40, 0]]],
};

export const CANYON_SPACE_ROUTE_IDS = Object.keys(CONTOURS).map(Number);
const top = (p: Platform) => p.y - p.h / 2;
const left = (p: Platform) => p.x - p.w / 2;
const right = (p: Platform) => p.x + p.w / 2;

const WALKERS = new Set(['forest_imp', 'snail', 'hedgehog', 'robot', 'crab', 'crystal_beetle', 'pinecone']);
const SOLID = new Set(['grass', 'stone', 'brick', 'brick_secret', 'brick_multi', 'cave', 'castle',
  'metal', 'wood', 'sand', 'snow', 'sandstone', 'ground', 'cloud', 'water', 'hidden', 'ruins', 'space']);

// The walker sprites are at most 32px wide and 42px tall. A small tolerance
// permits feet to rest on a surface while detecting a neighbouring step.
function overlapsSolid(enemy: { x: number; y: number }, platforms: readonly Platform[]): boolean {
  return platforms.some(p => SOLID.has(p.type) && enemy.x + 16 > left(p) + 2 &&
    enemy.x - 16 < right(p) - 2 && enemy.y + 21 > top(p) + 2 &&
    enemy.y - 21 < p.y + p.h / 2 - 2);
}

function hasRoomOnSurface(enemy: { x: number; y: number }, platforms: readonly Platform[]): boolean {
  return platforms.some(p => (SOLID.has(p.type) || p.type.startsWith('platform_')) &&
    enemy.x - 16 >= left(p) && enemy.x + 16 <= right(p) &&
    top(p) >= enemy.y + 21 - 2 && top(p) <= enemy.y + 21 + 40);
}

function shape(level: LevelData, [a, b, y, offsets]: Contour): LevelData {
  const index = level.platforms.findIndex(p => !p.crumble && !p.type.startsWith('platform_') &&
    p.type !== 'lava' && Math.abs(top(p) - y) < 0.01 && left(p) <= a && right(p) >= b);
  if (index < 0) throw new Error(`Missing contour support L${level.id} at ${a}`);
  const original = level.platforms[index], bottom = original.y + original.h / 2;
  const pieces: Platform[] = [];
  const add = (l: number, r: number, offset: number) => {
    if (r <= l) return;
    const surface = y + offset, h = Math.max(40, bottom - surface);
    pieces.push({ ...original, x: (l + r) / 2, y: surface + h / 2, w: r - l, h });
  };
  add(left(original), a, 0);
  const w = (b - a) / offsets.length;
  offsets.forEach((offset, i) => add(a + i * w, a + (i + 1) * w, offset));
  add(b, right(original), 0);
  const shift = (x: number) => x < a || x >= b ? 0 : offsets[Math.min(offsets.length - 1, Math.floor((x - a) / w))];
  const move = <T extends { x: number; y: number }>(p: T): T =>
    p.y <= y && p.y >= y - 100 ? { ...p, y: p.y + shift(p.x) } : p;
  const surfaceObject = (p: { x: number; y: number }) =>
    Math.abs(p.y - y) <= 10 ? { ...p, y: p.y + shift(p.x) } : p;
  const platforms = [...level.platforms.slice(0, index), ...pieces, ...level.platforms.slice(index + 1)];
  const moveEnemy = (enemy: LevelData['enemies'][number]) => {
    const moved = move(enemy);
    if (!WALKERS.has(enemy.type) || !overlapsSolid(moved, platforms) || overlapsSolid(enemy, level.platforms)) return moved;
    // At a step boundary the centre can be on the lower tread while the
    // sprite overlaps the higher one. Prefer the same tread and move only as
    // far as needed to fit the entire body on it.
    for (const sameTread of [true, false]) {
      for (let distance = 1; distance <= 64; distance++) {
        for (const dx of [distance, -distance]) {
          const x = enemy.x + dx;
          if ((shift(x) === shift(enemy.x)) !== sameTread) continue;
          const candidate = move({ ...enemy, x });
          if (!overlapsSolid(candidate, platforms) && hasRoomOnSurface(candidate, platforms)) return candidate;
        }
      }
    }
    return moved;
  };
  return {
    ...level, cameraMode: 'bidirectional',
    platforms,
    coins: level.coins.map(move), enemies: level.enemies.map(moveEnemy),
    questionBlocks: level.questionBlocks.map(move), decorations: level.decorations.map(move),
    checkpoints: level.checkpoints?.map(move),
    springs: level.springs?.map(surfaceObject), spikes: level.spikes?.map(surfaceObject),
  };
}

/** Run after identity rewrites and before contact routes are generated. */
export function directCanyonSpaceRoutes(level: LevelData): LevelData {
  const contours = CONTOURS[level.id];
  if (!contours) return level;
  return contours.reduce(shape, level);
}
