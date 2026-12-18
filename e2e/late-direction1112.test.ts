import { expect, test } from '@playwright/test';

test('12-5 warns and collides with the falling stamp', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    (window as any).__game.scene.start('Game', { levelIndex: 70, lives: 3, score: 0 });
  });
  await page.waitForFunction(() => !!(window as any).__game.scene.getScene('Game').lateDirection1112);
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.enemies.getChildren().forEach((e: any) => e.destroy());
    scene.player.body.reset(5350, 704);
    scene.cameras.main.centerOn(5350, 736);
  });
  await page.waitForFunction(() => {
    const s = (window as any).__game.scene.getScene('Game');
    return s.lateDirection1112.stampAge >= 0 && s.lateDirection1112.stampAge < 700;
  });
  expect(await page.evaluate(() => (window as any).__game.scene.getScene('Game').isDead)).toBe(false);
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').lateDirection1112.stampHit >= 0);
});
