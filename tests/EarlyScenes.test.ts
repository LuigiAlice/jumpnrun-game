import { describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../src/data/levels';
import { cloudRecoveryGuides, EARLY_SCENE_IDS, PIPE_BRICK, PIPE_SEQUENCE } from '../src/data/levels/earlyScenes';
import { countTerraceCoins, EarlyScenes, WARNING_MS, windPhase } from '../src/engine/EarlyScenes';
import { canTraverseStageRoute, surfaceTop } from './stageRouteJump';

function fixture(id: number, coinSprites: { x: number; y: number; active: boolean }[] = []) {
  const level = ALL_LEVELS[id - 1];
  const graphics = {
    setDepth: vi.fn().mockReturnThis(), clear: vi.fn(), destroy: vi.fn(),
    fillStyle: vi.fn().mockReturnThis(), lineStyle: vi.fn().mockReturnThis(),
    fillTriangle: vi.fn().mockReturnThis(), fillEllipse: vi.fn().mockReturnThis(),
    fillCircle: vi.fn().mockReturnThis(), fillRoundedRect: vi.fn().mockReturnThis(),
    strokeEllipse: vi.fn().mockReturnThis(), lineBetween: vi.fn().mockReturnThis(),
  };
  const player = {
    x: 2000, y: 410,
    body: { enable: true, blocked: { down: false }, touching: { down: false }, bottom: 0, center: { x: 0 } },
  };
  const coins = { getChildren: () => coinSprites };
  const note = vi.fn();
  const camera = { scrollX: 1400, scrollY: 0, width: 1200, height: 480 };
  const engine = new EarlyScenes({ add: { graphics: () => graphics }, cameras: { main: camera } } as never, player as never, level, coins as never, note);
  return { engine, graphics, note, player, camera };
}

describe('Early world scenes', () => {
  it('shows a walk-speed jump arc from cloud contact and allows recovery from below', () => {
    const { engine, graphics, player } = fixture(25);
    player.body.center.x = 310;
    player.body.bottom = 580;
    engine.update(16);
    expect(graphics.strokeEllipse).toHaveBeenCalledTimes(1);
    player.body.blocked.down = true;
    engine.update(16);
    expect(graphics.strokeEllipse).toHaveBeenLastCalledWith(310, 568, 24, 13);
    graphics.strokeEllipse.mockClear();
    engine.update(600);
    expect(graphics.strokeEllipse).toHaveBeenCalledWith(490, 298, 24, 13);
    graphics.strokeEllipse.mockClear();
    engine.update(558);
    const [landingX, landingY] = graphics.strokeEllipse.mock.calls[1];
    const level = ALL_LEVELS[24];
    const landing = level.platforms.find(p => p.x === 650 && surfaceTop(p) === 545)!;
    const recovery = level.platforms.find(p => p.x === 555 && surfaceTop(p) === 683)!;
    expect(Math.abs(landingX - landing.x)).toBeLessThan(landing.w / 2 - 13);
    expect(landingY + 12).toBeCloseTo(surfaceTop(landing), -1);
    expect(canTraverseStageRoute(level, recovery, [landing], recovery.x)).toBe(true);
    graphics.strokeEllipse.mockClear();
    engine.update(500);
    expect(graphics.strokeEllipse).toHaveBeenCalledTimes(1);
  });

  it('marks the permanent lower cloud under the first crumble before the fall', () => {
    const level = ALL_LEVELS[29];
    const guides = cloudRecoveryGuides(level);
    expect(guides.length).toBeGreaterThan(0);
    expect(guides.length).toBeLessThanOrEqual(level.platforms.filter(platform => platform.crumble).length);
    expect(guides.every(guide => guide.landingTop > guide.sourceTop)).toBe(true);
    expect(guides[0]).toMatchObject({ sourceX: 1450, sourceTop: 468, landingTop: 650 });
    const { engine, graphics, player } = fixture(30);
    player.x = guides[0].sourceX;
    engine.update(16);
    expect(graphics.strokeEllipse).toHaveBeenCalledWith(guides[0].landingX, guides[0].landingTop - 3,
      Math.min(guides[0].landingWidth * 0.72, 96), 10);
    expect(EARLY_SCENE_IDS.has(30)).toBe(true);
  });

  it('sounds the three authored pipes after striking the marked brick', () => {
    expect(ALL_LEVELS[2].platforms.some(p => p.x === PIPE_BRICK.x && p.y === PIPE_BRICK.y)).toBe(true);
    expect(PIPE_SEQUENCE.every(pipe => ALL_LEVELS[2].platforms.some(p => p.type === 'pipe_top' &&
      p.x === pipe.x && p.y - p.h / 2 === pipe.y))).toBe(true);
    const { engine, graphics, note, player } = fixture(3);
    engine.update(100);
    expect(graphics.fillEllipse).not.toHaveBeenCalled();
    engine.hitBlock(PIPE_BRICK.x + 100, PIPE_BRICK.y);
    engine.update(100);
    expect(note).not.toHaveBeenCalled();
    engine.hitBlock(PIPE_BRICK.x, PIPE_BRICK.y);
    engine.update(1);
    expect(note).not.toHaveBeenCalled();
    for (const pipe of PIPE_SEQUENCE) {
      player.x = pipe.x - 450;
      engine.update(440);
    }
    expect(note.mock.calls).toEqual([[0], [1], [2]]);
    expect(graphics.fillEllipse).toHaveBeenCalledTimes(8);
  });

  it('directs the player to the nearest terrace with live coins', () => {
    const coins = ALL_LEVELS[4].coins.map(coin => ({ ...coin, active: true }));
    const { engine } = fixture(5, coins);
    expect(countTerraceCoins(coins).every(count => count > 0)).toBe(true);
    expect(engine.hintAtFlag()).toContain('Zielplateau');
    for (const coin of coins) if (coin.x >= 6000) coin.active = false;
    expect(engine.hintAtFlag()).toContain('Letzter Aufstieg');
  });

  it('opens terrace petals as their actual mushrooms are collected', () => {
    const coins = ALL_LEVELS[4].coins.map(coin => ({ ...coin, active: true }));
    const first = coins.filter(c => c.x < 900 && c.y >= 535 && c.y <= 640);
    expect(first.length).toBeGreaterThan(1);
    const { engine, graphics, player } = fixture(5, coins);
    player.x = 480;
    engine.update(16);
    const petals = () => graphics.fillEllipse.mock.calls.filter(call => call[2] === 10 && call[3] === 9).length;
    expect(petals()).toBe(0);
    first.forEach(c => { c.active = false; });
    graphics.fillEllipse.mockClear();
    engine.update(16);
    expect(petals()).toBe(8);
  });

  it('shows an opposite gust in each field before the movement begins', () => {
    expect(windPhase(2500, 3000, 0)).toEqual({ direction: 1, warning: true, blowing: false });
    expect(windPhase(2800, 3000, 0)).toEqual({ direction: 1, warning: true, blowing: true });
    expect(windPhase(2800, 3000, 1)).toEqual({ direction: -1, warning: true, blowing: true });
    expect(windPhase(5800, 3000, 0)).toEqual({ direction: -1, warning: true, blowing: true });
  });

  it.each([36, 54])('keeps the warning visible on a moving phone camera in L%s', id => {
    const { engine, graphics, camera } = fixture(id);
    const spawn = vi.fn();
    engine.queueHazard(1300, spawn);
    engine.queueHazard(2010, spawn);
    for (const scrollY of [0, 170]) {
      camera.scrollY = scrollY;
      engine.update(100);
      const [, top, , , x, bottom] = graphics.fillTriangle.mock.calls.at(-1)!;
      expect(x).toBe(2010);
      expect(top - scrollY).toBeGreaterThan(145);
      expect(bottom - scrollY).toBeLessThan(camera.height / 2);
    }
    engine.update(WARNING_MS - 200);
    expect(spawn).toHaveBeenCalledOnce();
  });

  it.each([12, 24, 36, 54, 66])('telegraphs the actual falling lane in L%s before spawning', id => {
    const { engine, graphics, player } = fixture(id);
    if (id === 36 || id === 54) player.y = 100;
    const spawn = vi.fn();
    expect(engine.queueHazard(2000, spawn)).toBe(true);
    engine.update(WARNING_MS - 1);
    if (id === 54) {
      expect(graphics.fillRoundedRect).toHaveBeenCalledWith(2000 - 18 - 24 * (1 - 1 / WARNING_MS),
        expect.any(Number), expect.any(Number), 13, 3);
    } else {
      expect(graphics.fillEllipse).toHaveBeenCalled();
    }
    expect(spawn).not.toHaveBeenCalled();
    engine.update(1);
    expect(spawn).toHaveBeenCalledWith(expect.any(Number));
    if (id === 36 || id === 54) expect(spawn.mock.calls[0][0]).toBeGreaterThanOrEqual(40);
    engine.update(1000);
    expect(spawn).toHaveBeenCalledOnce();
  });
});
