import { test, expect } from '@playwright/test';

test('gold mushroom grants one life across a level restart', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await expect(page).toHaveTitle('Milli und das Zauberkörbchen');
  await page.evaluate(() => { (window as any).__game.scene.getScene('Title').scene.start('Game', {levelIndex: 0}); });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player?.body.blocked.down);
  const before = await page.evaluate(() => {
    const s = (window as any).__game.scene.getScene('Game');
    const gold = s.coins.getChildren().filter((c: any) => c.getData('golden'));
    gold[0].setPosition(s.player.x, s.player.y).refreshBody();
    return { count: gold.length, lives: s.lives, finds: s.coinCount };
  });
  expect(before.count).toBe(1);
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').goldCollected);
  await page.evaluate(() => {
    const s = (window as any).__game.scene.getScene('Game');
    (window as any).oldHero = s.player;
    s.restartLevel();
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player !== (window as any).oldHero);
  expect(await page.evaluate(() => {
    const s = (window as any).__game.scene.getScene('Game');
    return [s.lives, s.coinCount, s.basket.texture.key, s.coins.getChildren().every((c: any) =>
      c.texture.key.startsWith('find_grasslands') && !c.getData('golden'))];
  })).toEqual([before.lives + 1, before.finds + 1, 'basket_1', true]);
});
