import { expect, test } from '@playwright/test';

test('a jump on the forest main path triggers its response and records it once', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    (window as any).__game.scene.start('Game', { levelIndex: 30, lives: 3, score: 0 });
  });
  await page.waitForFunction(() => !!(window as any).__game.scene.getScene('Game').worldScenes0610);
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    const site = scene.worldScenes0610.site;
    scene.enemies.getChildren().forEach((enemy: any) => enemy.destroy());
    scene.makeInvincible(60000);
    scene.player.body.reset(site.x, site.y - 32);
    scene.cameras.main.centerOn(site.x, site.y);
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player.body.blocked.down);
  expect(await page.evaluate(() => (window as any).__game.scene.getScene('Game').worldScenes0610.hasResponded)).toBe(false);
  await page.keyboard.down('z');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').worldScenes0610.hasResponded);
  await page.keyboard.up('z');
  expect(await page.evaluate(() => (window as any).__game.scene.getScene('Game').score)).toBe(500);
});
