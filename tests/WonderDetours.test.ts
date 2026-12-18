import { expect, it } from 'vitest';
import { getBiomeGravity } from '../src/config';
import { ALL_LEVELS, type LevelData } from '../src/data/levels';
import { BLOOM_WIDTH } from '../src/engine/BloomTrail';
import { PLAYER_MOVEMENT } from '../src/engine/PlayerMovement';
import { COLUMN_DRUM, FOSSIL_RIBS } from '../src/engine/LateWonderScenes';
import { COOLING_LEDGE, COURTYARD_AWNINGS, CRATER_RINGS, TIDAL_SHELLS } from '../src/engine/MiddleWorldScenes';
import { PISTONS, PISTON_STAMP, pistonState } from '../src/engine/PistonHall';

type Surface = { x: number; top: number; width: number };
const slab = (x: number, top: number, width: number): Surface => ({ x, top, width });

function authored(level: LevelData, x: number, top: number): Surface {
  const found = level.platforms.find(p => p.y - p.h / 2 === top && Math.abs(p.x - x) < p.w / 2);
  if (!found) throw new Error(`L${level.id} missing support at ${x}, ${top}`);
  return slab(found.x, top, found.w);
}

/** Search a timed jump, stopping at its aim point. Both directions use walking speed. */
function canJump(level: LevelData, from: Surface, to: Surface, height: number, obstacles: Surface[], aimX?: number) {
  const gravity = getBiomeGravity(level.biome);
  const bounds = (p: Surface) => [p.x - p.width / 2, p.x + p.width / 2];
  const candidates = (p: Surface) => {
    const [left, right] = bounds(p);
    const steps = Math.ceil(p.width / 12);
    const effectiveWidth = Math.max(0, p.width - 24);
    return Array.from({ length: steps + 1 }, (_, index) =>
      Math.min(right - 12, left + 12 + index * effectiveWidth / steps));
  };
  const boxes = [
    ...level.platforms,
    ...level.questionBlocks.map(p => ({ ...p, w: 32, h: 32, type: 'brick' })),
    ...(level.doors ?? []).map(p => ({ ...p, type: 'metal' })),
    ...(level.spikes ?? []).map(p => ({ x: p.x, y: p.y, w: 24, h: 16, type: 'lava' })),
  ].filter(p => p.type !== 'pipe' && p.type !== 'hidden')
    .map(p => ({ x: p.x, top: p.y - p.h / 2, width: p.w, height: p.h, passable: p.type.startsWith('platform_'), lava: p.type === 'lava' }))
    .concat(obstacles.map(p => ({ ...p, height: 12, passable: true, lava: false })));
  const land = (start: number, aim: number, release: number) => {
    let feet = from.top;
    let velocity = PLAYER_MOVEMENT.jumpVelocity as number;
    for (let frame = 1; frame <= 150; frame++) {
      if (frame === release) velocity = Math.max(velocity, PLAYER_MOVEMENT.jumpCutVelocity);
      const t = frame / 120;
      const x = start + Math.sign(aim - start) * Math.min(Math.abs(aim - start), 300 * t);
      const next = feet + velocity / 120 + gravity / (2 * 120 ** 2);
      velocity += gravity / 120;
      const intersecting = boxes.filter(box => Math.abs(x - box.x) < box.width / 2 + 12);
      const landing = intersecting.filter(box => next > feet && feet <= box.top && next >= box.top)
        .sort((a, b) => a.top - b.top)[0];
      const endY = landing?.top ?? next;
      if (intersecting.some(box => !box.passable && endY > box.top + 0.001 && endY - height < box.top + box.height)) return false;
      if (landing) return !landing.lava && landing.x === to.x && landing.top === to.top;
      feet = next;
    }
    return false;
  };
  return candidates(from).some(start => (aimX === undefined ? candidates(to) : [aimX]).some(aim =>
    [Infinity, 14, 24, 34].some(release => land(start, aim, release))));
}

it('finds walk-speed jumps into and back out of the handcrafted bonus routes', () => {
  const meadow = ALL_LEVELS[0];
  const bloom = meadow.bloomTrail!;
  const flowers = bloom.flowers.map(p => slab(p.x, p.y, BLOOM_WIDTH));
  const grass = authored(meadow, bloom.bud.x, 530);
  const forest = ALL_LEVELS[31];
  const roofs = ALL_LEVELS[37];
  const factory = ALL_LEVELS[49];
  const volcano = ALL_LEVELS[54];
  const crater = ALL_LEVELS[57];
  const excavation = ALL_LEVELS[66];
  const columns = ALL_LEVELS[68];
  const pistons = PISTONS.map((p, index) => slab(p.x, p.top - pistonState(250 + 540 * index, index).lift, p.width));
  const grotto = authored(volcano, 2780, 540);
  const [firstAwning, secondAwning] = COURTYARD_AWNINGS.map(({ awning }) =>
    slab(awning.x, awning.y, awning.width));
  const coolingPlate = COOLING_LEDGE;
  const [firstRing, secondRing] = CRATER_RINGS.slice(1, 3).map(ring =>
    slab(ring.x, ring.y, ring.width));
  const ribs = FOSSIL_RIBS.map(rib => slab(rib.x, rib.top, rib.width));
  const drum = slab(COLUMN_DRUM.stopX, COLUMN_DRUM.floor - COLUMN_DRUM.radius * 2, COLUMN_DRUM.radius * 2 - 10);
  const routes: { level: LevelData; path: Surface[]; optional?: Surface[] }[] = [
    { level: meadow, path: [slab(bloom.bud.x, 530, 52), ...flowers, grass], optional: flowers },
    { level: forest, path: [authored(forest, 1400, 430), authored(forest, 1550, 480), authored(forest, 1540, 720)] },
    { level: forest, path: [
      authored(forest, 1370, 850), authored(forest, 1500, 720), authored(forest, 1700, 600),
      authored(forest, 1840, 480), authored(forest, 2090, 400), authored(forest, 2530, 470),
      authored(forest, 2960, 540),
    ] },
    { level: forest, path: [
      authored(forest, 1500, 720), authored(forest, 1300, 645), authored(forest, 1500, 720),
    ] },
    { level: roofs, path: [authored(roofs, 1750, 760), firstAwning, authored(roofs, 1900, 650)], optional: [firstAwning] },
    { level: roofs, path: [authored(roofs, 3100, 780), secondAwning, authored(roofs, 3300, 670)], optional: [secondAwning] },
    { level: factory, path: [slab(PISTON_STAMP.x, PISTON_STAMP.y, PISTON_STAMP.width), ...pistons, authored(factory, 1410, 460)], optional: pistons },
    { level: volcano, path: [authored(volcano, 2400, 410), coolingPlate, grotto, authored(volcano, 2780, 380)], optional: [coolingPlate] },
    { level: crater, path: [authored(crater, 1010, 500), firstRing, authored(crater, 1190, 640), secondRing, authored(crater, 1620, 780)], optional: [firstRing, secondRing] },
    { level: excavation, path: [authored(excavation, 1200, 876), ...ribs, authored(excavation, 1650, 736)], optional: ribs },
    { level: columns, path: [authored(columns, 3100, 736), drum, authored(columns, 3500, 628)], optional: [drum] },
  ];
  for (const { level, path, optional = [] } of routes) {
    for (const height of [32, 48]) {
      for (let step = 1; step < path.length; step++) {
        const from = path[step - 1], to = path[step];
        const available = optional.filter(p => level.id !== 1 || p === from || p === to || flowers.indexOf(p) < step);
        expect(canJump(level, from, to, height, available),
          `L${level.id} ${height}px body: ${from.x},${from.top} to ${to.x},${to.top}`).toBe(true);
      }
    }
  }
}, 30000);

it('lets both body sizes collect the shell trail on the basin floor and rejoin the shore', () => {
  const level = ALL_LEVELS[43];
  const exits = [
    [authored(level, 680, 580), authored(level, 1700, 580)],
    [authored(level, 2100, 580), authored(level, 3060, 620)],
  ];
  for (const [index, zone] of level.waterZones!.entries()) {
    // Held Up gives -250px/s, after surfacing the runner is ballistic.
    const surfacingRise = 250 ** 2 / (2 * getBiomeGravity(level.biome));
    for (const shore of exits[index]) {
      const bigFeetAtApex = zone.y - surfacingRise + 48 / 2;
      expect(bigFeetAtApex).toBeLessThan(shore.top - 5);
    }
  }
  const first = authored(level, 970, 820);
  const second = authored(level, 2450, 880);
  for (const height of [32, 48]) {
    for (const shell of TIDAL_SHELLS) {
      expect(level.platforms.some(p => {
        const top = p.y - p.h / 2;
        return Math.abs(p.x - shell.x) <= p.w / 2 - 12 &&
          Math.abs(top - height / 2 - shell.y) < 55;
      }), `shell at ${shell.x},${shell.y}, body ${height}`).toBe(true);
    }
    for (const [from, to] of [
      [first, authored(level, 1500, 700)],
      [authored(level, 1500, 700), authored(level, 1700, 580)],
      [second, authored(level, 2900, 750)],
      [authored(level, 2900, 750), authored(level, 3070, 620)],
    ]) expect(canJump(level, from, to, height, []), `${height}: ${from.x},${from.top} to ${to.x},${to.top}`).toBe(true);
  }
});

it('climbs the diagonal trunk from the low path without a running start', () => {
  const forest = ALL_LEVELS[31];
  const steps = [[1376, 850], [1500, 720], [1700, 600], [1840, 480]];
  for (const height of [32, 48]) {
    for (let i = 1; i < steps.length; i++) {
      const [x, y] = steps[i - 1];
      const [aim, top] = steps[i];
      expect(canJump(forest, slab(x, y, 24), authored(forest, aim, top), height, [], aim),
        `${height}px body from ${x} to ${aim}`).toBe(true);
    }
  }
});
