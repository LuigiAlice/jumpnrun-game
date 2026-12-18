import { expect, it, vi } from 'vitest';
import { buoyTop, LAGOON_BUOYS, RisingBuoys } from '../src/engine/RisingBuoys';

it('follows the water surface with real one-way landings', () => {
  let water = 900;
  const zones: any[] = [];
  const colliders: any[] = [];
  const art: any = {};
  for (const name of ['setDepth', 'clear', 'fillStyle', 'fillRoundedRect', 'lineStyle', 'lineBetween',
    'fillTriangle', 'strokeEllipse', 'destroy']) art[name] = vi.fn().mockReturnThis();
  const scene: any = {
    add: {
      graphics: () => art,
      zone: (x: number, y: number) => {
        const zone: any = { x, y, setY: vi.fn((v: number) => { zone.y = v; }), destroy: vi.fn(),
          body: { checkCollision: {}, updateFromGameObject: vi.fn() } };
        zones.push(zone);
        return zone;
      },
    },
    physics: { add: { existing: vi.fn(), collider: () => {
      const collider = { world: {}, destroy: vi.fn() };
      colliders.push(collider);
      return collider;
    } } },
  };
  const body: any = { enable: true, blocked: { down: false }, touching: { down: false },
    bottom: 682, left: 7830, right: 7850 };
  const note = vi.fn();
  const runtime = new RisingBuoys(scene, { body } as any, () => water, note);
  expect(buoyTop(900)).toBe(762);
  expect(zones.map(z => z.x)).toEqual([...LAGOON_BUOYS]);
  expect(zones.every(z => z.body.checkCollision.down === false)).toBe(true);
  water = 700;
  runtime.update();
  expect(zones.every(z => z.y === 687 && z.body.updateFromGameObject.mock.calls.length === 1)).toBe(true);
  body.blocked.down = true;
  runtime.update();
  runtime.update();
  expect(note.mock.calls).toEqual([[0]]);
  runtime.destroy();
  runtime.destroy();
  expect(zones.every(z => z.destroy.mock.calls.length === 1)).toBe(true);
  expect(colliders.every(c => c.destroy.mock.calls.length === 1)).toBe(true);
});
