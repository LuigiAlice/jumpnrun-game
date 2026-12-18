import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import {
  advanceCastleBloom, CASTLE_BLOOM, CASTLE_BOWLING, CastleBloomAftermath, CastleShellBowling, crossedCastlePins,
} from '../src/engine/CastleFinds';

function graphics() {
  const methods = new Set(['clear', 'setDepth', 'fillStyle', 'lineStyle', 'fillRoundedRect', 'fillTriangle',
    'fillCircle', 'fillEllipse', 'lineBetween', 'strokeEllipse', 'destroy']);
  const result = new Proxy({}, {
    get: (_target, key) => methods.has(String(key)) ? () => result : undefined,
  });
  return result;
}

describe('castle discoveries', () => {
  it('places the optional gallery above a permanent floor with room for both player sizes', () => {
    const level = ALL_LEVELS[88];
    const { left, right, top, shellStart, pins } = CASTLE_BOWLING;
    expect(level.platforms.some(p => !p.crumble && !p.conveyor &&
      p.x - p.w / 2 <= left && p.x + p.w / 2 >= right &&
      p.y - p.h / 2 >= top + 70 && p.y - p.h / 2 <= top + 90)).toBe(true);
    expect(level.platforms.filter(p => p.x + p.w / 2 > left && p.x - p.w / 2 < right &&
      p.y - p.h / 2 < top && p.y + p.h / 2 > top - 48)).toEqual([]);
    expect(shellStart).toBeGreaterThan(left);
    expect(pins.every((x, i) => x > shellStart && x < right && (!i || x > pins[i - 1]))).toBe(true);
  });

  it('sweeps fast moving shells across every pin and ignores leftward movement', () => {
    expect(crossedCastlePins(9440, 9740)).toEqual([0, 1, 2]);
    expect(crossedCastlePins(9740, 9440)).toEqual([]);
    expect(crossedCastlePins(9600, 9640)).toEqual([0]);
  });

  it('places the post-boss light on the open arena floor', () => {
    const level = ALL_LEVELS[89];
    const { x, floor, radius } = CASTLE_BLOOM;
    expect(level.platforms.some(p => !p.crumble && !p.conveyor &&
      p.x - p.w / 2 <= x - radius - 12 && p.x + p.w / 2 >= x + radius + 12 &&
      Math.abs(p.y - p.h / 2 - floor) < 1)).toBe(true);
    expect(level.platforms.filter(p => p.x + p.w / 2 > x - radius - 12 &&
      p.x - p.w / 2 < x + radius + 12 && p.y - p.h / 2 < floor - 1 &&
      p.y + p.h / 2 > floor - 48)).toEqual([]);
  });

  it('kicks the physical shell from the side and pays once after the pins fall', () => {
    const body = { enable: true, velocity: { x: 0 }, setAllowGravity: vi.fn().mockReturnThis(),
      setSize: vi.fn().mockReturnThis(), setOffset: vi.fn().mockReturnThis(),
      reset: vi.fn().mockReturnThis() };
    const shell = { x: 9440, body, setVelocityX: vi.fn((v: number) => { body.velocity.x = v; }),
      setVelocity: vi.fn(), destroy: vi.fn() };
    const player = { x: 9430, body: { enable: true, velocity: { x: 300 } } };
    const zone = { body: { checkCollision: { left: true, right: true, down: true } }, destroy: vi.fn() };
    const collider = { world: {}, destroy: vi.fn() };
    let kick: () => void = () => {};
    const scene = {
      add: { graphics, zone: () => zone },
      physics: { add: { existing: vi.fn(), sprite: () => shell, collider: () => collider,
        overlap: (_a: unknown, _b: unknown, callback: () => void) => { kick = callback; return collider; } } },
    };
    const reward = vi.fn();
    const bowling = new CastleShellBowling(scene as never, player as never, vi.fn(), reward);
    expect(zone.body.checkCollision).toEqual({ left: false, right: false, down: false });
    kick();
    expect(shell.setVelocityX).toHaveBeenCalledWith(400);
    shell.x = 9740;
    bowling.update(750);
    bowling.update(16);
    expect(reward).toHaveBeenCalledTimes(1);
    bowling.destroy();
    bowling.destroy();
    expect(shell.destroy).toHaveBeenCalledTimes(1);
  });

  it('requires a grounded pause after the boss and plays the four notes once', () => {
    const body = { enable: true, center: { x: CASTLE_BLOOM.x }, bottom: CASTLE_BLOOM.floor,
      velocity: { x: 0 }, blocked: { down: true }, touching: { down: false } };
    const note = vi.fn();
    let won = false;
    const bloom = new CastleBloomAftermath(graphics() as never, { body } as never, () => won, note);
    bloom.update(2000);
    expect(note).not.toHaveBeenCalled();
    won = true;
    bloom.update(400);
    body.velocity.x = 300;
    bloom.update(400);
    body.velocity.x = 0;
    bloom.update(599);
    expect(note).not.toHaveBeenCalled();
    bloom.update(1);
    bloom.update(720);
    bloom.update(2000);
    expect(note.mock.calls.map(([n]) => n)).toEqual([0, 1, 2, 3]);
    bloom.destroy();
  });

  it('continues a started phrase after leaving the light and ignores negative delta', () => {
    let state = advanceCastleBloom({ held: 0, playing: false, elapsed: 0, notes: 0 }, 600, true);
    expect(state.played).toEqual([0]);
    state = advanceCastleBloom(state, -100, false);
    expect(state.played).toEqual([]);
    state = advanceCastleBloom(state, 720, false);
    expect(state.played).toEqual([1, 2, 3]);
    expect(state.playing).toBe(false);
  });
});
