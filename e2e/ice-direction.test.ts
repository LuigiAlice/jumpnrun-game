import { expect, test } from '@playwright/test';

test('4-6 warns before the icicle and allows a retreat', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    (window as any).__game.scene.start('Game', { levelIndex: 23, lives: 3, score: 0 });
  });
  await page.waitForFunction(() => !!(window as any).__game.scene.getScene('Game').iceDirection);
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.enemies.getChildren().forEach((e: any) => e.destroy());
    scene.player.body.reset(1530, 608);
    scene.cameras.main.centerOn(1530, 640);
  });
  await page.waitForFunction(() => {
    const lane = (window as any).__game.scene.getScene('Game').iceDirection.lanes[0];
    return lane.age >= 0 && lane.age < 720;
  });
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player.x < 1440);
  await page.keyboard.up('ArrowLeft');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').iceDirection.lanes[0].age >= 1100);
  expect(await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return [scene.isDead, scene.lives, scene.iceDirection.lanes[0].hit];
  })).toEqual([false, 3, false]);
});
