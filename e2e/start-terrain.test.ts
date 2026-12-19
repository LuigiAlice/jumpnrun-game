import { expect, test } from '@playwright/test';

test('all 90 starts support small, big and fire Milli', async ({ page }) => {
  test.setTimeout(300000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    const game = (window as any).__game;
    game.loop.sleep();
    game.scene.stop('Title');
    (window as any).__startClock = performance.now();
  });

  const allIssues: string[] = [];
  for (let first = 1; first <= 90; first += 5) {
    const issues = await page.evaluate((start: number) => {
      const game = (window as any).__game;
      const step = () => {
        (window as any).__startClock += 1000 / 60;
        game.headlessStep((window as any).__startClock, 1000 / 60);
        if (game.scene.isActive('Game')) game.scene.getScene('Game').cameras.main.preRender();
      };
      const issues: string[] = [];
      for (let id = start; id < start + 5; id++) {
        for (const form of ['small', 'big', 'fire']) {
          game.scene.stop('Game');
          game.scene.start('Game', {
            levelIndex: id - 1, lives: 3,
            isPlayerBig: form !== 'small', isPlayerFire: form === 'fire',
          });
          const scene = game.scene.getScene('Game');
          for (let i = 0; i < 10 && (!game.scene.isActive('Game') || scene.currentLevelData?.id !== id); i++) step();
          if (!game.scene.isActive('Game') || scene.currentLevelData?.id !== id || !scene.player?.body) {
            issues.push(`L${id} ${form}: level did not start`);
            continue;
          }
          // Isolate terrain from enemies, hazards and block side collisions.
          scene.enemies.clear(true, true);
          scene.springs.clear(true, true);
          scene.spikes.clear(true, true);
          scene.questionBlocks.clear(true, true);
          const body = scene.player.body;
          let stable = 0;
          let support: any[] = [];
          for (let i = 0; i < 90 && stable < 5 && !scene.isDead; i++) {
            step();
            support = scene.currentLevelData.platforms.filter((p: any) =>
              p.type !== 'hidden' && p.type !== 'lava' &&
              Math.abs(p.y - p.h / 2 - body.bottom) <= 2 &&
              scene.player.x >= p.x - p.w / 2 && scene.player.x <= p.x + p.w / 2);
            stable = (body.blocked.down || body.touching.down) && support.length ? stable + 1 : 0;
          }
          const lowestStart = scene.currentLevelData.playerStart.y + 16 + 32 + 2;
          if (scene.isDead || stable < 5 || body.bottom > lowestStart) {
            issues.push(`L${id} ${form}: unsafe spawn (bottom=${body.bottom}, stable=${stable})`);
            continue;
          }
          const initialBottom = body.bottom;
          const initialX = scene.player.x;
          // Stay on the first supporting surface. Other routes may deliberately
          // require a jump beyond its edge.
          const right = Math.max(...support.map((p: any) => p.x + p.w / 2));
          const target = Math.max(initialX, Math.min(initialX + 160, right - 25));
          scene.cursors.right.isDown = true;
          let deepest = initialBottom;
          for (let i = 0; i < 90 && scene.player.x < target && !scene.isDead; i++) {
            step();
            deepest = Math.max(deepest, body.bottom);
          }
          scene.cursors.right.isDown = false;
          if (scene.isDead || scene.player.x < target || deepest > initialBottom + 8 ||
            !(body.blocked.down || body.touching.down)) {
            issues.push(`L${id} ${form}: lost starting surface (x=${scene.player.x}, bottom=${deepest}, start=${initialBottom})`);
          }
        }
      }
      return issues;
    }, first);
    allIssues.push(...issues);
  }
  expect(allIssues).toEqual([]);
  expect(errors).toEqual([]);
});

test('L46 missed first stair jump lands on the coastal recovery floor', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  const results = await page.evaluate(() => {
    const game = (window as any).__game;
    game.loop.sleep();
    game.scene.stop('Title');
    let clock = performance.now();
    const step = () => {
      clock += 1000 / 60;
      game.headlessStep(clock, 1000 / 60);
      if (game.scene.isActive('Game')) game.scene.getScene('Game').cameras.main.preRender();
    };
    const results = [];
    for (const form of ['small', 'big', 'fire']) {
      game.scene.stop('Game');
      game.scene.start('Game', {
        levelIndex: 45, lives: 3, isPlayerBig: form !== 'small', isPlayerFire: form === 'fire',
      });
      const scene = game.scene.getScene('Game');
      for (let i = 0; i < 10 && (!game.scene.isActive('Game') || scene.currentLevelData?.id !== 46); i++) step();
      scene.enemies.clear(true, true);
      scene.springs.clear(true, true);
      scene.spikes.clear(true, true);
      scene.questionBlocks.clear(true, true);
      const body = scene.player.body;
      for (let i = 0; i < 60 && !body.blocked.down && !body.touching.down && !scene.isDead; i++) step();
      scene.cursors.right.isDown = true;
      let deepest = body.bottom;
      for (let i = 0; i < 240 && scene.player.x < 1100 && !scene.isDead; i++) {
        step();
        deepest = Math.max(deepest, body.bottom);
      }
      scene.cursors.right.isDown = false;
      results.push({ form, x: scene.player.x, deepest, alive: !scene.isDead,
        grounded: body.blocked.down || body.touching.down });
    }
    return results;
  });
  for (const result of results) {
    expect(result.alive, result.form).toBe(true);
    expect(result.x, result.form).toBeGreaterThanOrEqual(1100);
    expect(result.deepest, result.form).toBeLessThanOrEqual(705);
    expect(result.grounded, result.form).toBe(true);
  }
});
