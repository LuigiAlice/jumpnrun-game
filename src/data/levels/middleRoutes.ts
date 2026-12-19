import type { LevelData, Platform } from './index';

type Profile = readonly [left: number, right: number, top: number, steps: readonly number[]];
export const FOREST_HOLLOW_TRUNK = { x: 4100, top: 680 } as const;

// Each profile reshapes a stretch of the authored ground. Heights are offsets
// from its original surface. The first and last steps meet the existing path.
const PROFILES: Readonly<Record<number, Profile>> = {
  31: [2980, 3410, 640, [0, 55, 100, 55, 0]],
  34: [4750, 5540, 680, [0, -35, -75, -115, -65, -30, 0]],
  35: [3050, 3750, 680, [0, -55, -105, -105, 0, 40, 0]],
  36: [5500, 6320, 780, [0, 45, 90, 135, 85, 40, 0]],
  37: [2740, 3020, 670, [0, -35, -70, -35, 0]],
  39: [3400, 3800, 860, [0, 60, 120, 75, 0]],
  40: [2650, 3060, 680, [0, -45, 0, -80, -80, 0]],
  41: [2800, 3200, 740, [0, 45, 100, 100, 0]],
  42: [2350, 2750, 740, [0, -35, -70, -35, 0]],
  43: [2320, 2820, 550, [0, 45, 100, 75, 0]],
  45: [5000, 5540, 340, [0, 30, 65, 90, 45, 0]],
  46: [6850, 7300, 520, [0, -45, -90, -45, 0]],
  47: [11750, 12280, 520, [0, 45, 85, 45, 0]],
  48: [9800, 10300, 520, [0, -40, -80, -80, 0]],
  49: [2600, 3100, 520, [0, 45, 85, 85, 0]],
  51: [1850, 2500, 560, [0, 50, 100, 50, 0]],
  52: [3800, 4200, 740, [0, -55, -110, -55, 0]],
  53: [4750, 5250, 600, [0, 45, 95, 45, 0]],
  54: [4700, 5250, 660, [0, 40, 85, 40, 0]],
  55: [1900, 2400, 410, [0, 45, 90, 45, 0]],
  56: [11900, 12500, 470, [0, 50, 100, 50, 0]],
  57: [3000, 3450, 620, [0, -45, -90, -45, 0]],
  59: [6000, 6800, 540, [0, -30, -70, -90, -45, 0]],
  60: [7000, 7700, 260, [0, -45, -90, -90, -45, 0]],
};

const topOf = (p: Platform) => p.y - p.h / 2;
const leftOf = (p: Platform) => p.x - p.w / 2;
const rightOf = (p: Platform) => p.x + p.w / 2;

/** Rebuild a piece of the main path and move objects resting on that surface. */
export function directMiddleRoutes(level: LevelData): LevelData {
  const profile = PROFILES[level.id];
  if (!profile) return level;
  const [left, right, top, steps] = profile;
  const index = level.platforms.findIndex(p => !p.crumble && !p.type.startsWith('platform_') &&
    Math.abs(topOf(p) - top) < 0.1 && leftOf(p) <= left && rightOf(p) >= right);
  if (index < 0) throw new Error(`Missing ground for level ${level.id} at ${left}`);
  const ground = level.platforms[index];
  const bottom = ground.y + ground.h / 2;
  const piece = (a: number, b: number, offset: number): Platform => {
    const surface = top + offset;
    const height = Math.max(40, bottom - surface);
    return { ...ground, x: (a + b) / 2, y: surface + height / 2, w: b - a, h: height };
  };
  const sections: { left: number; right: number; offset: number }[] = [];
  const add = (a: number, b: number, offset: number) => {
    if (b <= a) return;
    const last = sections[sections.length - 1];
    if (last && last.offset === offset) last.right = b;
    else sections.push({ left: a, right: b, offset });
  };
  add(leftOf(ground), left, 0);
  const width = (right - left) / steps.length;
  steps.forEach((offset, i) => add(left + i * width, left + (i + 1) * width, offset));
  add(right, rightOf(ground), 0);
  const parts = sections.map(section => piece(section.left, section.right, section.offset));
  const offsetAt = (x: number) => x < left || x >= right ? 0 :
    steps[Math.min(steps.length - 1, Math.floor((x - left) / width))];
  // Only move objects close to the original surface. Objects on the canopy
  // or in another room retain their authored positions.
  const move = <T extends { x: number; y: number }>(p: T): T =>
    p.y <= top && p.y >= top - 85 ? { ...p, y: p.y + offsetAt(p.x) } : p;
  return {
    ...level, cameraMode: 'bidirectional',
    platforms: [...level.platforms.slice(0, index), ...parts, ...level.platforms.slice(index + 1)],
    coins: level.coins.map(move),
    enemies: level.enemies.map(move).map(e => {
      // Keep the entire walker on its tread, clear of the higher adjacent wall.
      if (level.id === 40 && e.x === 2850 && e.type === 'forest_imp') return { ...e, x: 2835 };
      if (level.id === 42 && e.x === 2600 && e.type === 'snail') return { ...e, x: 2610 };
      // The hollow trunk has a reachable shell on the same permanent ground.
      return level.id === 35 && e.x === 3900 ? { ...e, type: 'snail' as const } : e;
    }),
    questionBlocks: level.questionBlocks.map(move), decorations: level.decorations.map(move),
    checkpoints: level.checkpoints?.map(move),
    springs: level.springs?.map(p => p.y === top ? { ...p, y: p.y + offsetAt(p.x) } : p),
    spikes: level.spikes?.map(p => p.y === top - 8 ? { ...p, y: p.y + offsetAt(p.x) } : p),
  };
}

export const MIDDLE_PROFILE_IDS = Object.keys(PROFILES).map(Number);
