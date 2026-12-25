import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { FOREST_ACORN, forestAcornPose } from '../src/data/levels/earlyScenes';
import { branchMotion, middleLanding, MiddleDirection, MIDDLE_DIRECTION_IDS } from '../src/engine/MiddleDirection';
import { FOREST_HOLLOW_TRUNK } from '../src/data/levels/middleRoutes';

function fixture(id: number) {
  const level = ALL_LEVELS[id - 1];
  const event = level.stageEvents![0];
  const x = event.trigger.x + event.trigger.w / 2;
  const y = event.trigger.y + event.trigger.h;
  const body: any = {
    enable: true, blocked: { down: false }, touching: { down: false },
    left: x - 10, right: x + 10, top: y - 40, bottom: y - 2, center: { x, y: y - 20 },
  };
  const art: any = {};
  for (const method of ['setPosition', 'setDepth', 'clear', 'fillStyle', 'fillCircle', 'fillEllipse',
    'fillTriangle', 'fillRoundedRect', 'fillRect', 'lineStyle', 'lineBetween', 'strokeEllipse',
    'strokeCircle', 'beginPath', 'moveTo', 'lineTo', 'strokePath']) art[method] = vi.fn().mockReturnThis();
  art.destroy = vi.fn();
  const zones: any[] = [];
  const colliders: any[] = [];
  const scene: any = {
    add: {
      graphics: () => art,
      zone: () => {
        const zone = { body: { enable: true, checkCollision: {} }, destroy: vi.fn() };
        zones.push(zone);
        return zone;
      },
    },
    physics: { add: {
      existing: vi.fn(),
      collider: () => {
        const collider = { world: {}, destroy: vi.fn() };
        colliders.push(collider);
        return collider;
      },
    } },
  };
  const enemies: any[] = [];
  const note = vi.fn(), hit = vi.fn(), reward = vi.fn();
  const runtime = new MiddleDirection(scene, { body } as any, level,
    { getChildren: () => enemies } as any, note, hit, reward);
  return { runtime, body, x, y, event, art, zones, colliders, enemies, note, hit, reward };
}

describe('Middle world direction', () => {
  it('covers the remaining middle levels alongside the six dedicated scenes', () => {
    const ids = [...MIDDLE_DIRECTION_IDS, 32, 38, 44, 50, 55, 58].sort((a, b) => a - b);
    expect(ids).toEqual(Array.from({ length: 30 }, (_, i) => i + 31));
    for (const id of MIDDLE_DIRECTION_IDS) expect(ALL_LEVELS[id - 1].stageEvents?.length, `L${id}`).toBe(1);
  });

  it('rolls the acorn into a real landing after the trigger and releases its collider', () => {
    const { runtime, body, x, y, event, zones, colliders, art, note } = fixture(31);
    expect(zones[0].body.enable).toBe(false);
    runtime.update(16);
    expect(note.mock.calls).toEqual([[0]]);
    runtime.update(1499);
    expect(zones[0].body.enable).toBe(false);
    runtime.update(1);
    expect(zones[0].body.enable).toBe(true);
    Object.assign(body, { left: x + 25, right: x + 45, bottom: y - 34, blocked: { down: true } });
    body.center.x = x + 35;
    runtime.update(16);
    runtime.update(16);
    expect(note.mock.calls).toEqual([[0], [2]]);
    expect(middleLanding(body, event.targets[0])).toBe(false);
    runtime.destroy();
    runtime.destroy();
    expect(zones[0].destroy).toHaveBeenCalledOnce();
    expect(colliders[0].destroy).toHaveBeenCalledOnce();
    expect(art.destroy).toHaveBeenCalledOnce();
  });

  it('drops a leading acorn onto the forest path and rolls it toward the first fork', () => {
    expect(forestAcornPose(0)).toMatchObject({ x: FOREST_ACORN.x, y: FOREST_ACORN.startY, landed: false });
    expect(forestAcornPose(FOREST_ACORN.fallMs)).toMatchObject({
      x: FOREST_ACORN.x, y: FOREST_ACORN.landingY, landed: true,
    });
    expect(forestAcornPose(FOREST_ACORN.fallMs + 900).x).toBeGreaterThan(FOREST_ACORN.x);
    const crossing = FOREST_ACORN.fallMs + (1050 - FOREST_ACORN.x) * 1000 / FOREST_ACORN.rollSpeed;
    expect(forestAcornPose(crossing).y).toBeLessThan(FOREST_ACORN.landingY - 90);
    expect(forestAcornPose(8000)).toEqual(forestAcornPose(9000));

    const { runtime, body, art, x, y } = fixture(31);
    body.center.x = FOREST_ACORN.x;
    Object.assign(body, { left: FOREST_ACORN.x - 12, right: FOREST_ACORN.x + 12,
      top: FOREST_ACORN.startY - 30, bottom: FOREST_ACORN.startY + 2 });
    runtime.update(16);
    const pose = forestAcornPose(16);
    expect(art.fillCircle).toHaveBeenCalledWith(FOREST_ACORN.x - x, pose.y - y, 17);
    runtime.destroy();
  });

  it('warns before a branch falls and hits only once per cycle', () => {
    expect(branchMotion(899)).toMatchObject({ warning: true, fall: 0 });
    expect(branchMotion(1110)).toMatchObject({ warning: false, fall: 0.25 });
    expect(branchMotion(1800).visible).toBe(false);
    expect(branchMotion(3100).warning).toBe(true);
    const { runtime, body, x, y, hit } = fixture(36);
    body.center.x = x + 120;
    Object.assign(body, { left: x + 110, right: x + 130, top: y - 160, bottom: y - 135 });
    runtime.update(16);
    runtime.update(900);
    expect(hit).not.toHaveBeenCalled();
    runtime.update(210);
    runtime.update(5);
    expect(hit).toHaveBeenCalledOnce();
  });

  it('rewards a moving shell at the hollow trunk once', () => {
    const { runtime, enemies, reward } = fixture(35);
    const { x, top } = FOREST_HOLLOW_TRUNK;
    const data: Record<string, unknown> = { state: 'shell_idle' };
    const shell: any = { active: true, x, y: top - 20, body: { enable: true, velocity: { x: 400 } },
      getData: (key: string) => data[key], setData(key: string, value: unknown) { data[key] = value; return this; },
      setVelocity: vi.fn() };
    enemies.push(shell);
    runtime.update(16);
    expect(reward).not.toHaveBeenCalled();
    data.state = 'shell_moving';
    shell.y = top - 200;
    runtime.update(16);
    expect(reward).not.toHaveBeenCalled();
    shell.y = top - 20;
    runtime.update(16);
    runtime.update(16);
    expect(reward).toHaveBeenCalledOnce();
    expect(data.state).toBe('shell_idle');
    expect(shell.setVelocity).toHaveBeenCalledWith(0, 0);
    expect(ALL_LEVELS[34].enemies.some(e => e.type === 'snail' && e.x === 3900)).toBe(true);
    expect(ALL_LEVELS[34].platforms.some(p => Math.abs(p.x - x) <= p.w / 2 &&
      p.y - p.h / 2 === top)).toBe(true);
  });

  it('sounds actual landings and draws each themed scene', () => {
    for (const id of MIDDLE_DIRECTION_IDS) {
      const { runtime, body, event, note, art } = fixture(id);
      runtime.update(16);
      expect(art.clear).toHaveBeenCalled();
      const target = event.targets[0];
      Object.assign(body, {
        left: target.x - 8, right: target.x + 8, bottom: target.y - target.h / 2,
        blocked: { down: false }, touching: { down: false },
      });
      body.center.x = target.x;
      runtime.update(16);
      expect(note.mock.calls, `L${id} in air`).toEqual([[0]]);
      body.touching.down = true;
      runtime.update(16);
      runtime.update(16);
      expect(note.mock.calls, `L${id} landing`).toEqual([[0], [1]]);
      runtime.destroy();
    }
  });
});
