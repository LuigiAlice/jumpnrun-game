import type { LevelData, Platform } from './index';

// Left and right edges, original top, and height offsets of the walkable slabs.
// The entrances and exits retain the original elevation. Positive offsets descend.
type Profile = readonly [number, number, number, readonly number[]];
const PROFILES: Readonly<Record<number, Profile>> = {
  // A low dip beyond the foyer, after the carpet and before the hall.
  61: [4630, 5110, 720, [0, 35, 75, 35, 0]],
  // Two short steps up, one longer drop; the second walk begins with the long step.
  63: [4480, 5120, 800, [0, -35, -70, -35, 0, 55, 0]],
  // A raised landing before the cell's outer wall.
  64: [10320, 10800, 480, [0, -35, -70, -35, 0]],
  // Low stage then a higher apron on the far side of the choir.
  65: [8010, 8750, 800, [0, 35, 70, 0, -35, 0]],
  // Resting hollow between the announced stone strikes.
  66: [11080, 11550, 900, [0, 45, 80, 45, 0]],
  // A short sand shelf interrupts the long excavation floor.
  67: [1690, 2110, 736, [0, -30, -65, -65, -30, 0]],
  // The colonnade alternates a shallow recess and a raised sill.
  69: [8400, 8730, 736, [0, 45, 75, 0, -35, 0]],
  // A lower approach to the second guard court.
  71: [7970, 8430, 736, [0, 40, 80, 40, 0]],
  // A fixed inner landing remains available beneath the broken outer edge.
  72: [6200, 6660, 916, [0, -35, -70, -35, 0]],
};

export const LATE_PROFILE_IDS = Object.keys(PROFILES).map(Number);
const top = (p: Platform) => p.y - p.h / 2;
const left = (p: Platform) => p.x - p.w / 2;
const right = (p: Platform) => p.x + p.w / 2;

/** Shape a fixed stretch of the route, retaining its original material and connections. */
export function directLateRoutes1112(level: LevelData): LevelData {
  const profile = PROFILES[level.id];
  if (!profile) return level;
  const [a, b, y, offsets] = profile;
  const index = level.platforms.findIndex(p => !p.crumble && !p.type.startsWith('platform_') &&
    p.type !== 'lava' && Math.abs(top(p) - y) < 0.1 && left(p) <= a && right(p) >= b);
  if (index < 0) throw new Error(`Missing fixed ground for L${level.id} at ${a}`);
  const original = level.platforms[index];
  const bottom = original.y + original.h / 2;
  const width = (b - a) / offsets.length;
  const sections: { a: number; b: number; offset: number }[] = [];
  const append = (from: number, to: number, offset: number) => {
    if (to <= from) return;
    const previous = sections[sections.length - 1];
    if (previous && previous.offset === offset) previous.b = to;
    else sections.push({ a: from, b: to, offset });
  };
  append(left(original), a, 0);
  offsets.forEach((offset, i) => append(a + i * width, a + (i + 1) * width, offset));
  append(b, right(original), 0);
  const pieces = sections.map(section => {
    const surface = y + section.offset;
    const h = Math.max(40, bottom - surface);
    return { ...original, x: (section.a + section.b) / 2, y: surface + h / 2, w: section.b - section.a, h };
  });
  const offsetAt = (x: number) => x < a || x >= b ? 0 : offsets[Math.floor((x - a) / width)];
  // Only surface-bound objects follow the edited ground. Other floors retain their locations.
  const move = <T extends { x: number; y: number }>(p: T): T =>
    p.y >= y - 70 && p.y <= y + 15 ? { ...p, y: p.y + offsetAt(p.x) } : p;
  return {
    ...level, cameraMode: 'bidirectional',
    platforms: [...level.platforms.slice(0, index), ...pieces, ...level.platforms.slice(index + 1)],
    coins: level.coins.map(move), enemies: level.enemies.map(move),
    questionBlocks: level.questionBlocks.map(move), decorations: level.decorations.map(move),
    checkpoints: level.checkpoints?.map(move),
    springs: level.springs?.map(p => p.y === y ? { ...p, y: p.y + offsetAt(p.x) } : p),
    spikes: level.spikes?.map(p => p.y === y - 8 ? { ...p, y: p.y + offsetAt(p.x) } : p),
  };
}
