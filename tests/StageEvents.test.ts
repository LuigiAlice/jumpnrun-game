import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { StageEvents } from '../src/engine/StageEvents';

describe('authored stage events', () => {
  it('adds one optional contact action to each stage through the final castle approach', () => {
    for (const level of ALL_LEVELS.filter(level => level.id >= 61 && level.id <= 89)) {
      expect(level.stageEvents, `level ${level.id}`).toHaveLength(1);
      const event = level.stageEvents![0];
      expect(['raise', 'shift', 'drop']).toContain(event.action);
      expect(event.targets.length).toBeGreaterThan(0);
      expect(event.targets[0].w).toBeGreaterThan(0);
      expect(event.targets[0].h).toBeGreaterThan(0);
      expect(event.distance).toBeGreaterThan(0);
      for (const target of event.targets) {
        expect(target.x - target.w / 2).toBeGreaterThanOrEqual(0);
        expect(target.x + target.w / 2).toBeLessThanOrEqual(level.width);
        expect(target.y).toBeGreaterThan(0);
      }
      expect(level.platforms.some(platform =>
        event.trigger.x >= platform.x - platform.w / 2 - 30 &&
        event.trigger.x <= platform.x + platform.w / 2 + 30,
      )).toBe(true);
    }
  });

  it('leaves the boss arena interaction list empty', () => {
    expect(ALL_LEVELS.find(level => level.id === 90)?.stageEvents).toBeUndefined();
  });

  it('moves newly collidable platforms into the authored route after player contact', () => {
    const tweens: any[] = [];
    let activate = () => {};
    let land = () => {};
    const platform: any = {
      x: 200, y: 300, body: {
        checkCollision: {}, setSize: vi.fn(), updateFromGameObject: vi.fn(),
      },
      setDepth: vi.fn().mockReturnThis(), setPosition(x: number, y: number) { this.x = x; this.y = y; return this; },
      destroy: vi.fn(),
    };
    const marker = { setStrokeStyle: vi.fn().mockReturnThis(), setDepth: vi.fn().mockReturnThis(), setFillStyle: vi.fn(), setVisible: vi.fn().mockReturnThis(), destroy: vi.fn() };
    const sensor = { destroy: vi.fn() };
    const collider = { active: true, world: null };
    const scene: any = {
      add: { zone: () => sensor, circle: () => marker, tileSprite: () => platform },
      physics: { add: {
        existing: vi.fn(),
        overlap: vi.fn((_player, _sensor, callback) => { activate = callback; return collider; }),
        collider: vi.fn((_player, _platform, callback) => { land = callback; return collider; }),
      } },
      tweens: { add: (config: any) => tweens.push(config), killTweensOf: vi.fn() },
    };
    const level = {
      stageEvents: [{ trigger: { x: 10, y: 20, w: 30, h: 40 }, targets: [{ x: 200, y: 300, w: 100, h: 20, type: 'stone' }], action: 'raise', distance: 120 }],
    } as any;
    const player = { body: { touching: { down: false } } } as any;
    const reward = vi.fn();
    const events = new StageEvents(scene, player, level, () => 'stone', reward);
    expect(platform.y).toBe(420);
    expect(platform.body.checkCollision).toEqual({ down: false, left: false, right: false });
    activate();
    activate();
    expect(tweens).toHaveLength(1);
    expect(tweens[0].y).toBe(300);
    expect(platform.body.enable).toBe(false);
    tweens[0].onComplete();
    expect(platform.body.enable).toBe(true);
    expect(platform.body.updateFromGameObject).toHaveBeenCalled();
    land();
    expect(reward).not.toHaveBeenCalled();
    player.body.touching.down = true;
    land();
    land();
    expect(reward.mock.calls).toEqual([[200, 290]]);
    events.destroy();
    expect(sensor.destroy).toHaveBeenCalledOnce();
    expect(platform.destroy).toHaveBeenCalledOnce();
  });
});
