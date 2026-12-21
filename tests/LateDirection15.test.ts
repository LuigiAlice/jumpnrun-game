import { describe, expect, it, vi } from 'vitest';
import { CASTLE_FINAL_LEVELS } from '../src/data/levels/castle-final';
import { CASTLE_CONTOURS, directLateRoute15 } from '../src/data/levels/lateRoutes15';
import { getBiomeGravity } from '../src/config';
import { Physics } from '../src/engine/Physics';
import { LateDirection15, towerBalcony, towerBellPose } from '../src/engine/LateDirection15';

function graphics() {
  return Object.fromEntries(['setDepth', 'clear', 'lineStyle', 'lineBetween', 'fillStyle',
    'fillTriangle', 'fillCircle', 'fillEllipse', 'fillRoundedRect', 'strokeCircle', 'destroy']
    .map(name => [name, vi.fn().mockReturnThis()]));
}

function fixture(id: number) {
  const level = directLateRoute15(CASTLE_FINAL_LEVELS.find(l => l.id === id)!);
  const art = graphics();
  const scene = { add: { graphics: () => art } };
  const body: any = { enable: true, center: { x: 0 }, bottom: 0, blocked: { down: false }, touching: { down: false } };
  const player: any = { x: 0, body };
  const enemies: any[] = [];
  const note = vi.fn();
  let coins = 0;
  const direction = LateDirection15.create(scene as never, level, player, { getChildren: () => enemies } as never, note, () => coins);
  return { direction, level, art, player, body, enemies, note, setCoins: (n: number) => { coins = n; } };
}

describe('Castle route contours', () => {
  it('reshapes three distinct stretches without changing the open boss arena', () => {
    for (const id of [85, 88, 89]) {
      const source = CASTLE_FINAL_LEVELS.find(l => l.id === id)!;
      const before = JSON.stringify(source);
      const level = directLateRoute15(source);
      expect(JSON.stringify(source)).toBe(before);
      expect(level.platforms.length).toBeGreaterThan(source.platforms.length);
      expect(directLateRoute15(level)).toBe(level);
      expect(level.cameraMode).toBe('bidirectional');
      const contour = CASTLE_CONTOURS[id];
      const original = source.platforms.find(p => p.x === contour.center && p.y - p.h / 2 === contour.top)!;
      const left = original.x - original.w / 2;
      for (let i = 0; i < contour.offsets.length; i++) {
        const x = left + original.w * (i + 0.5) / contour.offsets.length;
        expect(level.platforms.some(p => Math.abs(p.x - x) < 0.01 &&
          Math.abs(p.y - p.h / 2 - contour.top - contour.offsets[i]) < 0.01)).toBe(true);
      }
      const solver = new Physics(level.platforms, level.width, level.height,
        level.movingPlatforms || [], getBiomeGravity(level.biome));
      expect(solver.isFullyTraversableToGoal(level.playerStart.x, level.playerStart.y, level.goal.x).traversable).toBe(true);
    }
    for (const id of [86, 87, 90]) {
      const source = CASTLE_FINAL_LEVELS.find(l => l.id === id)!;
      expect(directLateRoute15(source)).toBe(source);
    }
  });
});

describe('Castle scene direction', () => {
  it('keeps the existing boss arena scene in charge of the final fight', () => {
    expect(fixture(90).direction).toBeUndefined();
    for (let id = 85; id <= 89; id++) expect(fixture(id).direction).toBeDefined();
  });

  it('stretches courtyard pennants in sequence on approach', () => {
    const { direction, player, note, art } = fixture(85);
    player.x = 1100;
    direction!.update(16);
    expect(note).not.toHaveBeenCalled();
    direction!.update(260);
    expect(note.mock.calls).toEqual([[1]]);
    direction!.update(780);
    expect(note.mock.calls).toEqual([[1], [2], [3], [0]]);
    direction!.destroy();
    direction!.destroy();
    expect(art.destroy).toHaveBeenCalledOnce();
  });

  it('lights the lower maintenance route only after standing below the bridge', () => {
    const { direction, player, body, note } = fixture(86);
    player.x = 2250;
    body.bottom = 500;
    body.blocked.down = true;
    direction!.update(16);
    expect(note).not.toHaveBeenCalled();
    body.bottom = 1080;
    direction!.update(16);
    direction!.update(16);
    expect(note).toHaveBeenCalledTimes(2);
  });

  it('lights a dungeon window when the player lands on its floor', () => {
    const { direction, player, body, note } = fixture(87);
    player.x = body.center.x = 2270;
    body.bottom = 1180;
    direction!.update(16);
    expect(note).not.toHaveBeenCalled();
    body.touching.down = true;
    direction!.update(16);
    direction!.update(16);
    expect(note.mock.calls).toEqual([[1]]);
  });

  it('rings at actual tower landings and moves its bell through both sides', () => {
    const { direction, level, player, body, note } = fixture(88);
    expect(direction!.hasResponded).toBe(false);
    const balconies = level.platforms.filter(p => p.type === 'platform_medium' &&
      p.x >= 14100 && p.x <= 14500 && p.w <= 220 && p.y - p.h / 2 >= 170 && p.y - p.h / 2 <= 710);
    expect(balconies.length).toBeGreaterThanOrEqual(5);
    const first = balconies[0];
    player.x = body.center.x = first.x;
    body.bottom = first.y - first.h / 2;
    direction!.update(16);
    expect(note).not.toHaveBeenCalled();
    body.blocked.down = true;
    expect(towerBalcony(balconies, body.center.x, body.bottom)).toBe(0);
    direction!.update(16);
    direction!.update(16);
    expect(note).toHaveBeenCalledOnce();
    expect(direction!.hasResponded).toBe(true);
    expect(towerBellPose(310 * Math.PI / 2).x).toBeGreaterThan(14300);
    expect(towerBellPose(310 * Math.PI * 1.5).x).toBeLessThan(14300);
  });

  it('updates the 33-coin display from the current count and marks cleared patrols', () => {
    const { direction, player, art, enemies, setCoins } = fixture(89);
    player.x = 15100;
    setCoins(12);
    direction!.update(16);
    const gold = art.fillStyle.mock.calls.filter(([color]) => color === 0xffdb83);
    expect(gold).toHaveLength(12);
    art.fillStyle.mockClear();
    setCoins(40);
    direction!.update(16);
    expect(art.fillStyle.mock.calls.filter(([color]) => color === 0xffdb83)).toHaveLength(33);
    player.x = 12350;
    enemies.push({ active: true, x: 13000, getData: () => 'boss' });
    direction!.update(16);
    expect(art.fillStyle).toHaveBeenCalledWith(0x923f59);
    enemies.length = 0;
    art.fillStyle.mockClear();
    direction!.update(16);
    expect(art.fillStyle).toHaveBeenCalledWith(0x528874);
  });
});
