import { expect, test } from '@playwright/test';

test('1-1 records real flower landings with keyboard input', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => void (window as any).__game.scene.start('Game', { levelIndex: 0, lives: 3, score: 0 }));
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player?.body.blocked.down);
  const flowers = await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    // Place the player on the safe meadow. All subsequent movement uses keys.
    scene.player.body.reset(4350, 498);
    scene.cameras.main.centerOn(4350, 530);
    return scene.currentLevelData.bloomTrail.flowers as { x: number; y: number }[];
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player.body.blocked.down);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').bloomTrail.picked);
  await page.keyboard.up('ArrowRight');

  for (const [index, flower] of flowers.entries()) {
    await page.keyboard.down('z');
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(x => (window as any).__game.scene.getScene('Game').player.x >= x - 12, flower.x);
    await page.keyboard.up('ArrowRight');
    await page.waitForFunction(step => {
      const scene = (window as any).__game.scene.getScene('Game');
      return scene.worldScenes0105.visited.has(step) && scene.player.body.blocked.down;
    }, index);
    const bottom = await page.evaluate(() => (window as any).__game.scene.getScene('Game').player.body.bottom);
    expect(bottom).toBeCloseTo(flower.y, 0);
    await page.keyboard.up('z');
    await page.waitForFunction(() => !(window as any).__game.scene.getScene('Game').jumpState.wasDown);
  }
  expect(await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return [scene.worldScenes0105.complete, scene.lives];
  })).toEqual([true, 3]);
});
