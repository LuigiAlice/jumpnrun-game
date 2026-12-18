import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { middleLandmarkPoses, MiddleMovingLandmarks } from '../src/engine/MiddleMovingLandmarks';

function fixture(levelId: number) {
  const zones: any[] = [];
  const colliders: any[] = [];
  const art: any = {};
  for (const method of [
    'setDepth', 'clear', 'lineStyle', 'lineBetween', 'fillStyle', 'fillEllipse',
    'fillCircle', 'strokeEllipse', 'fillRoundedRect', 'strokeCircle', 'fillTriangle', 'destroy',
  ]) art[method] = vi.fn().mockReturnThis();
  const scene: any = {
    add: {
      graphics: () => art,
      zone: (x: number, y: number, width: number, height: number) => {
        const zone: any = { x, y, width, height, destroy: vi.fn() };
        zone.setPosition = vi.fn((nextX: number, nextY: number) => {
          zone.x = nextX;
          zone.y = nextY;
        });
        zone.body = { enable: true, checkCollision: { up: true, down: true, left: true, right: true },
          updateFromGameObject: vi.fn() };
        zones.push(zone);
        return zone;
      },
    },
    physics: { add: { existing: vi.fn(), collider: () => {
      const collider = { world: {}, destroy: vi.fn() };
      colliders.push(collider);
      return collider;
    } } },
  };
  const body: any = { enable: true, center: { x: 3920 }, left: 3906, right: 3934,
    bottom: 470, blocked: { down: true }, touching: { down: false }, velocity: { y: 0 } };
  const player: any = { x: 3920, y: 440, body };
  player.setPosition = vi.fn((x: number, y: number) => {
    const dx = x - player.x, dy = y - player.y;
    player.x = x;
    player.y = y;
    body.center.x += dx;
    body.left += dx;
    body.right += dx;
    body.bottom += dy;
  });
  const note = vi.fn();
  const runtime = MiddleMovingLandmarks.create(scene, levelId, player, note);
  return { runtime, player, body, note, zones, colliders, art };
}

describe('moving landmarks', () => {
  it('only adds landings to the three intended levels', () => {
    expect(fixture(44).runtime).toBeUndefined();
    expect(middleLandmarkPoses(45, 0, -1)).toHaveLength(1);
    expect(middleLandmarkPoses(52, 0, -1)).toHaveLength(2);
    expect(middleLandmarkPoses(56, 0, -1)).toHaveLength(2);
    expect(middleLandmarkPoses(90, 0, -1)).toEqual([]);
  });

  it('drops the coconut before making the floating shell landable', () => {
    const { runtime, body, zones, note } = fixture(45);
    expect(zones[0].body.enable).toBe(false);
    body.center.x = 2800;
    runtime!.update(16);
    expect(note.mock.calls).toEqual([[0]]);
    runtime!.update(410);
    expect(zones[0].body.enable).toBe(false);
    expect(zones[0].y).toBe(397);
    runtime!.update(410);
    expect(zones[0].body.enable).toBe(true);
    expect(zones[0].y).toBe(517);
    expect(note.mock.calls).toEqual([[0], [1]]);
    runtime!.update(260);
    expect(zones[0].y).toBeCloseTo(501);
  });

  it('moves the cage and counterweight in opposite directions and carries only grounded riders', () => {
    const { runtime, player, body, zones, note } = fixture(52);
    for (const zone of zones) {
      expect(zone.body.checkCollision).toEqual({ up: true, down: false, left: false, right: false });
    }
    runtime!.update(1000);
    expect(zones[0].y).toBeGreaterThan(476);
    expect(zones[0].y + zones[1].y).toBeCloseTo(1072);
    expect(zones[0].body.updateFromGameObject).toHaveBeenCalledOnce();
    expect(player.setPosition).toHaveBeenCalledOnce();
    expect(body.velocity.y).toBe(0);
    expect(note).toHaveBeenCalledWith(2);
    body.velocity.y = -900;
    runtime!.update(1000);
    expect(player.setPosition).toHaveBeenCalledOnce();
    expect(body.velocity.y).toBe(-900);
  });

  it('moves the rafts past each other at different heights on game time', () => {
    const start = middleLandmarkPoses(56, 0, -1);
    const later = middleLandmarkPoses(56, Math.PI / 0.75 * 500, -1);
    expect(start.map(p => p.x)).toEqual([10000, 10000]);
    expect(later[0].x).toBeGreaterThan(start[0].x);
    expect(later[1].x).toBeLessThan(start[1].x);
    expect(later[1].top - later[0].top).toBeGreaterThan(15);
  });

  it('reuses landing poses while advancing their positions', () => {
    const { runtime } = fixture(56);
    const landings = (runtime as any).landings;
    const poses = landings.map((landing: any) => landing.pose);
    runtime!.update(1000);
    expect(landings[0].pose).toBe(poses[0]);
    expect(landings[1].pose).toBe(poses[1]);
    expect(poses[0].x).toBeCloseTo(middleLandmarkPoses(56, 1000, -1)[0].x);
    expect(poses[1].x).toBeCloseTo(middleLandmarkPoses(56, 1000, -1)[1].x);
  });

  it('keeps every moving landing clear of authored fixed terrain throughout its cycle', () => {
    for (const id of [45, 52, 56]) {
      const level = ALL_LEVELS[id - 1];
      for (let ms = 0; ms <= 12000; ms += 80) {
        for (const pose of middleLandmarkPoses(id, ms, ms)) {
          if (!pose.active) continue;
          const overlaps = level.platforms.filter(p =>
            pose.x + pose.width / 2 > p.x - p.w / 2 &&
            pose.x - pose.width / 2 < p.x + p.w / 2 &&
            pose.top + 12 > p.y - p.h / 2 && pose.top < p.y + p.h / 2,
          );
          expect(overlaps, `L${id}, ${ms}ms, ${pose.kind}`).toEqual([]);
        }
      }
    }
  });

  it('does not advance paused actors and frees all resources exactly once', () => {
    const { runtime, body, zones, colliders, art, note } = fixture(56);
    body.enable = false;
    runtime!.update(3000);
    expect(zones[0].setPosition).not.toHaveBeenCalled();
    expect(note).not.toHaveBeenCalled();
    runtime!.destroy();
    runtime!.destroy();
    runtime!.update(1000);
    expect(zones.every(z => z.destroy.mock.calls.length === 1)).toBe(true);
    expect(colliders.every(c => c.destroy.mock.calls.length === 1)).toBe(true);
    expect(art.destroy).toHaveBeenCalledOnce();
  });
});
