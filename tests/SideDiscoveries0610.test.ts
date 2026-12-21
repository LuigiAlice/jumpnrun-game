import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { getBiomeGravity } from '../src/config';
import { Physics } from '../src/engine/Physics';
import { COURTYARD_AWNINGS, COOLING_LEDGE, CRATER_RINGS, landsAt } from '../src/engine/MiddleWorldScenes';
import { PARCEL_STACK } from '../src/engine/ParcelRoute';
import { PISTON_STAMP, PISTONS } from '../src/engine/PistonHall';
import {
  advanceSideDiscovery, drawSideDiscovery, initialSideDiscovery, resolveSidePoint, sideDiscoveryPlan, touchesDiscovery,
  type DiscoveryPoint,
} from '../src/engine/SideDiscoveries0610';

function bodyAt(p: DiscoveryPoint, vx = 0): any {
  const bottom = p.y;
  return { enable: true, blocked: { down: p.kind !== 'near' }, touching: { down: false },
    center: { x: p.x, y: p.kind === 'near' ? p.y : p.y - 16 },
    left: p.x - 11, right: p.x + 11, top: bottom - 32, bottom, velocity: { x: vx, y: 0 } };
}

describe('Side discoveries in worlds 6–10', () => {
  it('assigns a discoverable route and a distinct finishing action to every level', () => {
    const plans = ALL_LEVELS.slice(30, 60).map(sideDiscoveryPlan);
    expect(plans.every(Boolean)).toBe(true);
    expect(new Set(plans.map(p => p!.id)).size).toBe(30);
    expect(new Set(plans.map(p => p!.finish))).toEqual(new Set(['jump', 'turn', 'hold', 'touch']));
    expect(sideDiscoveryPlan(ALL_LEVELS[29])).toBeUndefined();
    expect(sideDiscoveryPlan(ALL_LEVELS[60])).toBeUndefined();
  });

  it('keeps all landing stations geometrically reachable with their activated surfaces', () => {
    const surface = (x: number, top: number, w: number, h = 12) => ({ x, y: top + h / 2, w, h, type: 'wood' });
    for (const level of ALL_LEVELS.slice(30, 60)) {
      const plan = sideDiscoveryPlan(level)!;
      // The beach has a swim zone between the two banks. Include its water
      // surface in the geometric approximation of that crossing.
      const terrain = level.platforms.filter(p =>
        !['lava', 'pipe', 'pipe_top', 'hidden', 'brick', 'brick_multi', 'brick_secret'].includes(p.type) &&
        !p.crumble && (p.type !== 'water' || level.id === 47));
      const extra = level.id === 38 ? COURTYARD_AWNINGS.map(c => surface(c.awning.x, c.awning.y, c.awning.width))
        : level.id === 49 ? [surface(PARCEL_STACK.x, PARCEL_STACK.top, PARCEL_STACK.width, 64),
          surface(PARCEL_STACK.x, PARCEL_STACK.top - 32, 44, 32)]
        : level.id === 50 ? [surface(PISTON_STAMP.x, PISTON_STAMP.y, PISTON_STAMP.width),
          ...PISTONS.map(p => surface(p.x, p.top, p.width))]
        : level.id === 55 ? [surface(COOLING_LEDGE.x, COOLING_LEDGE.top, COOLING_LEDGE.width)]
        : level.id === 56 ? [surface(10000, 650, 78), surface(10000, 674, 70)]
        : level.id === 58 ? CRATER_RINGS.map(r => surface(r.x, r.y, r.width)) : [];
      const physics = new Physics([...terrain, ...(level.stageEvents?.[0]?.targets ?? []), ...extra],
        level.width, level.height, level.movingPlatforms ?? [], getBiomeGravity(level.biome));
      const reachable = physics.getReachablePlatforms(level.playerStart.x, level.playerStart.y);
      for (const point of [plan.first, ...plan.via, plan.last]) {
        if (point.kind === 'near') continue;
        expect(reachable.some(p => Math.abs(p.y - p.h / 2 - point.y) < 4 &&
          point.x >= p.x - p.w / 2 - 4 && point.x <= p.x + p.w / 2 + 4),
        `L${level.id} at ${point.x}, ${point.y}`).toBe(true);
      }
    }
  }, 30000);

  it('tracks the two raft surfaces at their actual game-time positions', () => {
    const plan = sideDiscoveryPlan(ALL_LEVELS[55])!;
    const left = resolveSidePoint(plan.first, 2094);
    const right = resolveSidePoint(plan.last, 2094);
    expect(left.x).toBeCloseTo(10080, 0);
    expect(right.x).toBeCloseTo(9920, 0);
    const first = bodyAt(left);
    const opened = advanceSideDiscovery(plan, initialSideDiscovery(), first, 2094);
    expect(opened.opened).toBe(true);
    expect(advanceSideDiscovery(plan, opened.state, bodyAt(right), 0).finished).toBe(true);
  });

  it('starts on the court or bank that opens the initially disabled side surface', () => {
    const court = sideDiscoveryPlan(ALL_LEVELS[37])!;
    const bank = sideDiscoveryPlan(ALL_LEVELS[54])!;
    expect(landsAt(bodyAt(court.first), 1500, 1860, 760)).toBe(true);
    expect(court.via[0]).toMatchObject({ x: COURTYARD_AWNINGS[0].awning.x, y: 689 });
    expect(landsAt(bodyAt(bank.first), 2130, 2500, 410)).toBe(true);
    expect(bank.via[0]).toMatchObject({ x: COOLING_LEDGE.x, y: COOLING_LEDGE.top });
  });

  it('requires ordered stations and never awards twice', () => {
    const plan = sideDiscoveryPlan(ALL_LEVELS[43])!;
    let state = initialSideDiscovery();
    let result = advanceSideDiscovery(plan, state, bodyAt(plan.last), 16);
    expect(result.finished).toBe(false);
    result = advanceSideDiscovery(plan, state, bodyAt(plan.first), 16);
    expect(result.opened).toBe(true);
    state = result.state;
    result = advanceSideDiscovery(plan, state, bodyAt(plan.last), 16);
    expect(result.finished).toBe(false);
    state = result.state;
    for (const point of plan.via) {
      result = advanceSideDiscovery(plan, state, bodyAt(point), 16);
      state = result.state;
    }
    result = advanceSideDiscovery(plan, state, bodyAt(plan.last), 16);
    expect(result.finished).toBe(true);
    expect(advanceSideDiscovery(plan, result.state, bodyAt(plan.last), 1000).finished).toBe(false);
  });

  it('recognizes stationary holds, turns and jumps using real body state', () => {
    for (const finish of ['hold', 'turn', 'jump'] as const) {
      const base = sideDiscoveryPlan(ALL_LEVELS[30])!;
      const plan = { ...base, finish, via: [] };
      let state = advanceSideDiscovery(plan, initialSideDiscovery(), bodyAt(plan.first), 16).state;
      const last = bodyAt(plan.last, 100);
      expect(touchesDiscovery(plan.last, last)).toBe(true);
      let result = advanceSideDiscovery(plan, state, last, 300);
      expect(result.finished).toBe(false);
      state = result.state;
      if (finish === 'hold') {
        result = advanceSideDiscovery(plan, state, bodyAt(plan.last), 300);
        expect(result.finished).toBe(false);
        result = advanceSideDiscovery(plan, result.state, bodyAt(plan.last), 200);
      } else if (finish === 'turn') {
        result = advanceSideDiscovery(plan, state, bodyAt(plan.last, -100), 16);
      } else {
        const airborne = bodyAt(plan.last);
        airborne.blocked.down = false;
        airborne.bottom -= 20;
        airborne.velocity.y = -300;
        result = advanceSideDiscovery(plan, state, airborne, 16);
      }
      expect(result.finished, finish).toBe(true);
    }
  });

  it('draws all themed objects and their completed responses', () => {
    const graphics: any = {};
    for (const method of ['fillStyle', 'fillEllipse', 'fillCircle', 'fillTriangle', 'lineStyle',
      'lineBetween', 'strokeEllipse']) graphics[method] = vi.fn().mockReturnThis();
    for (const level of ALL_LEVELS.slice(30, 60)) {
      const plan = sideDiscoveryPlan(level)!;
      drawSideDiscovery(graphics, plan, initialSideDiscovery(), 500);
      drawSideDiscovery(graphics, plan, { ...initialSideDiscovery(), opened: true }, 500);
      drawSideDiscovery(graphics, plan, { ...initialSideDiscovery(), opened: true, finished: true, age: 200 }, 500);
    }
    expect(graphics.fillTriangle).toHaveBeenCalled();
    expect(graphics.strokeEllipse).toHaveBeenCalled();
  });
});
