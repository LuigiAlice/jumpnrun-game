import { expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { TEMPLE_ARCS } from '../src/data/levels/water';
import { SeaDirection } from '../src/engine/SeaDirection';

function fixture(id: number) {
  const calls = new Map<string, ReturnType<typeof vi.fn>>();
  const art: any = new Proxy({}, { get: (_, key: string) => {
    if (!calls.has(key)) calls.set(key, vi.fn(() => art));
    return calls.get(key);
  } });
  const scene = { add: { graphics: () => art } };
  const level = ALL_LEVELS[id - 1];
  const player = { x: 3920, y: 422, body: { bottom: 500 } };
  const coins = level.coins.map(c => ({ ...c, active: true }));
  const jet = { x: 4470, body: { top: 650 } };
  const squid = { getData: () => 'squid', x: 3000, y: 620, active: true, body: { velocity: { x: 20 } } };
  const group = (items: unknown[]) => ({ getChildren: () => items }) as any;
  const note = vi.fn();
  const sea = new SeaDirection(scene as any, player as any, level, group(coins), note, group([squid]), group([jet]));
  return { sea, player, coins, jet, squid, art, note, level };
}

it('opens four shells in game time only after crossing the bubble ring', () => {
  const { sea, player, art, note } = fixture(13);
  player.y = 270;
  sea.update(800);
  expect(note).not.toHaveBeenCalled();
  player.y = 422;
  sea.update(1);
  sea.update(229);
  expect(note.mock.calls).toEqual([[0]]);
  sea.update(500);
  sea.update(500);
  expect(note.mock.calls).toEqual([[0], [1], [2], [3]]);
  sea.destroy();
  expect(art.destroy).toHaveBeenCalledOnce();
});

it('tunes the three bells at distinct surfacing points once each', () => {
  const { sea, player, level, note } = fixture(14);
  [1218, 2476, 3988].forEach((x, i) => {
    Object.assign(player, { x, y: level.waterZones![i].y });
    sea.update(16);
    sea.update(16);
  });
  expect(note.mock.calls).toEqual([[1], [2], [3]]);
});

it('lights the coral route from the submerged key to the door', () => {
  const { sea, player, level, note } = fixture(15);
  Object.assign(player, level.keys![0]);
  expect(player.y).toBeGreaterThan(500);
  sea.update(2000, 0);
  expect(note).not.toHaveBeenCalled();
  sea.update(16, 1);
  player.x = 6500;
  sea.update(1700, 1);
  expect(note.mock.calls).toEqual([[0], [1], [2], [3]]);
});

it('sounds each temple arc when its actual coins have all been taken', () => {
  const { sea, coins, note } = fixture(16);
  for (const [i, row] of TEMPLE_ARCS.entries()) {
    for (const p of row) {
      expect(note).toHaveBeenCalledTimes(i);
      coins.find(c => p.x === c.x && p.y === c.y)!.active = false;
      sea.update(16);
    }
  }
  expect(note.mock.calls).toEqual([[2], [3]]);
});

it('redraws temple paths only when their visibility or lighting changes', () => {
  const { sea, player, art, coins } = fixture(16);
  player.x = 3200;
  player.y = 450;
  sea.update(16);
  const draws = art.strokePath.mock.calls.length;
  expect(draws).toBeGreaterThan(0);
  sea.update(16);
  expect(art.strokePath).toHaveBeenCalledTimes(draws);
  player.y = 480;
  sea.update(16);
  expect(art.strokePath.mock.calls.length).toBeGreaterThan(draws);
  const litDraws = art.strokePath.mock.calls.length;
  for (const point of TEMPLE_ARCS[0]) coins.find(c => c.x === point.x && c.y === point.y)!.active = false;
  sea.update(16);
  expect(art.strokePath.mock.calls.length).toBeGreaterThan(litDraws);
  player.x = 6000;
  sea.update(16);
  const clears = art.clear.mock.calls.length;
  sea.update(16);
  expect(art.clear).toHaveBeenCalledTimes(clears);
});

it('sends fish ahead of a live squid and leaves a rest above the trench', () => {
  const { sea, player, squid, art, note } = fixture(17);
  player.x = 2940;
  sea.update(16);
  expect(art.fillEllipse.mock.calls[0][0]).toBeGreaterThan(squid.x);
  squid.body.velocity.x = -20;
  sea.update(16);
  expect(art.fillEllipse.mock.calls[6][0]).toBeLessThan(squid.x);
  squid.active = false;
  sea.update(16);
  expect(art.fillEllipse).toHaveBeenCalledTimes(12);
  expect(note).toHaveBeenCalledOnce();
});

it('reads the real fountain body and marks the balcony only on ascent', () => {
  const { sea, level, jet, note } = fixture(18);
  const mover = level.movingPlatforms!.find(m => m.x === jet.x)!;
  const balcony = level.platforms.find(p => p.x === 4770 && p.type === 'platform_medium')!;
  expect(mover.y - mover.range - mover.h / 2).toBeLessThan(balcony.y - balcony.h / 2);
  for (const top of [650, 590, 490, 370, 390, 650]) {
    jet.body.top = top;
    sea.update(16);
  }
  expect(note.mock.calls).toEqual([[2], [1], [0]]);
});
