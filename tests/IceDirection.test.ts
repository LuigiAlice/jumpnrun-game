import { expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { IceDirection } from '../src/engine/IceDirection';

function fixture(id: number) {
  const calls: string[] = [];
  const art = new Proxy({}, { get: (_, name) => () => { calls.push(String(name)); return art; } });
  const scene = { add: { graphics: () => art } };
  const body = { enable: true, blocked: { down: true }, center: { x: 0 }, bottom: 0, top: 0, left: 0, right: 0 };
  const note = vi.fn(), hit = vi.fn();
  const level = ALL_LEVELS[id - 1];
  const direction = new IceDirection(scene as any, { body } as any, level, {} as any, note, hit);
  function step(x: number, feet: number, dt = 16) {
    Object.assign(body, { center: { x }, left: x - 12, right: x + 12, bottom: feet, top: feet - 32 });
    direction.update(dt);
  }
  return { calls, note, hit, direction, level, step };
}

it('contrasts braking on the snow apron with the first ice run', () => {
  const f = fixture(19);
  f.step(1070, 560);
  f.step(1700, 560);
  f.step(1830, 560);
  expect(f.note.mock.calls).toEqual([[3], [0]]);
  expect(f.level.platforms.some(p => p.type === 'snow' && p.x === 2000 && p.y - p.h / 2 === 560)).toBe(true);
});

it('leaves a continuous recovery lane underneath the three islands', () => {
  const f = fixture(20);
  for (const [x, y] of [[3175, 520], [3355, 490], [3560, 535]]) {
    f.step(x, y);
    expect(f.level.platforms.some(p => p.type === 'ice' && Math.abs(p.x - x) < p.w / 2)).toBe(true);
    expect(f.level.platforms.some(p => p.x === x && p.y - p.h / 2 === y)).toBe(true);
  }
  expect(f.note).toHaveBeenCalledTimes(3);
});

it('shows the key above the passable lower gallery', () => {
  const f = fixture(21);
  f.step(2160, 600);
  expect(f.calls).toContain('strokeCircle');
  expect(f.level.keys![0].y).toBeLessThan(440);
  expect(f.level.platforms.some(p => p.x === 1900 && p.y - p.h / 2 === 600)).toBe(true);
});

it('retains fixed ice artwork until it leaves the scene', () => {
  const f = fixture(21);
  f.step(2160, 600);
  const drawn = f.calls.length;
  f.step(2200, 590);
  expect(f.calls).toHaveLength(drawn);
  f.step(3400, 590);
  expect(f.calls.slice(drawn)).toEqual(['clear']);
  f.step(2160, 600);
  expect(f.calls.length).toBeGreaterThan(drawn + 1);
});

it('answers each landing with one delayed echo pointing to the next ledge', () => {
  const f = fixture(22);
  f.step(1532, 710);
  f.step(1532, 710, 359);
  expect(f.note).toHaveBeenCalledOnce();
  f.step(1532, 710, 1);
  f.step(1532, 710, 500);
  expect(f.note.mock.calls).toEqual([[0], [1]]);
  expect(f.calls).toContain('lineTo');
});

it('opens the aurora above a snow hollow and releases the art on shutdown', () => {
  const f = fixture(23);
  f.step(4890, 410);
  expect(f.note).toHaveBeenCalledWith(3);
  expect(f.level.platforms.some(p => p.type === 'snow' && p.x === 5210)).toBe(true);
  f.direction.destroy();
  f.direction.destroy();
  expect(f.calls.filter(c => c === 'destroy')).toHaveLength(1);
});

it('warns before each icicle and lets a retreating player escape', () => {
  const f = fixture(24);
  f.step(1530, 640);
  f.step(1530, 640, 720);
  expect(f.hit).not.toHaveBeenCalled();
  f.step(1440, 640, 300);
  f.step(1530, 640, 50);
  expect(f.hit).not.toHaveBeenCalled();
  f.step(2510, 640);
  f.step(2510, 640, 1000);
  f.step(2510, 640, 20);
  expect(f.hit).toHaveBeenCalledOnce();
  expect(f.note.mock.calls).toEqual([[2], [0], [2], [0]]);
});
