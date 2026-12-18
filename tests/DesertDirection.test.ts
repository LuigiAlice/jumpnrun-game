import { expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { directDesert } from '../src/data/levels/desert';
import { DesertDirection } from '../src/engine/DesertDirection';

function fixture(id: number, x: number, bottom: number) {
  const level = ALL_LEVELS[id - 1];
  const destroy = vi.fn(), note = vi.fn(), dust = vi.fn();
  const graphics = new Proxy({ destroy }, {
    get: (target, key) => key === 'destroy' ? target.destroy : (...args: unknown[]) => {
      if (key === 'fillCircle') dust(...args);
      return graphics;
    },
  });
  const scene = { add: { graphics: () => graphics } };
  const body = { enable: true, blocked: { down: true }, touching: { down: false }, bottom, center: { x } };
  const enemy = { active: true, x, body: { ...body, velocity: { x: 80 } } };
  const coins = level.coins.map(c => ({ ...c, active: true }));
  const direction = new DesertDirection(scene as any, { x, body } as any, level,
    { getChildren: () => coins } as any, note, { getChildren: () => [enemy] } as any);
  return { direction, note, coins, enemy, destroy, dust, body };
}

it('keeps six desert routes deterministic and preserves their landmarks', () => {
  for (const level of ALL_LEVELS.slice(6, 12)) expect(directDesert(level)).toBe(level);
  expect(ALL_LEVELS[6].keys).toHaveLength(1);
  expect(ALL_LEVELS[6].doors).toHaveLength(1);
  expect(ALL_LEVELS[9].coinGoal).toBe(30);
  expect(ALL_LEVELS[10].enemies).toHaveLength(18);
  expect(ALL_LEVELS[11].goals).toHaveLength(2);
});

it.each([[7, 3760, 640], [8, 2290, 902], [9, 2680, 925], [12, 1230, 740]])(
  'sounds a desert landmark once on an actual landing in L%i', (id, x, top) => {
    const f = fixture(id, x, top);
    expect(ALL_LEVELS[id - 1].platforms.some(p => p.y - p.h / 2 === top && Math.abs(x - p.x) < p.w / 2)).toBe(true);
    f.body.blocked.down = false;
    f.direction.update(500);
    expect(f.note).not.toHaveBeenCalled();
    f.body.blocked.down = true;
    f.direction.update(500);
    f.direction.update(500);
    expect(f.note).toHaveBeenCalledTimes(1);
    f.direction.destroy();
    expect(f.destroy).toHaveBeenCalledTimes(1);
  });

it('can complete the two oasis loops in reverse order without red coins', () => {
  const f = fixture(10, 1910, 575);
  for (const side of [1, -1]) {
    const lap = f.coins.filter(c => side * (c.x - 1910) > 0 && Math.abs(c.x - 1910) <= 440);
    expect(lap).toHaveLength(11);
    lap.forEach(c => c.active = false);
    f.direction.update(16);
  }
  expect(f.note.mock.calls).toEqual([[2], [1]]);
});

it('marks a real patrol reversal and clears its dust on game time', () => {
  const f = fixture(11, 900, 640);
  f.direction.update(16);
  expect(f.dust).not.toHaveBeenCalled();
  f.enemy.body.velocity.x = -80;
  f.direction.update(16);
  expect(f.dust).toHaveBeenCalledTimes(4);
  expect(f.note).toHaveBeenCalledOnce();
  f.direction.update(500);
  expect(f.dust).toHaveBeenCalledTimes(4);
});
