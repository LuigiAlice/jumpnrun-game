import { describe, expect, it, vi } from 'vitest';
import { getBiomeGravity, PHYSICS } from '../src/config';
import { ALL_LEVELS } from '../src/data/levels';
import { ANTENNA_SWEEP, AntennaSweep, sweepsAntennaRing, touchesAntennaRing } from '../src/engine/AntennaSweep';
import { Physics } from '../src/engine/Physics';
import { canTraverseStageRoute, surfaceTop } from './stageRouteJump';

function box(x: number, bottom: number, height = 32) {
  return { left: x - 11, right: x + 11, top: bottom - height, bottom };
}

function fixture() {
  const note = vi.fn(), reward = vi.fn(), destroy = vi.fn(), clear = vi.fn();
  const graphics = new Proxy({}, {
    get: (_, key) => {
      if (key === 'destroy') return destroy;
      if (key === 'clear') return () => { clear(); return graphics; };
      return () => graphics;
    },
  });
  const scene = { add: { graphics: () => graphics } };
  const body = {
    ...box(4300, 264), enable: true, center: { x: 4300, y: 248 },
    velocity: { y: 200 }, blocked: { down: false }, touching: { down: false },
  };
  function position(x: number, bottom: number, velocity = 200, grounded = false) {
    Object.assign(body, box(x, bottom));
    Object.assign(body.center, { x, y: bottom - 16 });
    body.velocity.y = velocity;
    body.blocked.down = grounded;
  }
  const sweep = AntennaSweep.create(scene as never, { body } as never, ALL_LEVELS[81], note, reward)!;
  return { sweep, body, position, note, reward, destroy, scene };
}

describe('Antenna sweep in 14-4', () => {
  it('only exists in the satellite climb', () => {
    const f = fixture();
    expect(AntennaSweep.create(f.scene as never, {} as never, ALL_LEVELS[80], f.note, f.reward)).toBeUndefined();
    f.sweep.destroy();
  });

  it('detects the outer circumference while leaving the interior empty', () => {
    expect(touchesAntennaRing(box(4260, 264))).toBe(true);
    expect(touchesAntennaRing(box(4100, 256, 16))).toBe(false);
    expect(touchesAntennaRing(box(4330, 264))).toBe(false);
    const from = box(4300, 260, 16), to = box(4200, 260, 16);
    expect(touchesAntennaRing(from)).toBe(false);
    expect(touchesAntennaRing(to)).toBe(false);
    expect(sweepsAntennaRing(from, to)).toBe(true);
  });

  it('requires a falling airborne brush and pays once', () => {
    const f = fixture();
    f.position(4260, 264, -200);
    f.sweep.update(16);
    f.position(4260, 264, 200, true);
    f.sweep.update(16);
    expect(f.sweep.received).toBe(false);
    f.position(4260, 264, 200);
    f.sweep.update(16);
    expect(f.sweep.received).toBe(true);
    expect(f.reward).toHaveBeenCalledOnce();
    expect(f.note.mock.calls).toEqual([[0]]);
    f.sweep.update(279);
    expect(f.note).toHaveBeenCalledTimes(1);
    f.sweep.update(1);
    f.sweep.update(560);
    f.sweep.update(2000);
    expect(f.note.mock.calls).toEqual([[0], [1], [2], [3]]);
    expect(f.reward).toHaveBeenCalledOnce();
    f.sweep.destroy();
    f.sweep.destroy();
    expect(f.destroy).toHaveBeenCalledOnce();
  });

  it('does not sweep across a teleport and cancels the reply on shutdown', () => {
    const f = fixture();
    f.position(4300, 264);
    f.sweep.update(16);
    f.position(4180, 264);
    f.sweep.update(16);
    expect(f.sweep.received).toBe(false);
    f.position(4260, 264);
    f.sweep.update(16);
    expect(f.sweep.received).toBe(true);
    f.sweep.destroy();
    f.sweep.update(2000);
    expect(f.note.mock.calls).toEqual([[0]]);
  });

  it('has a clear walk-off trajectory from the higher mast to the real antenna for both bodies', () => {
    const level = ALL_LEVELS[81], ring = ANTENNA_SWEEP;
    const deck = level.platforms.find(p => p.x === ring.mastX && surfaceTop(p) === ring.deckTop)!;
    const high = level.platforms.find(p => p.x === 4475 && surfaceTop(p) === 200)!;
    expect(deck).toBeDefined();
    expect(high).toBeDefined();
    expect(deck.type).toBe('metal');
    expect(high.type).toBe('metal');
    const gravity = getBiomeGravity(level.biome);
    const physics = new Physics(level.platforms.filter(p => p.type !== 'lava'), level.width, level.height,
      level.movingPlatforms ?? [], gravity);
    const reachable = physics.getReachablePlatforms(level.playerStart.x, level.playerStart.y);
    expect(reachable).toContain(deck);
    expect(reachable).toContain(high);
    expect(canTraverseStageRoute(level, deck, [high], deck.x)).toBe(true);

    for (const height of [32, 48]) {
      // Walk off the high platform's left edge at normal speed and fall.
      let touched = false;
      for (let frame = 1; frame <= 60; frame++) {
        const t = frame / 120;
        const x = high.x - high.w / 2 - 13 - PHYSICS.HORIZONTAL_SPEED * t;
        const feet = surfaceTop(high) + gravity * t * t / 2;
        const body = box(x, feet, height);
        const collision = level.platforms.some(p => p !== high && p.type !== 'lava' &&
          body.right > p.x - p.w / 2 && body.left < p.x + p.w / 2 &&
          body.bottom > surfaceTop(p) + 0.1 && body.top < p.y + p.h / 2 &&
          !p.type.startsWith('platform_'));
        if (collision) break;
        if (touchesAntennaRing(body)) { touched = true; break; }
      }
      expect(touched, `${height}px body can brush the ring before landing`).toBe(true);
    }
  });
});
