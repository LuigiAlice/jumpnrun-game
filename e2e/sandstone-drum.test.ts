import { expect, test } from '@playwright/test';

test('12-3 rolls, carries a rider, locks and opens a jump to the side step', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    (window as any).__game.scene.start('Game', { levelIndex: 68, lives: 3, score: 0 });
  });
  await page.waitForFunction(() => !!(window as any).__game.scene.getScene('Game').sandstoneDrum);
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.enemies.getChildren().forEach((enemy: any) => enemy.destroy());
    scene.makeInvincible(60000);
    scene.player.body.reset(2650, 704);
    scene.cameras.main.centerOn(2870, 704);
  });
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').sandstoneDrum.age >= 0);
  await page.keyboard.up('ArrowRight');

  // Place the player just above the moving crown, then let Arcade land naturally.
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.player.body.reset(scene.sandstoneDrum.zone.x + 20, 640);
  });
  await page.waitForFunction(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return scene.sandstoneDrum.riding && Math.abs(scene.player.body.bottom - 672) < 4;
  }, undefined, { timeout: 30000 });
  const start = await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return { drumX: scene.sandstoneDrum.zone.x, playerX: scene.player.x };
  });
  await page.waitForFunction(({ drumX }) => {
    const scene = (window as any).__game.scene.getScene('Game');
    return scene.sandstoneDrum.riding && scene.sandstoneDrum.zone.x - drumX >= 15;
  }, start, { timeout: 30000 });
  const carried = await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return { drumX: scene.sandstoneDrum.zone.x, playerX: scene.player.x };
  });
  expect(Math.abs((carried.playerX - start.playerX) - (carried.drumX - start.drumX))).toBeLessThan(5);

  await page.keyboard.down('z');
  await page.waitForFunction(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return !scene.sandstoneDrum.riding && scene.player.body.velocity.y < -300 &&
      scene.player.body.bottom < 660;
  }, undefined, { timeout: 30000 });
  await page.keyboard.up('z');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').sandstoneDrum.age >= 2300,
    undefined, { timeout: 30000 });
  expect(await page.evaluate(() => (window as any).__game.scene.getScene('Game').sandstoneDrum.zone.x)).toBe(3210);

  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.player.body.reset(3210, 640);
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').sandstoneDrum.riding);
  await page.keyboard.down('z');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player.x >= 3450,
    undefined, { timeout: 30000 });
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    const feet = scene.player.body.bottom;
    return (scene.player.body.blocked.down || scene.player.body.touching.down) &&
      (Math.abs(feet - 602) < 4 || Math.abs(feet - 628) < 4);
  }, undefined, { timeout: 30000 });
  await page.keyboard.up('z');
  expect(await page.evaluate(() => (window as any).__game.scene.getScene('Game').lives)).toBe(3);
});
