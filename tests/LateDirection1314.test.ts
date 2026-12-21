import { expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { CANYON_SPACE_DIRECTION_IDS, LateDirection1314, landedOnMark, windCue } from '../src/engine/LateDirection1314';

function fixture(id: number) {
  const art: any = {};
  for (const method of ['setDepth', 'clear', 'fillStyle', 'fillTriangle', 'fillCircle', 'fillEllipse',
    'lineStyle', 'lineBetween', 'strokeEllipse', 'beginPath', 'moveTo', 'lineTo', 'strokePath'])
    art[method] = vi.fn().mockReturnThis();
  art.destroy = vi.fn();
  const body: any = {
    enable: true, blocked: { down: false }, touching: { down: false },
    center: { x: 1630, y: 680 }, left: 1619, right: 1641, bottom: 710,
  };
  const enemies: any[] = [];
  const note = vi.fn();
  const direction = new LateDirection1314({ add: { graphics: () => art } } as never,
    { x: 1630, body } as never, ALL_LEVELS[id-1], { getChildren: () => enemies } as never, note);
  return { direction, art, body, enemies, note };
}

it('keeps the existing special scenes and covers the remaining canyon and space levels', () => {
  const all = [...CANYON_SPACE_DIRECTION_IDS, 74, 79, 80].sort((a,b) => a-b);
  expect(all).toEqual(Array.from({ length: 11 }, (_, i) => i + 73).concat(84));
});

it('matches the direction and warning of actual wind pulses', () => {
  const zone = { x: 0, y: 0, w: 800, h: 160, strength: 150, intervalMs: 2400 };
  expect(windCue(2100, zone, { last: 0, gusts: 0 })).toEqual({ direction: 1, pulse: 0, warning: 250 / 550 });
  expect(windCue(2450, zone, { last: 2400, gusts: 1 })).toEqual({ direction: 1, pulse: 1 - 50 / 420, warning: 0 });
  expect(windCue(4900, zone, { last: 4800, gusts: 2 }).direction).toBe(-1);
  expect(windCue(6900, zone, { last: 4800, gusts: 2 }).direction).toBe(1);
});

it('responds once to real landings on alternating canyon walls', () => {
  const { direction, body, note } = fixture(76);
  expect(direction.hasResponded).toBe(false);
  expect(landedOnMark(body, { x: 1630, top: 710 })).toBe(false);
  direction.update(16);
  expect(note).not.toHaveBeenCalled();
  body.blocked.down = true;
  direction.update(16);
  direction.update(16);
  expect(direction.hasResponded).toBe(true);
  expect(note.mock.calls).toEqual([[0]]);
  Object.assign(body, { left: 1359, right: 1381, bottom: 620 });
  body.center.x = 1370;
  direction.update(16);
  expect(note.mock.calls).toEqual([[0], [1]]);
  direction.destroy();
});

it('starts a crack wave on an actual falling_stump impact and releases its graphics', () => {
  const { direction, art, enemies, note } = fixture(78);
  const state: Record<string, unknown> = { type: 'falling_stump', isReturning: false };
  enemies.push({ active: true, x: 3400, y: 730, getData: (key: string) => state[key] });
  direction.update(16);
  expect(note).not.toHaveBeenCalled();
  state.isReturning = true;
  direction.update(16);
  direction.update(16);
  // Move the listener to the impact in a separate run if it is out of earshot.
  expect(art.strokePath).toHaveBeenCalled();
  direction.destroy();
  direction.destroy();
  expect(art.destroy).toHaveBeenCalledOnce();
});

it('lights the station circuit only after collecting its key', () => {
  const { direction, art, body } = fixture(81);
  body.center.x = 4900;
  direction.update(16, 16, undefined, 0);
  expect(art.fillStyle).toHaveBeenCalledWith(0x9bafb4);
  art.fillStyle.mockClear();
  direction.update(16, 32, undefined, 1);
  expect(art.fillStyle).toHaveBeenCalledWith(0xffca70);
  direction.destroy();
});

it('draws each scene against its authored level without retaining scene resources', () => {
  for (const id of CANYON_SPACE_DIRECTION_IDS) {
    const { direction, art, enemies, body } = fixture(id);
    enemies.push({ active: true, x: body.center.x, y: 300, getData: (key: string) =>
      key === 'type' ? (id === 77 ? 'owl' : 'ufo') : 0 });
    direction.update(16, 4000, new Map(), 1);
    expect(art.clear, `L${id}`).toHaveBeenCalledOnce();
    direction.destroy();
    expect(art.destroy).toHaveBeenCalledOnce();
  }
});
