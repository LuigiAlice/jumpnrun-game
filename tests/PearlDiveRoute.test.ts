import { expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { addPearlDiveRoute, PEARL_RED_COINS, PEARL_RETURN_STEP, PEARL_RING } from '../src/data/levels/pearlDiveRoute';
import { PEARL_DIVE_LENGTH, PEARL_SPEED, PearlDiveRoute, pearlPositionAt } from '../src/engine/PearlDiveRoute';

const level = ALL_LEVELS[42];

function fixture() {
  const graphics: any[] = [];
  const makeGraphics = () => {
    const calls = new Map<string, ReturnType<typeof vi.fn>>();
    const art: any = new Proxy({}, { get: (_, key: string) => {
      if (!calls.has(key)) calls.set(key, vi.fn(() => art));
      return calls.get(key);
    } });
    graphics.push(art);
    return art;
  };
  const coins: any[] = [];
  const group = {
    create: (x: number, y: number) => {
      const coin: any = { x, y, active: true, visible: true, body: { enable: true } };
      coin.setActive = (active: boolean) => { coin.active = active; return coin; };
      coin.setVisible = (visible: boolean) => { coin.visible = visible; return coin; };
      coins.push(coin);
      return coin;
    },
    getChildren: () => coins,
    destroy: vi.fn(),
  };
  let overlapCallback: (_player: unknown, coin: unknown) => void = () => {};
  const collider = { world: {}, destroy: vi.fn() };
  const events = { once: vi.fn(), off: vi.fn() };
  const scene = {
    add: { graphics: makeGraphics }, events,
    physics: { add: { staticGroup: () => group, overlap: (_p: unknown, _g: unknown, callback: typeof overlapCallback) => {
      overlapCallback = callback;
      return collider;
    } } },
  };
  const body = { enable: true, center: { x: 1545, y: 534 } };
  const player = { body };
  const note = vi.fn(), coin = vi.fn();
  const route = PearlDiveRoute.create(scene as any, player as any, level, note, coin)!;
  return { route, body, note, coin, coins, graphics, group, collider, events,
    overlap: (index: number) => overlapCallback(player, coins[index]) };
}

it('adds an optional return step without mutating other levels or duplicating it', () => {
  const original = JSON.stringify(level);
  const routed = addPearlDiveRoute(level);
  expect(JSON.stringify(level)).toBe(original);
  expect(addPearlDiveRoute(routed)).toBe(routed);
  expect(routed.platforms).toContainEqual(PEARL_RETURN_STEP);
  expect(addPearlDiveRoute(ALL_LEVELS[41])).toBe(ALL_LEVELS[41]);
  const step = PEARL_RETURN_STEP;
  expect(step.x + step.w / 2).toBe(2240);
  expect(step.x + step.w / 2 - 20).toBeGreaterThanOrEqual(2200);
  expect(step.y - step.h / 2).toBe(590);
  expect(routed.platforms.some(p => p.type === 'sand' && p.x - p.w / 2 === 2240 && p.y - p.h / 2 === 550)).toBe(true);
});

it('keeps the pearl and a big diver clear of the pier, stones and water floor', () => {
  for (let d = 0; d <= PEARL_DIVE_LENGTH; d += 2) {
    for (const t of [0, 120 * Math.PI, 360 * Math.PI]) {
      const point = pearlPositionAt(d, t);
      const solid = level.platforms.find(p => !p.type.startsWith('platform_') && p.type !== 'lava' &&
        Math.abs(p.x - point.x) < p.w / 2 + 12 && Math.abs(p.y - point.y) < p.h / 2 + 24);
      expect(solid, `distance ${d}, time ${t}`).toBeUndefined();
    }
  }
  expect(pearlPositionAt(PEARL_DIVE_LENGTH, 0)).toEqual({ x: PEARL_RING.x, y: PEARL_RING.y });
});

it('can reuse an output point without changing the public position calculation', () => {
  const out = { x: -1, y: -1 };
  for (const distance of [-1, 0, 100, PEARL_DIVE_LENGTH, PEARL_DIVE_LENGTH + 1]) {
    expect(pearlPositionAt(distance, 456, out)).toBe(out);
    expect(out).toEqual(pearlPositionAt(distance, 456));
  }
});

it('moves only after diving, pauses when abandoned and uses elapsed game time', () => {
  const f = fixture();
  f.route.update(1000);
  expect(f.route.phase).toBe('waiting');
  Object.assign(f.body.center, { x: 1545, y: 588 });
  f.route.update(1000);
  expect(f.route.phase).toBe('following');
  expect(f.note.mock.calls).toEqual([[0]]);
  const position = pearlPositionAt(PEARL_SPEED, 1000);
  expect(f.graphics[3].setPosition).toHaveBeenLastCalledWith(position.x, pearlPositionAt(PEARL_SPEED, 2000).y);
  Object.assign(f.body.center, { x: 3000, y: 600 });
  f.route.update(5000);
  expect(f.route.phase).toBe('following');
  expect(f.coins.every(c => !c.body.enable && !c.visible)).toBe(true);
});

it('reveals six real pickups at the ring, collects each once and releases resources', () => {
  const f = fixture();
  const trail = f.graphics[1];
  f.route.update(100);
  expect(trail.clear).not.toHaveBeenCalled();
  f.overlap(0);
  expect(f.coin).not.toHaveBeenCalled();
  Object.assign(f.body.center, { x: 1545, y: 588 });
  f.route.update(1);
  for (let distance = 0; distance < PEARL_DIVE_LENGTH; distance += PEARL_SPEED / 10) {
    Object.assign(f.body.center, pearlPositionAt(distance, 0));
    f.route.update(100);
  }
  expect(f.route.phase).toBe('ring');
  const clearsAtRing = trail.clear.mock.calls.length;
  f.route.update(250);
  f.route.update(250);
  expect(trail.clear).toHaveBeenCalledTimes(clearsAtRing);
  expect(f.coins).toHaveLength(PEARL_RED_COINS.length);
  expect(f.coins.every(c => c.active && c.visible && c.body.enable)).toBe(true);
  for (let i = 0; i < f.coins.length; i++) { f.overlap(i); f.overlap(i); }
  expect(f.coin.mock.calls).toEqual(PEARL_RED_COINS.map(p => [p.x, p.y]));
  expect(f.route.phase).toBe('complete');
  f.route.update(500);
  expect(trail.clear).toHaveBeenCalledTimes(clearsAtRing);
  expect(f.graphics[2].clear).toHaveBeenCalledTimes(3);
  expect(f.note.mock.calls).toEqual([[0], [2], [3]]);
  f.route.destroy();
  f.route.destroy();
  expect(f.group.destroy).toHaveBeenCalledOnce();
  expect(f.collider.destroy).toHaveBeenCalledOnce();
  for (const art of f.graphics) expect(art.destroy).toHaveBeenCalledOnce();
  expect(f.events.off).toHaveBeenCalledOnce();
});
