import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { PIPE_BRICK } from '../src/data/levels/earlyScenes';
import { getBiomeGravity, PHYSICS } from '../src/config';
import { Physics } from '../src/engine/Physics';
import { PLAYER_MOVEMENT } from '../src/engine/PlayerMovement';
import { canTraverseStageRoute, surfaceTop } from './stageRouteJump';
import type { LevelData, Platform } from '../src/data/levels';
import { landsOnScenePoint, WORLD_SCENES_0105, WorldScenes0105 } from '../src/engine/WorldScenes0105';

function fixture(id: number) {
  const level = ALL_LEVELS[id - 1];
  const note = vi.fn(), reward = vi.fn(), discoveryReward = vi.fn(), destroy = vi.fn(), draw = vi.fn(), worldClear = vi.fn();
  let graphicsCount = 0;
  function makeGraphics() {
    const world = graphicsCount++ === 0;
    const graphics = new Proxy({}, {
      get: (_, key) => {
        if (key === 'destroy') return destroy;
        if (key === 'clear') return () => { if (world) worldClear(); return graphics; };
        return (...args: unknown[]) => { if (key === 'fillEllipse') draw(...args); return graphics; };
      },
    });
    return graphics;
  }
  const body = {
    enable: true, center: { x: 0, y: 0 }, left: 0, right: 0, top: 0, bottom: 0,
    blocked: { down: false }, touching: { down: false }, velocity: { x: 0, y: 0 },
  };
  function position(x: number, bottom: number, grounded = false, vx = 0) {
    Object.assign(body, { left: x - 12, right: x + 12, top: bottom - 32, bottom });
    Object.assign(body.center, { x, y: bottom - 16 });
    body.blocked.down = grounded;
    body.velocity.x = vx;
  }
  const coins = level.coins.map(c => ({ ...c, active: true }));
  const enemies: any[] = [];
  const scene = { add: { graphics: makeGraphics } };
  const engine = new WorldScenes0105(scene as never, { body } as never, level,
    { getChildren: () => coins } as never, { getChildren: () => enemies } as never,
    { note, reward, discoveryReward });
  return { level, engine, body, position, coins, enemies, note, reward, discoveryReward, destroy, draw, worldClear };
}

describe('World scenes 1–5', () => {
  it('shares one snow island reward and one note per contact in 4-2', () => {
    const f = fixture(20);
    for (const point of f.engine.points) {
      f.position(point.x, point.y, true);
      f.engine.update(16);
      f.engine.update(16);
    }
    expect(f.engine.sideDiscovery.complete).toBe(true);
    expect(f.discoveryReward).toHaveBeenCalledOnce();
    expect(f.reward).not.toHaveBeenCalled();
    expect(f.note.mock.calls.map(([n]) => n)).toEqual([0, 1, 2, 3]);
  });

  it('reuses unchanged static drawings and refreshes on visibility or activity changes', () => {
    const f = fixture(20), point = f.engine.points[0];
    f.position(point.x - 2000, point.y, true);
    f.engine.update(16);
    f.engine.update(16);
    expect(f.worldClear).toHaveBeenCalledTimes(1);

    f.position(point.x, point.y, true);
    f.engine.update(16);
    f.engine.update(16);
    expect(f.worldClear).toHaveBeenCalledTimes(3); // The landing pulse is animated.
    f.engine.update(1000);
    f.engine.update(16);
    expect(f.worldClear).toHaveBeenCalledTimes(4); // One final draw after the pulse.
    f.position(point.x - 2000, point.y, true);
    f.engine.update(16);
    expect(f.worldClear).toHaveBeenCalledTimes(5);
  });

  it('continues redrawing moving scenery even when the player is stationary', () => {
    const f = fixture(7);
    f.position(3760, 600, true);
    f.engine.update(16);
    f.engine.update(16);
    expect(f.worldClear).toHaveBeenCalledTimes(2);
  });

  it('has a distinct authored activity for every level and live targets for every landing route', () => {
    expect(Object.keys(WORLD_SCENES_0105).map(Number)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(new Set(Object.values(WORLD_SCENES_0105).map(p => p.motif)).size).toBe(30);
    for (let id = 1; id <= 30; id++) {
      const f = fixture(id);
      expect(f.engine.plan).toBeDefined();
      if (['land', 'crumble', 'drop', 'bloom', 'rise'].includes(f.engine.plan.kind)) {
        expect(f.engine.points.length, f.level.name).toBeGreaterThan(0);
      }
      f.position(f.level.playerStart.x, f.level.playerStart.y);
      expect(() => f.engine.update(16)).not.toThrow();
      f.engine.destroy();
      f.engine.destroy();
      // The scene and its independent side discovery each own a Graphics object.
      expect(f.destroy).toHaveBeenCalledTimes(2);
    }
  });

  it('only responds to actual landings, and rewards a route once', () => {
    const f = fixture(22);
    const [first, ...rest] = f.engine.points;
    f.position(first.x, first.y, false);
    expect(landsOnScenePoint(f.body as never, first)).toBe(false);
    f.engine.update(16);
    expect(f.note).not.toHaveBeenCalled();
    for (const p of [first, ...rest]) {
      f.position(p.x, p.y, true);
      f.engine.update(16);
    }
    expect(f.reward).toHaveBeenCalledOnce();
    f.engine.update(1000);
    expect(f.reward).toHaveBeenCalledOnce();
  });

  it('starts the pipe leaves on the authored block hit and rewards reaching the niche', () => {
    const f = fixture(3);
    f.position(3450, 420);
    f.engine.hitBlock(PIPE_BRICK.x + 100, PIPE_BRICK.y);
    f.engine.update(16);
    expect(f.reward).not.toHaveBeenCalled();
    expect(f.engine.sideDiscovery.index).toBe(0);
    f.position(PIPE_BRICK.x, PIPE_BRICK.y + 32);
    f.engine.hitBlock(PIPE_BRICK.x, PIPE_BRICK.y);
    f.engine.update(16);
    expect(f.engine.sideDiscovery.index).toBe(1);
    expect(f.reward).not.toHaveBeenCalled();
    f.position(3450, 405);
    f.engine.update(16);
    expect(f.engine.sideDiscovery.complete).toBe(true);
    expect(f.discoveryReward).toHaveBeenCalledOnce();
    expect(f.reward).not.toHaveBeenCalled();
    f.engine.hitBlock(PIPE_BRICK.x, PIPE_BRICK.y);
    f.engine.update(16);
    expect(f.discoveryReward).toHaveBeenCalledOnce();
  });

  it('uses the real bloom callbacks instead of overlapping the flower coordinates', () => {
    const f = fixture(1);
    f.position(4520, 503);
    f.engine.update(16);
    for (const p of f.engine.points) {
      f.position(p.x, p.y, true);
      f.engine.update(16);
    }
    expect(f.engine.sideDiscovery.index).toBe(0);
    expect(f.engine.hasResponded).toBe(false);
    f.engine.bloomLanded(3);
    f.engine.bloomLanded(0);
    f.engine.bloomLanded(1);
    f.engine.bloomLanded(2);
    expect(f.engine.hasResponded).toBe(false);
    f.engine.bloomLanded(3);
    expect(f.engine.sideDiscovery.complete).toBe(true);
    expect(f.engine.hasResponded).toBe(true);
    expect(f.reward).not.toHaveBeenCalled();
  });

  it('follows the actual vine height before opening the nest', () => {
    const f = fixture(4), vine = f.level.vines![0];
    f.position(vine.x, vine.y);
    f.engine.update(16);
    expect(f.reward).not.toHaveBeenCalled();
    f.position(vine.x, vine.y - vine.height);
    f.engine.update(16);
    expect(f.reward).toHaveBeenCalledOnce();
  });

  it('tracks actual collected coins in both oasis loops', () => {
    const f = fixture(10);
    for (const side of [-1, 1]) {
      const group = f.coins.filter(c => (c.x - 1910) * side > 0 && Math.abs(c.x - 1910) <= 440);
      expect(group).toHaveLength(11);
      group.forEach(c => { c.active = false; });
      f.engine.update(16);
    }
    expect(f.note).toHaveBeenCalledTimes(3);
    expect(f.reward).not.toHaveBeenCalled();
  });

  it('distinguishes a calm jump from a real gust using game time', () => {
    const f = fixture(6), zone = f.level.windZones![0];
    f.position(zone.x + 30, zone.y + 100);
    f.engine.update(2700);
    expect(f.reward).not.toHaveBeenCalled();
    f.engine.update(100);
    expect(f.reward).not.toHaveBeenCalled();
    f.engine.update(3000);
    expect(f.reward).toHaveBeenCalledOnce();
    f.engine.update(10000);
    expect(f.reward).toHaveBeenCalledOnce();
  });

  it('connects the cloud wind channel to its high kite-tail coins', () => {
    const f = fixture(26), zone = f.level.windZones![0];
    f.position(zone.x + 100, zone.y + 120);
    f.engine.update(16);
    const high = f.coins.filter(c => c.x >= 1060 && c.x <= 1360 && c.y < 300);
    expect(high).toHaveLength(5);
    high.slice(0, 3).forEach(c => { c.active = false; });
    f.engine.update(16);
    expect(f.reward).toHaveBeenCalledOnce();
  });

  it('requires a dive and an upward surface crossing in each air bell', () => {
    const f = fixture(14);
    for (const z of f.level.waterZones!) {
      f.position(z.x + z.w / 2, z.y - 20);
      f.engine.update(16);
    }
    expect(f.reward).not.toHaveBeenCalled();
    for (const z of f.level.waterZones!) {
      f.position(z.x + z.w / 2, z.y + 80);
      f.engine.update(16);
      f.position(z.x + z.w / 2, z.y - 20);
      f.engine.update(16);
    }
    expect(f.reward).toHaveBeenCalledOnce();
  });

  it('sends the coral signal only after a real key is collected', () => {
    const f = fixture(15), door = f.level.doors![0];
    f.position(door.x, door.y + 16);
    f.engine.update(16, 0);
    expect(f.reward).not.toHaveBeenCalled();
    f.engine.update(16, 1);
    expect(f.reward).toHaveBeenCalledOnce();
  });

  it('rings at the live fountain height and can use the authored fallback route', () => {
    const f = fixture(18);
    f.position(4470, 490, true);
    f.engine.update(16, 0, 490);
    expect(f.reward).toHaveBeenCalledOnce();
    const fallback = fixture(18);
    for (const p of fallback.engine.points) {
      fallback.position(p.x, p.y, true);
      fallback.engine.update(16);
    }
    expect(fallback.reward).toHaveBeenCalledOnce();
  });

  it('uses the moving squid and the player crossing underneath it', () => {
    const f = fixture(17);
    const enemy = {
      x: 3000, active: true, getData: () => 'squid',
      body: { enable: true, center: { x: 3000, y: 500 }, velocity: { x: 80 } },
    };
    f.enemies.push(enemy);
    f.position(2950, 560);
    f.engine.update(16);
    f.position(3050, 560);
    f.engine.update(16);
    expect(f.reward).toHaveBeenCalledOnce();
  });

  it('counts rising tower turns and ignores repeated turns at the same height', () => {
    const f = fixture(28);
    f.position(300, 2600, true, 80);
    f.engine.update(16);
    f.position(300, 2600, true, -80);
    f.engine.update(16);
    expect(f.reward).not.toHaveBeenCalled();
    for (const [x, top] of [[850, 2420], [1250, 2240], [1650, 2060], [1210, 1880],
      [770, 1700], [350, 1520], [790, 1340], [1230, 1160], [1680, 980],
      [1240, 800], [800, 620], [1170, 440]]) {
      f.position(x, top, true, 80);
      f.engine.update(16);
    }
    expect(f.reward).toHaveBeenCalledOnce();
  });

  it('waits for a cloud landing, a fall, and a safe lower landing', () => {
    const f = fixture(30), p = f.engine.points[0];
    f.position(p.x, p.y, true);
    f.engine.update(16);
    f.position(p.x, p.y + 40);
    f.engine.update(16);
    expect(f.reward).not.toHaveBeenCalled();
    f.position(p.x, p.y + 80, true);
    f.engine.update(16);
    expect(f.reward).toHaveBeenCalledOnce();
  });

  it('crosses the sand passage from either side without finishing on entry', () => {
    for (const [entry, exit] of [[3600, 3900], [4000, 3600]]) {
      const f = fixture(7);
      f.position(entry, 600, true);
      f.engine.update(16);
      expect(f.reward).not.toHaveBeenCalled();
      f.position(exit, 600, true);
      f.engine.update(16);
      expect(f.reward).toHaveBeenCalledOnce();
    }
  });

  it('requires ice contact, a stop on snow, and a reversal', () => {
    const f = fixture(19);
    f.position(1500, 560, true, 250);
    f.engine.update(16);
    f.position(1900, 560, true, 0);
    f.engine.update(16);
    expect(f.reward).not.toHaveBeenCalled();
    f.position(1880, 560, true, -200);
    f.engine.update(16);
    expect(f.reward).toHaveBeenCalledOnce();
  });

  it('sounds the actual cloud pipes on approach and the door after collecting the key', () => {
    const f = fixture(27), pipe = f.level.platforms.find(p => p.type === 'pipe_top')!;
    f.position(pipe.x, surfaceTop(pipe), true);
    f.engine.update(16);
    expect(f.note).toHaveBeenCalledOnce();
    f.engine.update(16);
    expect(f.note).toHaveBeenCalledOnce();
    const door = f.level.doors![0];
    f.position(door.x, door.y + 16);
    f.engine.update(16, 1);
    expect(f.reward).not.toHaveBeenCalled();
    expect((f.engine as any).complete).toBe(true);
  });
});

function reachablePlatforms(level: LevelData) {
  const platforms = level.platforms.filter(p => !['lava', 'hidden', 'pipe', 'pipe_top'].includes(p.type));
  const physics = new Physics(platforms, level.width, level.height, level.movingPlatforms ?? [], getBiomeGravity(level.biome));
  return physics.getReachablePlatforms(level.playerStart.x, level.playerStart.y);
}

function supportsContact(level: LevelData, reachable: Platform[], x: number, y: number, height: number) {
  const rise = PHYSICS.JUMP_SPEED ** 2 / (2 * getBiomeGravity(level.biome));
  return reachable.some(p => Math.abs(p.x - x) <= p.w / 2 + 10 &&
    surfaceTop(p) >= y - 16 && surfaceTop(p) <= y + rise + height + 16);
}

// Sample a jump from nearby reachable edges. Several coins sit over gaps and
// have no platform directly below their center.
function canCollectCoin(level: LevelData, reachable: Platform[], coin: { x: number; y: number }, height: number) {
  if (supportsContact(level, reachable, coin.x, coin.y, height)) return true;
  const gravity = getBiomeGravity(level.biome), speed = PHYSICS.HORIZONTAL_SPEED, dt = 1 / 120;
  const blockers = [...level.platforms, ...level.questionBlocks.map(p => ({ ...p, w: 32, h: 32, type: 'brick' as const })),
    ...(level.doors ?? []).map(p => ({ ...p, type: 'metal' as const }))];
  for (const p of reachable) {
    const lo = p.x - p.w / 2 + 13, hi = p.x + p.w / 2 - 13;
    const nearest = Math.min(hi, Math.max(lo, coin.x));
    if (lo > hi || Math.abs(nearest - coin.x) > 400 || surfaceTop(p) < coin.y - 100 ||
        surfaceTop(p) > coin.y + PHYSICS.JUMP_SPEED ** 2 / (2 * gravity) + height + 40) continue;
    const scene = blockers.filter(b => b.x + b.w / 2 > Math.min(nearest, coin.x) - 25 &&
      b.x - b.w / 2 < Math.max(nearest, coin.x) + 25);
    for (const start of new Set([nearest, Math.max(lo, nearest - 50), Math.min(hi, nearest + 50)])) {
      for (const cut of [Infinity, 0.12, 0.22, 0.32]) {
        let feet = surfaceTop(p), velocity = -PHYSICS.JUMP_SPEED, x = start;
        for (let frame = 1; frame <= 180; frame++) {
          if (frame * dt >= cut) velocity = Math.max(velocity, PLAYER_MOVEMENT.jumpCutVelocity);
          const next = feet + velocity * dt + gravity * dt * dt / 2;
          x += Math.sign(coin.x - x) * Math.min(Math.abs(coin.x - x), speed * dt);
          const hits = scene.some(b => {
            if (x + 12 <= b.x - b.w / 2 || x - 12 >= b.x + b.w / 2) return false;
            const top = surfaceTop(b);
            return b.type.startsWith('platform_')
              ? velocity > 0 && feet <= top && next >= top
              : next > top + 0.1 && next - height < b.y + b.h / 2;
          });
          if (hits) break;
          if (Math.abs(x - coin.x) < 22 && Math.abs(next - height / 2 - coin.y) < height / 2 + 12) return true;
          feet = next;
          velocity += gravity * dt;
        }
      }
    }
  }
  return false;
}

it('places every landing cue on reachable terrain or the tested stage route', () => {
  for (const id of [1, 8, 12, 18, 20, 22, 24, 25, 29, 30]) {
    const f = fixture(id), level = f.level, reachable = reachablePlatforms(level);
    if ([12, 18, 22, 24].includes(id)) {
      const event = level.stageEvents![0];
      const x = event.trigger.x + event.trigger.w / 2;
      const support = reachable.find(p => surfaceTop(p) === event.trigger.y + event.trigger.h &&
        Math.abs(p.x - x) <= p.w / 2 - 29);
      expect(support, `L${id} stage trigger`).toBeDefined();
      expect(canTraverseStageRoute(level, support!, event.targets, x), `L${id} stage jumps`).toBe(true);
    } else if (id === 1) {
      const bud = level.bloomTrail!.bud;
      const support = reachable.find(p => Math.abs(p.x - bud.x) <= p.w / 2 && surfaceTop(p) === 530);
      expect(support, 'L1 bud floor').toBeDefined();
      const flowers = f.engine.points.map(p => ({ x: p.x, y: p.y + 6, w: 110, h: 12, type: 'platform_easy' as const }));
      expect(canTraverseStageRoute(level, support!, flowers, bud.x), 'L1 flower jumps').toBe(true);
    } else {
      for (const point of f.engine.points) {
        expect(reachable.some(p => surfaceTop(p) === point.y && Math.abs(p.x - point.x) < p.w / 2 - 10),
          `L${id} landing at ${point.x},${point.y}`).toBe(true);
      }
    }
    f.engine.destroy();
  }
}, 30000);

it('keeps the orchard, pipe brick, vine, mirrors, keys and doors in reach of real surfaces', () => {
  for (const [id, points] of [
    [2, [{ x: 5140, y: 430 }, { x: 5580, y: 480 }]],
    [3, [PIPE_BRICK, { x: 3450, y: 405 }]],
    [4, [{ x: 1939, y: 478 }]],
    [9, [{ x: 595, y: 490 }, { x: 2500, y: 1030 }]],
    ...[15, 21, 27].map(id => [id, [
      ...ALL_LEVELS[id - 1].keys!, ...ALL_LEVELS[id - 1].doors!.map(d => ({ x: d.x, y: d.y })),
    ]] as const),
  ] as const) {
    const level = ALL_LEVELS[id - 1], reachable = reachablePlatforms(level);
    for (const p of points) for (const height of [32, 48]) {
      expect(supportsContact(level, reachable, p.x, p.y, height),
        `L${id} contact ${p.x},${p.y} with ${height}px body`).toBe(true);
    }
  }
  expect(ALL_LEVELS[2].platforms.some(p => p.type === 'brick' && p.x === PIPE_BRICK.x && p.y === PIPE_BRICK.y)).toBe(true);
});

it('keeps every required coin in the scene groups collectable from a reachable surface', () => {
  for (const id of [5, 10, 16, 23]) {
    const f = fixture(id), level = f.level, reachable = reachablePlatforms(level);
    const groups = (f.engine as any).groups as { x: number; y: number }[][];
    expect(groups.every(g => g.length > 0), `L${id} coin groups`).toBe(true);
    for (const group of groups) for (const coin of group) for (const height of [32, 48]) {
      expect(canCollectCoin(level, reachable, coin, height),
        `L${id} coin ${coin.x},${coin.y} with ${height}px body`).toBe(true);
    }
    f.engine.destroy();
  }
  const kite = fixture(26), reachable = reachablePlatforms(kite.level);
  for (const coin of kite.coins.filter(c => c.x >= 1060 && c.x <= 1360 && c.y < 300)) {
    for (const height of [32, 48]) {
      expect(canCollectCoin(kite.level, reachable, coin, height), `L26 kite coin ${coin.x},${coin.y}`).toBe(true);
    }
  }
  kite.engine.destroy();
}, 30000);

it('places wind, water, enemies and the fountain on playable level geometry', () => {
  for (const id of [6, 26]) {
    const level = ALL_LEVELS[id - 1], reachable = reachablePlatforms(level);
    for (const z of level.windZones!) {
      expect(reachable.some(p => p.x + p.w / 2 > z.x && p.x - p.w / 2 < z.x + z.w &&
        surfaceTop(p) - 48 / 2 >= z.y && surfaceTop(p) - 48 / 2 <= z.y + z.h),
        `L${id} wind zone at ${z.x}`).toBe(true);
    }
  }
  for (const id of [13, 14]) {
    const level = ALL_LEVELS[id - 1], reachable = reachablePlatforms(level);
    for (const z of level.waterZones!) {
      expect(reachable.some(p => p.x + p.w / 2 > z.x && p.x - p.w / 2 < z.x + z.w &&
        surfaceTop(p) > z.y + 24 && surfaceTop(p) <= z.y + z.h + 80),
        `L${id} dive at ${z.x}`).toBe(true);
      expect(z.y).toBeGreaterThan(0);
    }
  }
  expect(ALL_LEVELS[16].enemies.some(e => e.type === 'squid' && e.x === 2900)).toBe(true);
  const sea = ALL_LEVELS[17];
  const fountain = sea.movingPlatforms!.find(p => p.x === 4470 && p.moveType === 'vertical');
  expect(fountain).toBeDefined();
  expect(supportsContact(sea, reachablePlatforms(sea), fountain!.x, fountain!.y - fountain!.h / 2, 48)).toBe(true);
});

it('offers a clear low passage and a lower recovery bank after the cloud crust', () => {
  const cave = ALL_LEVELS[6];
  const roof = cave.platforms.find(p => p.type === 'sandstone' && Math.abs(p.x - 3760) < p.w / 2)!;
  const floor = cave.platforms.find(p => p.type === 'sand' && Math.abs(p.x - 3760) < p.w / 2)!;
  expect(surfaceTop(floor) - (roof.y + roof.h / 2)).toBeGreaterThanOrEqual(48 + 8);
  for (const crust of ALL_LEVELS[29].platforms.filter(p => p.crumble && p.x <= 1750)) {
    const bank = ALL_LEVELS[29].platforms.filter(p => !p.crumble && p.type === 'cloud' &&
      Math.abs(p.x - crust.x) <= p.w / 2 - 12 && surfaceTop(p) > surfaceTop(crust));
    expect(bank.length, `L30 recovery under ${crust.x}`).toBeGreaterThan(0);
  }
});

it('can climb four real tower turns at walking speed', () => {
  const level = ALL_LEVELS[27];
  const path = [[300, 2600], [850, 2420], [1250, 2240], [1650, 2060], [1210, 1880],
    [770, 1700], [350, 1520], [790, 1340], [1230, 1160], [1680, 980],
    [1240, 800], [800, 620], [1170, 440], [1590, 260]];
  const surfaces = path.map(([x, top]) => level.platforms.find(p => p.x === x && surfaceTop(p) === top)!);
  expect(surfaces.every(Boolean)).toBe(true);
  for (let i = 1; i < surfaces.length; i++) {
    const left = surfaces[i - 1].x < surfaces[i].x ? surfaces[i - 1] : surfaces[i];
    expect(canTraverseStageRoute(level, surfaces[i - 1], [surfaces[i]], left.x),
      `L28 tower jump ${i}`).toBe(true);
  }
}, 30000);
