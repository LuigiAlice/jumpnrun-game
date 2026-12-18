import { expect, test } from '@playwright/test';

test('all 90 levels start, settle and accept a jump and a run', async ({ page }) => {
  test.setTimeout(300000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    const game = (window as any).__game;
    game.loop.sleep();
    (window as any).__testClock = performance.now();
    game.scene.stop('Title');
  });
  // Use short batches so Chromium can report errors between level starts.
  for (let first = 1; first <= 90; first += 10) {
    const results = await page.evaluate((start: number) => {
      const game = (window as any).__game;
      const dt = 1000 / 60;
      const step = () => {
        (window as any).__testClock += dt;
        game.headlessStep((window as any).__testClock, dt);
        if (game.scene.isActive('Game')) game.scene.getScene('Game').cameras.main.preRender();
      };
      const results = [];
      for (let id = start; id < start + 10; id++) {
        game.scene.stop('Game');
        game.scene.start('Game', { levelIndex: id - 1, lives: 3, score: 0 });
        for (let i = 0; i < 10 && (!game.scene.isActive('Game') ||
          game.scene.getScene('Game').currentLevelData?.id !== id); i++) step();
        const scene = game.scene.getScene('Game');
        if (!game.scene.isActive('Game') || scene.currentLevelData?.id !== id || !scene.player?.body) {
          results.push({ id, error: 'level did not start' });
          continue;
        }
        const body = scene.player.body;
        for (let i = 0; i < 120 && !body.blocked.down && !body.touching.down && !scene.isDead; i++) step();
        const grounded = body.blocked.down || body.touching.down;
        const x = scene.player.x;
        scene.cursors.right.isDown = true;
        scene.jumpKey.isDown = true;
        let jumped = false;
        for (let i = 0; i < 15 && !scene.isDead; i++) {
          step();
          if (body.velocity.y < -100) jumped = true;
        }
        results.push({ id, grounded, jumped, moved: scene.player.x > x,
          alive: !scene.isDead, finite: Number.isFinite(body.bottom) });
        scene.cursors.right.isDown = false;
        scene.jumpKey.isDown = false;
      }
      return results;
    }, first);
    for (const result of results) {
      expect(result, `L${result.id}`).toEqual({ id: result.id, grounded: true,
        jumped: true, moved: true, alive: true, finite: true });
    }
  }
  expect(errors).toEqual([]);
});
