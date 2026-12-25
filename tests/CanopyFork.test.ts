import { expect, it, vi } from 'vitest';
import { CanopyFork } from '../src/engine/CanopyFork';
import { ALL_LEVELS } from '../src/data/levels';

it('opens the canopy at the upper fork and keeps the landing visible after takeoff', () => {
  const graphics = {
    setDepth: vi.fn().mockReturnThis(), clear: vi.fn().mockReturnThis(),
    lineStyle: vi.fn().mockReturnThis(), beginPath: vi.fn().mockReturnThis(),
    moveTo: vi.fn().mockReturnThis(), lineTo: vi.fn().mockReturnThis(),
    strokePath: vi.fn().mockReturnThis(), fillStyle: vi.fn().mockReturnThis(),
    fillEllipse: vi.fn().mockReturnThis(), fillCircle: vi.fn().mockReturnThis(), destroy: vi.fn(),
  };
  const body = { enable: true, blocked: { down: true }, touching: { down: false }, center: { x: 1290 }, bottom: 800 };
  const trunk = { ...graphics, destroy: vi.fn() };
  const create = vi.fn().mockReturnValueOnce(trunk).mockReturnValue(graphics);
  const fork = new CanopyFork({ add: { graphics: create } } as any, { body } as any);
  expect(graphics.fillEllipse).toHaveBeenCalledWith(1080, 741, 17, 7);
  expect(graphics.fillEllipse).toHaveBeenCalledWith(1548, 475, 88, 12);
  expect(graphics.fillCircle).toHaveBeenCalledTimes(5);
  fork.update(250);
  expect(graphics.fillCircle).toHaveBeenCalledTimes(5);

  body.bottom = 430;
  body.blocked.down = false;
  fork.update(100);
  expect(graphics.fillCircle).toHaveBeenCalledTimes(5);

  body.blocked.down = true;
  fork.update(250);
  expect(graphics.lineTo.mock.calls.filter(([x]) => x === 1453).at(-1)?.[1]).toBeGreaterThan(448);
  expect(graphics.fillCircle).toHaveBeenCalledTimes(10);

  body.blocked.down = false;
  fork.update(500);
  expect(graphics.lineTo.mock.calls.filter(([x]) => x === 1453).at(-1)?.[1]).toBe(439);
  expect(graphics.fillCircle).toHaveBeenCalledTimes(15);
  fork.destroy();
  expect(graphics.destroy).toHaveBeenCalledOnce();
  expect(trunk.destroy).toHaveBeenCalledOnce();
});

it('places the branch and its lit landing on the existing canopy route', () => {
  const level = ALL_LEVELS[31];
  expect(level.platforms.some(p => p.x + p.w / 2 === 1450 && p.y - p.h / 2 === 430)).toBe(true);
  expect(level.platforms.some(p => Math.abs(p.x - 1548) < p.w / 2 && p.y - p.h / 2 === 480)).toBe(true);
});

it('answers each low landing with a pair of notes on game time', () => {
  const graphics = new Proxy({}, { get: () => () => graphics });
  const body = { enable: true, blocked: { down: true }, touching: { down: false }, center: { x: 1510 }, bottom: 720 };
  const note = vi.fn();
  const fork = new CanopyFork({ add: { graphics: () => graphics } } as any, { body } as any, note);
  fork.update(16);
  fork.update(114);
  expect(note.mock.calls).toEqual([[1]]);
  fork.update(1);
  fork.update(300);
  expect(note.mock.calls).toEqual([[1], [0]]);
  body.blocked.down = false;
  fork.update(16);
  body.blocked.down = true;
  body.bottom = 480;
  fork.update(16);
  expect(note).toHaveBeenCalledTimes(2);
  fork.destroy();
});
