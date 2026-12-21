import { expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { LateWonderScenes, wispFacesPlayer, orbitLanding, COLUMN_DRUM } from '../src/engine/LateWonderScenes';

function fixture(id: number) {
  const art: ReturnType<typeof makeGraphics>[] = [];
  const scene = { add: { graphics: () => {
    const graphics = makeGraphics();
    art.push(graphics);
    return graphics;
  } } };
  const level = ALL_LEVELS[id - 1];
  const player = { x: 800, y: 725, flipX: false, body: {
    enable: true, blocked: { down: true }, touching: { down: true }, center: { x: 0 }, bottom: 0,
  } };
  const enemies = level.enemies.map(enemy => ({
    ...enemy, active: true, hp: 3,
    getData(key: string) {
      if (key === 'type') return this.type;
      if (key === 'hp') return this.hp;
    },
  }));
  const moments = LateWonderScenes.create(scene as never, level, player as never, { getChildren: () => enemies } as never)!;
  return { art, player, enemies, level, moments };
}

function makeGraphics() {
  return Object.fromEntries([
    'setDepth', 'setVisible', 'setPosition', 'setX', 'setRotation', 'strokeCircle', 'clear', 'fillStyle', 'fillRoundedRect', 'fillRect', 'fillCircle', 'fillEllipse',
    'lineStyle', 'lineBetween', 'strokeRoundedRect', 'fillTriangle', 'beginPath', 'moveTo', 'lineTo',
    'strokePath', 'destroy',
  ].map(key => [key, vi.fn().mockReturnThis()]));
}

it('reflects a nearby Wisp and mirrors its shy pose when the runner faces it', () => {
  const { moments, player, art } = fixture(62);
  moments.update(16);
  const reflection = art[1];
  expect(wispFacesPlayer(800, false, 950)).toBe(true);
  expect(reflection.fillEllipse).toHaveBeenCalledWith(expect.any(Number), expect.any(Number), 3, 2);
  player.flipX = true;
  reflection.fillEllipse.mockClear();
  moments.update(16);
  expect(reflection.fillEllipse).toHaveBeenCalledWith(expect.any(Number), expect.any(Number), 3, 6);
  moments.destroy();
  for (const g of art) expect(g.destroy).toHaveBeenCalledOnce();
});

it('sheds one crest piece per hit and lights the exit only after all three hits', () => {
  const { moments, enemies, art, level } = fixture(90);
  const g = art[0];
  const boss = enemies.find(enemy => enemy.type === 'boss')!;
  moments.update(16);
  expect(g.fillRoundedRect).toHaveBeenCalledTimes(7);
  for (let hp = 2; hp >= 0; hp--) {
    boss.hp = hp;
    g.fillRoundedRect.mockClear();
    g.strokeRoundedRect.mockClear();
    moments.update(650);
    expect(g.fillRoundedRect).toHaveBeenCalledTimes(1 + hp * 2);
    if (hp > 0) expect(g.strokeRoundedRect).toHaveBeenCalledTimes(1);
  }
  expect(g.strokeRoundedRect).toHaveBeenLastCalledWith(level.goal.x - 61, level.goal.y - 118, 122, 117, 36);
});

it('marks all five orbit islands only when the feet reach their surfaces', () => {
  const { moments, level, art, player } = fixture(80);
  const islands = level.platforms.filter(platform => platform.w >= 500);
  const g = art[0];
  expect(moments.hasResponded).toBe(false);
  for (const [index, island] of islands.entries()) {
    player.body.center.x = island.x;
    player.body.bottom = island.y - island.h / 2 - 20;
    expect(orbitLanding(islands, island.x, player.body.bottom)).toBe(-1);
    moments.update(16);
    expect(g.clear).toHaveBeenCalledTimes(index);
    player.body.bottom += 20;
    moments.update(16);
    expect(g.clear).toHaveBeenCalledTimes(index + 1);
    expect(moments.hasResponded).toBe(index >= 1);
  }
  expect(g.lineTo).toHaveBeenCalled();
});


it('lets the column roll past before it becomes a one-way step', () => {
  const level = ALL_LEVELS[68];
  const floor = level.platforms.find(p => p.y - p.h / 2 === COLUMN_DRUM.floor &&
    COLUMN_DRUM.stopX >= p.x - p.w / 2 && COLUMN_DRUM.stopX <= p.x + p.w / 2);
  expect(floor).toBeDefined();
  const body = { enable: true, checkCollision: { left: true, right: true, down: true } };
  const zone = { body, destroy: vi.fn() };
  const graphics = makeGraphics();
  const collider = { world: {}, destroy: vi.fn() };
  const scene = {
    add: { graphics: () => graphics, zone: () => zone },
    physics: { add: { existing: vi.fn(), collider: () => collider } },
  };
  const player = { x: 2520, y: 700 };
  const moment = LateWonderScenes.create(scene as never, level, player as never, {} as never)!;
  expect(body.enable).toBe(false);
  moment.update(400);
  expect(graphics.setX).toHaveBeenCalled();
  expect(body.enable).toBe(false);
  moment.update(1200);
  expect(graphics.setX).toHaveBeenLastCalledWith(COLUMN_DRUM.stopX);
  expect(body.enable).toBe(true);
  expect(body.checkCollision).toEqual({ left: false, right: false, down: false });
  moment.destroy();
  expect(collider.destroy).toHaveBeenCalledOnce();
});

it('uncovers three fossil rib platforms only after landing in the excavation pit', () => {
  const level = ALL_LEVELS[66];
  const art = makeGraphics();
  const zone = vi.fn(() => ({ body: { checkCollision: {} }, destroy: vi.fn() }));
  const scene = {
    add: { graphics: () => art, zone },
    physics: { add: { existing: vi.fn(), collider: () => ({ world: {}, destroy: vi.fn() }) } },
  };
  const body = { enable: true, blocked: { down: false }, touching: { down: false }, center: { x: 1220 }, bottom: 876 };
  const moment = LateWonderScenes.create(scene as never, level, { body } as never, {} as never)!;
  moment.update(16);
  expect(zone).not.toHaveBeenCalled();
  body.blocked.down = true;
  moment.update(16);
  expect(zone).toHaveBeenCalledTimes(3);
  moment.update(16);
  expect(zone).toHaveBeenCalledTimes(3);
  moment.destroy();
  for (const { value } of zone.mock.results) expect(value.destroy).toHaveBeenCalledOnce();
});
