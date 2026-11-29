import { expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { MiddleWorldScenes } from '../src/engine/MiddleWorldScenes';

function fixture(levelId: number) {
  const zones: any[] = [];
  const graphics: any = {};
  for (const key of ['fillStyle', 'fillEllipse', 'fillTriangle', 'lineStyle', 'strokeEllipse', 'fillCircle', 'fillRoundedRect', 'beginPath', 'moveTo', 'lineTo', 'strokePath', 'clear', 'setDepth']) {
    graphics[key] = vi.fn().mockReturnThis();
  }
  graphics.destroy = vi.fn();
  const scene = {
    add: {
      graphics: () => graphics,
      zone: (x: number, y: number, width: number) => {
        const zone = { x, y, width, body: { checkCollision: {}, enable: true }, destroy: vi.fn() };
        zones.push(zone);
        return zone;
      },
    },
    physics: { add: { existing: vi.fn(), collider: () => ({ world: {}, destroy: vi.fn() }) } },
  };
  const body = { enable: true, blocked: { down: true }, touching: { down: false }, left: 1600, right: 1630, bottom: 760, center: { x: 1615, y: 734 } };
  const note = vi.fn();
  const reward = vi.fn();
  const runtime = new MiddleWorldScenes(scene as any, { body } as any, levelId, note, reward);
  return { runtime, zones, body, note, reward };
}

it('unfurls each awning on a courtyard landing before opening its upper path', () => {
  const { runtime, zones, body, note } = fixture(38);
  expect(zones.map(z => z.body.enable)).toEqual([false, false]);
  runtime.update(100);
  expect(zones[0].body.enable).toBe(false);
  runtime.update(320);
  expect(zones.map(z => z.body.enable)).toEqual([true, false]);
  Object.assign(body, { left: 3120, right: 3150, bottom: 780 });
  runtime.update(420);
  expect(zones.map(z => z.body.enable)).toEqual([true, true]);
  expect(note.mock.calls).toEqual([[0], [1]]);
  runtime.destroy();
  expect(zones.every(z => z.destroy.mock.calls.length === 1)).toBe(true);
});

it('reveals and rewards the optional shell trail in both tidal bays', () => {
  const { runtime, body, note, reward } = fixture(44);
  runtime.update(1050);
  body.center = { x: 1100, y: 756 };
  runtime.update(16);
  expect(note).not.toHaveBeenCalled();
  for (const [x, y] of [[970, 782], [1100, 756], [1240, 756], [1385, 777], [2180, 688], [2315, 705], [2450, 827], [2590, 813], [2730, 816], [2880, 704]]) {
    body.center = { x, y };
    runtime.update(16);
  }
  runtime.update(16);
  expect(note).toHaveBeenCalledTimes(10);
  expect(reward).toHaveBeenCalledOnce();
});

it('sounds a crater ring once when the player lands on its lower ledge', () => {
  const { runtime, body, zones, note } = fixture(58);
  expect(zones.map(z => z.body.enable)).toEqual([true, true]);
  Object.assign(body, { left: 1106, right: 1134, bottom: 692 });
  body.blocked.down = false;
  runtime.update(120);
  expect(note).not.toHaveBeenCalled();
  body.blocked.down = true;
  runtime.update(120);
  runtime.update(120);
  expect(note.mock.calls).toEqual([[1]]);
});

it('cools an obsidian landing before granting access to the grotto reward', () => {
  const { runtime, body, zones, note, reward } = fixture(55);
  expect(zones[0].body.enable).toBe(false);
  runtime.update(900);
  expect(zones[0].body.enable).toBe(false);
  Object.assign(body, { left: 2290, right: 2310, bottom: 410 });
  runtime.update(840);
  expect(zones[0].body.enable).toBe(false);
  runtime.update(60);
  expect(zones[0].body.enable).toBe(true);
  Object.assign(body, { left: 2768, right: 2788, bottom: 540 });
  runtime.update(16);
  runtime.update(16);
  expect(note.mock.calls).toEqual([[0], [2]]);
  expect(reward).toHaveBeenCalledOnce();
});

it('keeps the optional landings out of the authored terrain', () => {
  for (const id of [38, 55, 58]) {
    const { zones } = fixture(id);
    const level = ALL_LEVELS[id - 1];
    for (const z of zones) {
      expect(level.platforms.some(p =>
        Math.abs(p.x - z.x) < (p.w + z.width) / 2 &&
        Math.abs(p.y - z.y) < p.h / 2 + 6,
      ), `level ${id} at ${z.x}, ${z.y}`).toBe(false);
    }
  }
});
