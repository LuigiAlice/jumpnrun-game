import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { getBiomeGravity } from '../src/config';
import { Physics } from '../src/engine/Physics';
import { advanceDiscovery, initialDiscovery, SIDE_DISCOVERIES_0105, SideDiscoveries0105,
  type DiscoveryStep } from '../src/engine/SideDiscoveries0105';

function bodyAt(x: number, feet: number, grounded = true, vx = 0, vy = 0) {
  return {
    enable: true, center: { x, y: feet - 16 }, halfHeight: 16,
    left: x - 12, right: x + 12, top: feet - 32, bottom: feet,
    blocked: { down: grounded }, touching: { down: false }, velocity: { x: vx, y: vy },
  };
}

function perform(step: DiscoveryStep, fn: (body: ReturnType<typeof bodyAt>, ms?: number) => void) {
  if (step.action === 'turn') {
    fn(bodyAt(step.x, step.y, true, 300));
    fn(bodyAt(step.x, step.y, true, -300));
  } else if (step.action === 'pause') {
    fn(bodyAt(step.x, step.y), 500);
  } else if (step.action === 'jump') {
    fn(bodyAt(step.x, step.y - 80, false, 300, -450));
  } else if (step.action === 'swim') {
    fn(bodyAt(step.x, step.y + 16, false, 0, -250));
  } else if (step.action === 'fall') {
    fn(bodyAt(step.x, step.y - 60, false, 0, 100));
    fn(bodyAt(step.x, step.y));
  } else if (step.action === 'touch' || step.action === 'key') {
    fn(bodyAt(step.x, step.y + 16, false));
  } else {
    fn(bodyAt(step.x, step.y));
  }
}

describe('Early side discoveries', () => {
  it('places every ground interaction on a reachable authored surface', () => {
    expect(Object.keys(SIDE_DISCOVERIES_0105).map(Number)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(new Set(Object.values(SIDE_DISCOVERIES_0105).map(p => p.name)).size).toBe(30);
    for (const [id, plan] of Object.entries(SIDE_DISCOVERIES_0105)) {
      const level = ALL_LEVELS[Number(id) - 1];
      // Water surfaces are traversable in the swimming biome.
      const platforms = level.platforms.filter(p =>
        !['lava', 'pipe', 'pipe_top', 'hidden', 'brick', 'brick_multi', 'brick_secret'].includes(p.type));
      const physics = new Physics(platforms, level.width, level.height, level.movingPlatforms,
        getBiomeGravity(level.biome));
      const reachable = physics.getReachablePlatforms(level.playerStart.x, level.playerStart.y);
      // These stations use actual flower colliders and the existing block/ledge events.
      if (plan.eventDriven) continue;
      for (const step of plan.steps) {
        if (['touch', 'swim', 'key'].includes(step.action)) continue;
        expect(reachable.some(p => step.x >= p.x - p.w / 2 && step.x <= p.x + p.w / 2 &&
          Math.abs(p.y - p.h / 2 - step.y) < 1), `L${id}: ${JSON.stringify(step)}`).toBe(true);
      }
    }
  }, 30000);

  it('requires a real ordered sequence and game-time pauses and water', () => {
    const plan = SIDE_DISCOVERIES_0105[2];
    let state = initialDiscovery();
    state = advanceDiscovery(plan, state, bodyAt(5245, 430, false) as never, 16);
    expect(state.index).toBe(0);
    state = advanceDiscovery(plan, state, bodyAt(5245, 430) as never, 16);
    expect(state.index).toBe(1);
    state = advanceDiscovery(plan, state, bodyAt(5245, 430) as never, 16);
    expect(state.index).toBe(1);
    const pause = SIDE_DISCOVERIES_0105[11];
    const paused = { index: 1, dwell: 0, direction: 0, above: false };
    expect(advanceDiscovery(pause, paused, bodyAt(3550, 480) as never, 499).index).toBe(1);
    expect(advanceDiscovery(pause, paused, bodyAt(3550, 480) as never, 500).index).toBe(2);
    expect(state.index).toBe(1);
    const swim = SIDE_DISCOVERIES_0105[13];
    const swimming = bodyAt(3900, 566, false, 0, -250);
    expect(advanceDiscovery(swim, initialDiscovery(), swimming as never, 16).index).toBe(0);
    expect(advanceDiscovery(swim, initialDiscovery(), swimming as never, 16, 0, 300).index).toBe(1);
  });

  it('uses the authored flower and brick positions and rejects proximity or out-of-order events', () => {
    const graphics = new Proxy({}, { get: () => (..._args: unknown[]) => graphics });
    const scene = { add: { graphics: () => graphics } };
    const bloom = ALL_LEVELS[0].bloomTrail!;
    const plan = SIDE_DISCOVERIES_0105[1];
    expect(plan.steps.map(({ x, y }) => ({ x, y }))).toEqual([bloom.bud, ...bloom.flowers]);
    const flower = new SideDiscoveries0105(scene as never, ALL_LEVELS[0], vi.fn(), vi.fn());
    for (const step of plan.steps) flower.update(bodyAt(step.x, step.y) as never, 1000);
    expect(flower.snapshot.index).toBe(0);
    flower.bloomLanded(3);
    expect(flower.snapshot.index).toBe(0);
    for (let i = 0; i < 4; i++) {
      flower.bloomLanded(i);
      flower.bloomLanded(i);
      expect(flower.snapshot.index).toBe(i + 1);
    }
    expect(flower.hasCompleted).toBe(true);
    const niche = new SideDiscoveries0105(scene as never, ALL_LEVELS[2], vi.fn(), vi.fn());
    niche.nicheReached();
    niche.update(bodyAt(3450, 405) as never, 1000);
    expect(niche.snapshot.index).toBe(0);
    niche.blockHit();
    niche.blockHit();
    expect(niche.snapshot.index).toBe(1);
    niche.nicheReached();
    expect(niche.hasCompleted).toBe(true);
    flower.destroy();
    niche.destroy();
  });

  it('completes each illustrated find only once and releases its graphics', () => {
    for (let id = 1; id <= 30; id++) {
      const destroy = vi.fn(), note = vi.fn(), reward = vi.fn();
      const graphics = new Proxy({}, { get: (_, key) => key === 'destroy' ? destroy :
        (..._args: unknown[]) => graphics });
      const scene = { add: { graphics: () => graphics } };
      const sceneSide = new SideDiscoveries0105(scene as never, ALL_LEVELS[id - 1], note, reward);
      if (id === 1 || id === 3) {
        // Original interactions own the sounds and rewards for these two scenes.
        if (id === 1) for (let i = 0; i < 4; i++) sceneSide.bloomLanded(i);
        else { sceneSide.blockHit(); sceneSide.nicheReached(); }
        expect(sceneSide.snapshot.complete).toBe(true);
        expect(reward).not.toHaveBeenCalled();
        expect(note).not.toHaveBeenCalled();
        sceneSide.destroy();
        continue;
      }
      for (const step of SIDE_DISCOVERIES_0105[id].steps) {
        perform(step, (body, dt = 16) => sceneSide.update(body as never, dt, 1));
      }
      expect(sceneSide.snapshot.complete, `L${id}`).toBe(true);
      sceneSide.update(bodyAt(0, 0) as never, 1000);
      expect(reward).toHaveBeenCalledOnce();
      expect(note).toHaveBeenCalledTimes(SIDE_DISCOVERIES_0105[id].steps.length);
      sceneSide.destroy();
      sceneSide.destroy();
      expect(destroy).toHaveBeenCalledOnce();
    }
  });
});
