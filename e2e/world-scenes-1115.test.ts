import { expect, test } from '@playwright/test';

test('12-4 opens the sand bowl ledge by pausing and earns its find by jumping', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => void (window as any).__game.scene.start('Game', { levelIndex: 69, lives: 3, score: 0 }));
  await page.waitForFunction(() => !!(window as any).__game.scene.getScene('Game').worldScenes1115);

  // Place the player at the start of the encounter. All subsequent actions use normal controls.
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.player.body.reset(1945, 1035);
    scene.cameras.main.centerOn(2000, 1080);
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').worldScenes1115.progress.step === 1);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player.body.center.x >= 2075);
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return scene.worldScenes1115.ledge.body.enable && scene.player.body.blocked.down;
  });
  const score = await page.evaluate(() => (window as any).__game.scene.getScene('Game').score);
  await page.keyboard.down('z');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').worldScenes1115.claimed);
  await page.keyboard.up('z');
  const result = await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return { score: scene.score, lives: scene.lives, bottom: scene.player.body.bottom };
  });
  expect(result.score).toBeGreaterThan(score);
  expect(result.lives).toBe(3);
  expect(result.bottom).toBeCloseTo(1005, 0);
});
