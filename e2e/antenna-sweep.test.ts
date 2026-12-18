import { expect, test } from '@playwright/test';

test('14-4 brushes the antenna ring while walking off the upper deck', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => void (window as any).__game.scene.start('Game', { levelIndex: 81, lives: 3, score: 0 }));
  await page.waitForFunction(() => !!(window as any).__game.scene.getScene('Game').antennaSweep);
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    // Begin on the authored high deck. The fall uses ordinary keyboard input.
    scene.player.body.reset(4500, 168);
    scene.cameras.main.centerOn(4500, 200);
  });
  await page.waitForFunction(() => {
    const body = (window as any).__game.scene.getScene('Game').player.body;
    return body.blocked.down && Math.abs(body.bottom - 200) < 1;
  });
  const score = await page.evaluate(() => (window as any).__game.scene.getScene('Game').score);
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').antennaSweep.received);
  await page.keyboard.up('ArrowLeft');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player.body.blocked.down);
  expect(await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return [scene.score, Math.round(scene.player.body.bottom), scene.lives];
  })).toEqual([score + 500, 280, 3]);
});
