import { expect, test } from '@playwright/test';

test('walkers stay on visible snow and ice in world 4-5', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  const result = await page.evaluate(() => {
    const game = (window as any).__game;
    game.loop.sleep();
    game.scene.stop('Title');
    game.scene.start('Game', { levelIndex: 22 });
    let clock = performance.now();
    const step = () => {
      clock += 1000 / 60;
      game.headlessStep(clock, 1000 / 60);
      const scene = game.scene.getScene('Game');
      if (scene.cameras?.main) scene.cameras.main.preRender();
    };
    for (let i = 0; i < 10 && !game.scene.isActive('Game'); i++) step();
    const scene = game.scene.getScene('Game');
    const walkers = scene.enemies.getChildren().filter((e: any) =>
      ['forest_imp', 'snail', 'hedgehog', 'robot', 'crab'].includes(e.getData('type')));
    const lost: { type: string; x: number; bottom: number; frame: number }[] = [];
    // The player stays at the start while enemies patrol independently.
    for (let frame = 0; frame < 1200; frame++) {
      step();
      if (frame % 3) continue;
      for (const e of walkers) {
        const b = e.body;
        const supported = scene.walkSurfaces.some((surface: any) => {
          const p = surface.body;
          return surface.visible && surface.active && p?.enable && !p.checkCollision.none && p.checkCollision.up &&
            !['lava', 'hidden', 'pipe'].includes(surface.platformType) &&
            b.right > p.left && b.left < p.right && p.top >= b.bottom - 6 && p.top <= b.bottom + 9;
        });
        if (!supported && lost.length < 20) lost.push({ type: e.getData('type'), x: e.x, bottom: b.bottom, frame });
      }
    }
    return { level: scene.currentLevelData?.id, count: walkers.length, lost };
  });
  expect(result.level).toBe(23);
  expect(result.count).toBe(17);
  expect(result.lost).toEqual([]);
});

test('ground walkers retain support across all 90 levels', async ({ page }) => {
  test.setTimeout(180000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  const failures = await page.evaluate(() => {
    const game = (window as any).__game;
    game.loop.sleep();
    let clock = performance.now();
    const step = () => {
      clock += 1000 / 60;
      game.headlessStep(clock, 1000 / 60);
      const scene = game.scene.getScene('Game');
      if (scene.cameras?.main) scene.cameras.main.preRender();
    };
    const failures: { level: number; type: string; x: number; bottom: number }[] = [];
    game.scene.stop('Title');
    for (let index = 0; index < 90; index++) {
      game.scene.stop('Game');
      game.scene.start('Game', { levelIndex: index });
      for (let n = 0; n < 10 && !game.scene.isActive('Game'); n++) step();
      const scene = game.scene.getScene('Game');
      if (!scene.player || scene.currentLevelData?.id !== index + 1) {
        throw new Error(`Level ${index + 1} did not start`);
      }
      scene.player.body.enable = false;
      const unsupported = new Map<any, number>();
      for (let frame = 0; frame < 180; frame++) {
        step();
        if (frame % 10) continue;
        for (const enemy of scene.enemies.getChildren()) {
          if (!enemy.body?.enable || enemy.getData('noEdgeDetection') || enemy.getData('defeated')) continue;
          const b = enemy.body;
          const supported = scene.walkSurfaces.some((surface: any) => {
            const p = surface.body;
            return surface.visible && surface.active && p?.enable && !p.checkCollision.none && p.checkCollision.up &&
              !['lava', 'hidden', 'pipe'].includes(surface.platformType) &&
              b.right > p.left && b.left < p.right && p.top >= b.bottom - 6 && p.top <= b.bottom + 9;
          });
          const missed = supported ? 0 : (unsupported.get(enemy) ?? 0) + 1;
          unsupported.set(enemy, missed);
          if (missed === 4 && failures.length < 30)
            failures.push({ level: index + 1, type: enemy.getData('type'), x: b.x, bottom: b.bottom });
        }
      }
    }
    return failures;
  });
  expect(failures).toEqual([]);
});
