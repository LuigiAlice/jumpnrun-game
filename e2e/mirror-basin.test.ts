import { expect, test } from '@playwright/test';

test('12-4 opens the mirrored niche and reaches it with two jumps', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  const result = await page.evaluate(() => {
    const game = (window as any).__game, dt = 1000 / 60;
    game.loop.sleep();
    let time = performance.now();
    const step = () => game.headlessStep(time += dt, dt);
    game.scene.stop('Title');
    game.scene.start('Game', { levelIndex: 69, lives: 3, score: 0 });
    for (let i = 0; i < 5; i++) step();
    const scene = game.scene.getScene('Game');
    // Begin at the basin, clear of the question block above its left edge.
    scene.player.body.reset(2350, 1244);
    for (let i = 0; i < 100; i++) step();
    const revealed = scene.mirrorBasin.state.revealed;
    const score = scene.score;
    scene.jumpKey.isDown = true;
    for (let i = 0; i < 55; i++) step();
    const ledge = Math.abs(scene.player.body.bottom - 1158) < 5 && scene.player.body.blocked.down;
    scene.jumpKey.isDown = false;
    step();
    scene.jumpKey.isDown = true;
    scene.cursors.right.isDown = true;
    for (let i = 0; i < 70; i++) {
      if (scene.player.x >= 2525) {
        scene.cursors.right.isDown = false;
        scene.jumpKey.isDown = false;
      }
      step();
    }
    return { revealed, ledge, found: scene.mirrorBasin.state.found,
      reward: scene.score >= score + 500, alive: !scene.isDead, lives: scene.lives };
  });
  expect(result).toEqual({ revealed: true, ledge: true, found: true, reward: true, alive: true, lives: 3 });
});
