import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { getBiomeGravity, PHYSICS } from '../src/config';
import {
  advanceWorldScene, drawWorldMotif, drawWorldResponse, initialWorldSceneProgress, WORLD_SCENES_1115, WorldScenes1115,
  worldSceneLightX, worldSceneMarks, worldSceneSteps, type SceneSample,
} from '../src/engine/WorldScenes1115';

const sample = (x: number, floor: number, extra: Partial<SceneSample> = {}): SceneSample => ({
  x, top: floor - 32, bottom: floor, vx: 0, vy: 0, grounded: true, delta: 16, time: 0, ...extra,
});

describe('WorldScenes1115', () => {
  it('covers levels 61 to 89 once and leaves the boss arena untouched', () => {
    expect(WORLD_SCENES_1115.map(([id]) => id)).toEqual(Array.from({ length: 29 }, (_, i) => i + 61));
    expect(new Set(WORLD_SCENES_1115.map(([, , , , motif]) => motif)).size).toBe(29);
    expect(WorldScenes1115.create({} as never, ALL_LEVELS[89], {} as never)).toBeUndefined();
  });

  it.each(WORLD_SCENES_1115)('places scene %i on permanent clear ground', (id, x, floor) => {
    const level = ALL_LEVELS.find(l => l.id === id)!;
    const base = level.platforms.find(p =>
      !p.crumble && !p.conveyor && ['stone', 'castle', 'ruins', 'sandstone', 'space', 'metal', 'cave'].includes(p.type) &&
      p.x - p.w / 2 <= x - 105 && p.x + p.w / 2 >= x + 113 && Math.abs(p.y - p.h / 2 - floor) < 1);
    expect(base, 'permanent floor beneath all markers and the ledge').toBeDefined();
    // Include both character sizes, the complete orbit and the future ledge.
    const intersectsPlaySpace = (p: { x: number; y: number; w: number; h: number }) =>
      p.x + p.w / 2 > x - 105 && p.x - p.w / 2 < x + 125 &&
      p.y - p.h / 2 < floor - 1 && p.y + p.h / 2 > floor - 155;
    expect(level.platforms.filter(p => p !== base && intersectsPlaySpace(p))).toEqual([]);
    const sweeps = (level.movingPlatforms ?? []).map(p => ({
      ...p,
      w: p.w + (p.moveType === 'vertical' ? 0 : 2 * p.range),
      h: p.h + (p.moveType === 'vertical' ? 2 * p.range : 0),
    }));
    expect(sweeps.filter(intersectsPlaySpace)).toEqual([]);
    for (const event of level.stageEvents ?? []) {
      for (const p of event.targets) {
        const dx = event.action === 'shift' ? -event.distance : 0;
        const dy = event.action === 'raise' ? event.distance : event.action === 'drop' ? -event.distance : 0;
        expect(intersectsPlaySpace({
          x: p.x + dx / 2, y: p.y + dy / 2, w: p.w + Math.abs(dx), h: p.h + Math.abs(dy),
        })).toBe(false);
      }
    }
    expect((level.doors ?? []).filter(p => p.x < x + 125 && p.x + p.w > x - 105 &&
      p.y < floor && p.y + p.h > floor - 155)).toEqual([]);
    expect([...(level.windZones ?? []), ...(level.waterZones ?? [])].filter(p =>
      p.x < x + 125 && p.x + p.w > x - 105 && p.y < floor && p.y + p.h > floor - 155)).toEqual([]);
    const hazards = [...level.enemies, ...(level.spikes ?? []), ...(level.springs ?? []),
      ...level.questionBlocks, ...(level.keys ?? []), ...(level.checkpoints ?? [])];
    expect(hazards.filter(p => Math.abs(p.x - x) < 155 && Math.abs(p.y - floor) < 125)).toEqual([]);
    expect([...(level.cannons ?? []), ...(level.fireBars ?? [])].filter(p =>
      Math.abs(p.x - x) < 250 && Math.abs(p.y - floor) < 220)).toEqual([]);
  });

  it.each(WORLD_SCENES_1115)('keeps every mark and ledge reachable in level %i', (id, x, floor) => {
    const entry = WORLD_SCENES_1115.find(([sceneId]) => sceneId === id)!;
    const level = ALL_LEVELS.find(l => l.id === id)!;
    const jumpHeight = PHYSICS.JUMP_SPEED ** 2 / (2 * getBiomeGravity(level.biome));
    const playerHalfWidth = 12;
    const standingSurface = (px: number) => level.platforms.some(p =>
      !p.crumble && !p.conveyor && ['stone', 'castle', 'ruins', 'sandstone', 'space', 'metal', 'cave'].includes(p.type) &&
      Math.abs(p.y - p.h / 2 - floor) < 1 &&
      p.x - p.w / 2 <= px - playerHalfWidth && p.x + p.w / 2 >= px + playerHalfWidth);
    // Sample the whole moving light cycle, including both extremes.
    for (let i = 0; i <= 32; i++) {
      const time = i * 2 * Math.PI * 440 / 32;
      for (const mark of worldSceneMarks(entry, time)) {
        expect(standingSurface(mark.x)).toBe(true);
        if (mark.kind === 'air') {
          // A small player can touch the ring after a normal jump from below.
          expect(jumpHeight + 32 + 11).toBeGreaterThan(floor - mark.y);
          expect(mark.y).toBeLessThan(floor - 48 - 11);
        }
      }
    }
    expect(standingSurface(x + 75)).toBe(true);
    expect(standingSurface(x + 41)).toBe(true);
    expect(standingSurface(x + 109)).toBe(true);
    expect(jumpHeight).toBeGreaterThan(75);
    // Jumping vertically from beneath the ledge needs room for a big player.
    expect(75 + 48).toBeLessThan(155);
  });

  it('requires real jumps and landings on the three marks', () => {
    const entry = WORLD_SCENES_1115.find(([id]) => id === 63)!;
    const [, x, floor] = entry;
    let state = initialWorldSceneProgress();
    state = advanceWorldScene(entry, state, sample(x - 85, floor));
    expect(state.step).toBe(0);
    for (const mark of [x - 85, x, x + 85]) {
      state = advanceWorldScene(entry, state, sample(mark, floor, { grounded: false, vy: -200, bottom: floor - 25 }));
      state = advanceWorldScene(entry, state, sample(mark, floor));
    }
    expect(state.step).toBe(worldSceneSteps('land'));
  });

  it('plays all three drums in the orchestra pit through landings', () => {
    const entry = WORLD_SCENES_1115.find(([id]) => id === 65)!;
    const [, x, floor, action] = entry;
    expect(action).toBe('land');
    let state = initialWorldSceneProgress();
    for (const mark of [x - 85, x, x + 85]) {
      state = advanceWorldScene(entry, state, sample(mark, floor, {
        grounded: false, vy: -200, bottom: floor - 25,
      }));
      state = advanceWorldScene(entry, state, sample(mark, floor));
    }
    expect(state.step).toBe(worldSceneSteps('land'));
  });

  it('requires returning to the first mark for a mirror turn', () => {
    const entry = WORLD_SCENES_1115.find(([id]) => id === 62)!;
    const [, x, floor] = entry;
    let state = initialWorldSceneProgress();
    for (const px of [x - 75, x + 75]) state = advanceWorldScene(entry, state, sample(px, floor));
    expect(state.step).toBe(2);
    state = advanceWorldScene(entry, state, sample(x - 75, floor));
    expect(state.step).toBe(3);
  });

  it('expires a timed crossing and requires a stationary pause', () => {
    const timed = WORLD_SCENES_1115.find(([id]) => id === 66)!;
    const [, x, floor] = timed;
    let state = advanceWorldScene(timed, initialWorldSceneProgress(), sample(x - 75, floor));
    state = advanceWorldScene(timed, state, sample(x + 75, floor, { delta: 2301 }));
    expect(state.step).toBe(0);
    const pause = WORLD_SCENES_1115.find(([id]) => id === 70)!;
    const [, px, py] = pause;
    state = advanceWorldScene(pause, initialWorldSceneProgress(), sample(px - 55, py, { vx: 300, delta: 800 }));
    expect(state.step).toBe(0);
    state = advanceWorldScene(pause, state, sample(px - 55, py, { delta: 600 }));
    state = advanceWorldScene(pause, state, sample(px + 75, py));
    expect(state.step).toBe(2);
  });

  it('requires airborne contact with both jump marks and tracks the orbital light', () => {
    const entry = WORLD_SCENES_1115.find(([id]) => id === 61)!;
    const [, x, floor] = entry;
    let state = initialWorldSceneProgress();
    state = advanceWorldScene(entry, state, sample(x - 46, floor, { grounded: false, vy: -300, top: floor - 110, bottom: floor - 78 }));
    state = advanceWorldScene(entry, state, sample(x + 46, floor, { grounded: false, vy: -100, top: floor - 125, bottom: floor - 93 }));
    expect(state.step).toBe(2);
    const orbit = WORLD_SCENES_1115.find(([id]) => id === 68)!;
    const [, ox, oy] = orbit;
    expect(worldSceneLightX(ox, 0)).toBe(ox);
    expect(worldSceneLightX(ox, Math.PI * 220)).toBeCloseTo(ox + 55);
    state = advanceWorldScene(orbit, initialWorldSceneProgress(), sample(ox, oy, {
      grounded: false, vy: -300, top: oy - 110, bottom: oy - 78,
    }));
    state = advanceWorldScene(orbit, state, sample(ox + 88, oy, {
      grounded: false, vy: -100, top: oy - 100, bottom: oy - 68,
    }));
    expect(state.step).toBe(2);
  });

  it.each(WORLD_SCENES_1115)('draws a finite, changing response for the motif in level %i', (_id, x, floor, _action, motif) => {
    const calls: unknown[][] = [];
    const graphic = new Proxy({}, {
      get: (_target, method) => (...args: unknown[]) => {
        calls.push([method, ...args]);
        return graphic;
      },
    });
    const draw = (step: number, age: number) => {
      calls.length = 0;
      drawWorldResponse(graphic as never, motif, x, floor, step, age, 350, 10, 20, 30, 40, 50, 60);
      drawWorldMotif(graphic as never, motif, x, floor - 45, 40, 50, 60, step / 3);
      expect(calls.length).toBeGreaterThan(0);
      expect(calls.flat().filter(value => typeof value === 'number' && !Number.isFinite(value))).toEqual([]);
      return JSON.stringify(calls);
    };
    expect(draw(2, 100)).not.toBe(draw(0, 0));
  });

  it('unfolds a one-way ledge and grants the prize only on landing, then cleans up', () => {
    const graphic = {
      setDepth: vi.fn().mockReturnThis(), clear: vi.fn(), destroy: vi.fn(),
      fillStyle: vi.fn().mockReturnThis(), lineStyle: vi.fn().mockReturnThis(),
      fillRoundedRect: vi.fn().mockReturnThis(), lineBetween: vi.fn().mockReturnThis(),
      fillEllipse: vi.fn().mockReturnThis(), strokeEllipse: vi.fn().mockReturnThis(),
      fillCircle: vi.fn().mockReturnThis(), strokeCircle: vi.fn().mockReturnThis(),
      strokeRoundedRect: vi.fn().mockReturnThis(), fillTriangle: vi.fn().mockReturnThis(),
    };
    const zone = { body: { enable: false, checkCollision: { left: true, right: true, down: true } }, destroy: vi.fn() };
    const collider = { world: {}, destroy: vi.fn() };
    const scene = {
      add: { graphics: () => graphic, zone: () => zone },
      physics: { add: { existing: vi.fn(), collider: () => collider } },
    };
    const entry = WORLD_SCENES_1115.find(([id]) => id === 70)!;
    const [, x, floor] = entry;
    const body = { enable: true, center: { x: x - 55 }, top: floor - 32, bottom: floor,
      velocity: { x: 0, y: 0 }, blocked: { down: true }, touching: { down: false } };
    const reward = vi.fn(), discoveryReward = vi.fn();
    const encounter = WorldScenes1115.create(scene as never, ALL_LEVELS[69], { body } as never, { note: vi.fn(), reward, discoveryReward })!;
    expect(encounter.hasResponded).toBe(false);
    expect(encounter.discoveryState).toMatchObject({ id: 70, action: 'pause', step: 0,
      total: 2, ledge: { x: x + 75, top: floor - 75, open: false }, claimed: false });
    expect(zone.body.checkCollision).toEqual({ left: false, right: false, down: false });
    encounter.update(600);
    expect(encounter.hasResponded).toBe(true);
    body.center.x = x + 75;
    encounter.update(16);
    expect(zone.body.enable).toBe(false);
    encounter.update(500);
    expect(zone.body.enable).toBe(true);
    expect(reward).not.toHaveBeenCalled();
    body.bottom = floor - 75;
    encounter.update(16);
    encounter.update(16);
    expect(discoveryReward).toHaveBeenCalledTimes(1);
    expect(reward).not.toHaveBeenCalled();
    expect(encounter.discoveryState).toMatchObject({ step: 2, ledge: { open: true }, claimed: true });
    encounter.destroy();
    encounter.destroy();
    expect(collider.destroy).toHaveBeenCalledTimes(1);
    expect(zone.destroy).toHaveBeenCalledTimes(1);
    expect(graphic.destroy).toHaveBeenCalledTimes(1);
  });
});
