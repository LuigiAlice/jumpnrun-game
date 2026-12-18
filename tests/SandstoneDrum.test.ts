import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { SandstoneDrum, sandstoneDrumPose, SANDSTONE_DRUM } from '../src/engine/SandstoneDrum';

function fixture(levelId = 69) {
  const art: any = {};
  for (const method of [
    'setDepth', 'setVisible', 'clear', 'fillStyle', 'fillEllipse', 'lineStyle', 'strokeEllipse',
    'fillCircle', 'strokeCircle', 'lineBetween', 'destroy',
  ]) art[method] = vi.fn().mockReturnThis();
  const zone: any = { x: 0, body: { checkCollision: { up: true, down: true, left: true, right: true },
    updateFromGameObject: vi.fn() }, destroy: vi.fn() };
  zone.setX = vi.fn((x: number) => { zone.x = x; });
  const collider = { world: {}, destroy: vi.fn() };
  const scene: any = {
    add: { graphics: () => art, zone: vi.fn((x: number) => { zone.x = x; return zone; }) },
    physics: { add: { existing: vi.fn(), collider: vi.fn(() => collider) } },
  };
  const body: any = {
    enable: true, center: { x: 2600 }, top: 680, bottom: 720, left: 2589, right: 2611,
    blocked: { down: true }, touching: { down: false }, velocity: { y: 0 },
  };
  const player: any = { x: 2600, body, setX: vi.fn() };
  const note = vi.fn();
  const runtime = SandstoneDrum.create(scene, levelId, player, note);
  return { runtime, player, body, zone, collider, art, note };
}

describe('the rolling sandstone drum', () => {
  it('only exists in 12-3 and rolls once into its socket', () => {
    expect(fixture(68).runtime).toBeUndefined();
    const start = sandstoneDrumPose(-1);
    const mid = sandstoneDrumPose(SANDSTONE_DRUM.durationMs / 2);
    const end = sandstoneDrumPose(SANDSTONE_DRUM.durationMs);
    expect(start).toMatchObject({ x: 2870, top: 672, angle: 0, locked: false });
    expect(mid.x).toBe(3040);
    expect(mid.angle).toBeCloseTo((mid.x - start.x) / SANDSTONE_DRUM.radius);
    expect(end).toMatchObject({ x: 3210, top: 672, locked: true });
    expect(sandstoneDrumPose(100000)).toEqual(end);
  });

  it('waits for the player, moves a one-way surface and signals the lock only once', () => {
    const { runtime, body, zone, note } = fixture();
    expect(zone.body.checkCollision).toEqual({ up: true, down: false, left: false, right: false });
    runtime!.update(1000);
    expect(zone.x).toBe(2870);
    expect(note).not.toHaveBeenCalled();
    body.center.x = 2700;
    runtime!.update(16);
    expect(note).toHaveBeenCalledWith(0);
    runtime!.update(1150);
    expect(zone.x).toBe(3040);
    expect(zone.body.updateFromGameObject).toHaveBeenCalledOnce();
    runtime!.update(1150);
    runtime!.update(1000);
    expect(zone.x).toBe(3210);
    expect(note.mock.calls).toEqual([[0], [1]]);
  });

  it('carries grounded riders without changing a jump or pulling in a passing player', () => {
    const { runtime, body, player, note } = fixture();
    body.center.x = 2870;
    body.left = 2859;
    body.right = 2881;
    body.bottom = 672;
    runtime!.update(0);
    runtime!.update(1150);
    expect(player.setX).toHaveBeenCalledWith(2770);
    expect(note.mock.calls).toEqual([[0], [2]]);
    body.velocity.y = -900;
    runtime!.update(500);
    expect(player.setX).toHaveBeenCalledOnce();
    expect(body.velocity.y).toBe(-900);
  });

  it('keeps the entire rolling path above the fixed floor and leaves the side step reachable', () => {
    const level = ALL_LEVELS[68];
    for (let ms = 0; ms <= SANDSTONE_DRUM.durationMs; ms += 20) {
      const { x, top } = sandstoneDrumPose(ms);
      const half = SANDSTONE_DRUM.radius;
      const floor = level.platforms.find(p => p.x - p.w / 2 <= x - half &&
        p.x + p.w / 2 >= x + half && p.y - p.h / 2 === SANDSTONE_DRUM.floor);
      expect(floor, `floor at ${x}`).toBeDefined();
      const obstructions = level.platforms.filter(p =>
        p.x + p.w / 2 > x - half && p.x - p.w / 2 < x + half &&
        p.y + p.h / 2 > top && p.y - p.h / 2 < SANDSTONE_DRUM.floor &&
        p !== floor,
      );
      expect(obstructions, `clearance at ${x}`).toEqual([]);
    }
    const side = level.platforms.find(p => p.x === 3500 && p.y - p.h / 2 === 628);
    expect(side).toBeDefined();
    // At 300 px/s, 900 px/s launch and g=2000, the descending crossing
    // at a 44px rise is more than far enough to reach the side step.
    const rise = sandstoneDrumPose(0).top - (side!.y - side!.h / 2);
    const flight = (900 + Math.sqrt(900 ** 2 - 2 * 2000 * rise)) / 2000;
    expect(flight * 300).toBeGreaterThan(side!.x - side!.w / 2 - SANDSTONE_DRUM.endX);
  });

  it('lets the rider jump through the circular lift above the drum', () => {
    const lift = ALL_LEVELS[68].movingPlatforms?.find(p => p.moveType === 'circular');
    expect(lift?.oneWay).toBe(true);
  });

  it('does not advance while the player is disabled and releases resources once', () => {
    const { runtime, body, zone, collider, art, note } = fixture();
    body.enable = false;
    body.center.x = 2700;
    runtime!.update(5000);
    expect(note).not.toHaveBeenCalled();
    runtime!.destroy();
    runtime!.destroy();
    runtime!.update(5000);
    expect(zone.destroy).toHaveBeenCalledOnce();
    expect(collider.destroy).toHaveBeenCalledOnce();
    expect(art.destroy).toHaveBeenCalledOnce();
  });

  it('caches the resting drum, restores it after culling and redraws only while moving or dusty', () => {
    const { runtime, body, art } = fixture();
    body.center.x = 2700;
    // Repeated frames before the trigger reuse the constructor's drawing.
    body.center.x = 2500;
    runtime!.update(16);
    runtime!.update(16);
    expect(art.clear).toHaveBeenCalledTimes(1);

    body.center.x = 2700;
    runtime!.update(16);
    runtime!.update(1150);
    expect(art.clear).toHaveBeenCalledTimes(3);
    body.center.x = 6000;
    runtime!.update(1150);
    runtime!.update(350);
    expect(art.setVisible).toHaveBeenLastCalledWith(false);
    expect(art.clear).toHaveBeenCalledTimes(3);

    // The dust age continued off screen. Re-entry draws the current half-faded dust.
    body.center.x = 3210;
    runtime!.update(0);
    expect(art.setVisible).toHaveBeenLastCalledWith(true);
    expect(art.clear).toHaveBeenCalledTimes(4);
    expect(art.fillStyle).toHaveBeenCalledWith(0xe4b77a, expect.closeTo(0.35));
    runtime!.update(350);
    const settledDraws = art.clear.mock.calls.length;
    runtime!.update(16);
    runtime!.update(5000);
    expect(art.clear).toHaveBeenCalledTimes(settledDraws);
    expect(art.fillCircle).toHaveBeenCalledWith(3210, 704, 32);
  });
});
