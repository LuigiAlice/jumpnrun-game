import { describe, expect, it, vi } from 'vitest';
import { BLOOM_WIDTH, BloomTrail } from '../src/engine/BloomTrail';
import { getLevel } from '../src/data/levels';

const level = getLevel(0);
const data = level.bloomTrail!;

function fixture() {
  const nodes: ReturnType<typeof node>[] = [];
  function node() {
    const view = {
      setPosition: vi.fn().mockReturnThis(), setDepth: vi.fn().mockReturnThis(),
      fillStyle: vi.fn().mockReturnThis(), fillEllipse: vi.fn().mockReturnThis(),
      fillTriangle: vi.fn().mockReturnThis(), lineStyle: vi.fn().mockReturnThis(),
      beginPath: vi.fn().mockReturnThis(), lineTo: vi.fn().mockReturnThis(),
      moveTo: vi.fn().mockReturnThis(), strokePath: vi.fn().mockReturnThis(),
      setAngle: vi.fn().mockReturnThis(), setY: vi.fn().mockReturnThis(),
      setOrigin: vi.fn().mockReturnThis(), setScale: vi.fn().mockReturnThis(),
      setVisible: vi.fn().mockReturnThis(), setAlpha: vi.fn().mockReturnThis(), destroy: vi.fn(),
      body: { checkCollision: { left: true, right: true, up: true, down: true } },
    };
    return view;
  }
  const create = () => { const view = node(); nodes.push(view); return view; };
  const landings: { callback: () => void; destroy: ReturnType<typeof vi.fn>; world: {} | null }[] = [];
  const zone = vi.fn(create);
  const scene = {
    add: { graphics: create, zone, text: create },
    physics: { add: { existing: vi.fn(), collider: (_a: unknown, _b: unknown, callback: () => void) => {
      const collider = { callback, world: {}, destroy: vi.fn() };
      landings.push(collider);
      return collider;
    } } },
  };
  const body = { enable: true, left: 50, right: 74, top: 480, bottom: 528, touching: { down: false } };
  const reward = vi.fn(), sound = vi.fn();
  const trail = new BloomTrail(scene as any, { body } as any, data, reward, sound);
  return { nodes, body, zone, landings, reward, sound, trail };
}

describe('Bloom trail', () => {
  it('keeps the whole bonus climb above safe ground and reachable with ordinary jumps', () => {
    const gravity = 2000, walkSpeed = 300, jumpSpeed = 900;
    let previous = { x: data.bud.x, y: 530 };
    for (const flower of data.flowers) {
      const flightTime = (jumpSpeed + Math.sqrt(jumpSpeed ** 2 - 2 * gravity * (previous.y - flower.y))) / gravity;
      expect(Math.abs(flower.x - previous.x)).toBeLessThan(walkSpeed * flightTime);
      expect(level.platforms.some(p => p.type === 'grass' && p.y - p.h / 2 === 530 &&
        previous.x >= p.x - p.w / 2 && flower.x <= p.x + p.w / 2)).toBe(true);
      previous = flower;
    }
  });

  it('unfolds one one-way flower per landing and pays the final reward exactly once', () => {
    const f = fixture();
    f.trail.update(1000);
    expect(f.zone).not.toHaveBeenCalled();
    Object.assign(f.body, { left: data.bud.x - 10, right: data.bud.x + 10 });
    f.trail.update(16);
    expect(f.nodes[0].setVisible).toHaveBeenCalledWith(false);
    for (const [index, point] of data.flowers.entries()) {
      expect(f.zone).toHaveBeenCalledTimes(index + 1);
      expect(f.zone).toHaveBeenLastCalledWith(point.x, point.y + 6, BLOOM_WIDTH, 12);
      const surface = f.zone.mock.results[index].value;
      expect(surface.body.checkCollision).toEqual({ up: true, left: false, right: false, down: false });
      f.body.touching.down = false;
      f.landings[index].callback();
      expect(f.sound.mock.calls).toHaveLength(index + 1);
      f.body.touching.down = true;
      f.landings[index].callback();
      f.landings[index].callback();
    }
    f.trail.update(1500);
    expect(f.sound.mock.calls).toEqual([[0], [1], [2], [3]]);
    expect(f.reward).toHaveBeenCalledTimes(1);
    f.landings[0].world = null;
    f.trail.destroy();
    f.trail.destroy();
    expect(f.landings[0].destroy).not.toHaveBeenCalled();
    for (const collider of f.landings.slice(1)) expect(collider.destroy).toHaveBeenCalledTimes(1);
    for (const view of f.nodes) expect(view.destroy).toHaveBeenCalledTimes(1);
  });
});

it('parts the grass on approach but waits for contact before growing a platform', () => {
  const { nodes, body, zone, trail } = fixture();
  const [, light, left, right] = nodes;
  trail.update(500);
  expect(left.setAngle).not.toHaveBeenCalled();
  Object.assign(body, { left: data.bud.x - 212, right: data.bud.x - 188 });
  trail.update(175);
  const mid = right.setAngle.mock.lastCall![0];
  expect(mid).toBeGreaterThan(0);
  expect(left.setAngle).toHaveBeenLastCalledWith(-mid);
  trail.update(175);
  expect(right.setAngle.mock.lastCall![0]).toBeGreaterThan(mid);
  expect(zone).not.toHaveBeenCalled();
  Object.assign(body, { left: data.bud.x - 12, right: data.bud.x + 12 });
  trail.update(16);
  expect(light.setVisible).toHaveBeenCalledWith(false);
  expect(zone).toHaveBeenCalledOnce();
});

it('keeps patrols off the grass below the flowers', () => {
  const floor = level.platforms.find(p => p.type === 'grass' && Math.abs(p.x - data.bud.x) < p.w / 2)!;
  expect(level.enemies.some(e => Math.abs(e.x - floor.x) < floor.w / 2)).toBe(false);
});
