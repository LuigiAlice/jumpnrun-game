import { expect, test } from '@playwright/test';

test('11-1 follows the gold trim under the railing to the clock niche', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  const result = await page.evaluate(() => {
    const game = (window as any).__game, dt = 1000 / 60;
    game.loop.sleep();
    let time = performance.now();
    const step = () => game.headlessStep(time += dt, dt);
    game.scene.stop('Title');
    game.scene.start('Game', { levelIndex: 60, lives: 3, score: 0 });
    for (let i = 0; i < 5; i++) step();
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(1100, 604);
    for (let i = 0; i < 30; i++) step();
    const score = scene.score, progress: number[] = [scene.clockCornice.step];
    const moveTo = (x: number, jump: boolean) => {
      scene.cursors.right.isDown = true;
      scene.jumpKey.isDown = jump;
      for (let i = 0; i < 100; i++) {
        if (scene.player.x >= x) {
          scene.cursors.right.isDown = false;
          scene.jumpKey.isDown = false;
        }
        step();
      }
      progress.push(scene.clockCornice.step);
    };
    moveTo(1300, true);
    moveTo(1450, false);
    for (const x of [1700, 1830, 2010, 2190]) moveTo(x, true);
    return { progress, reward: scene.score >= score + 500, alive: !scene.isDead, lives: scene.lives };
  });
  expect(result).toEqual({ progress: [1, 2, 3, 4, 5, 6, 7], reward: true, alive: true, lives: 3 });
});
