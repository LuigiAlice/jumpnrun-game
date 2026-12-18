import { expect, test } from '@playwright/test';

test('climbs the three flowers with ordinary jumps and earns the summit reward', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => void (window as any).__game.scene.start('Game', { levelIndex: 0, lives: 3, score: 0 }));
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player?.body.blocked.down);

  const flowers = await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    const { bud, flowers } = scene.currentLevelData.bloomTrail;
    // Start at the discovery. From here on all movement uses keyboard and Arcade collisions.
    scene.player.body.reset(bud.x, bud.y);
    scene.cameras.main.centerOn(bud.x, bud.y);
    return flowers as { x: number; y: number }[];
  });
  await page.waitForFunction(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return scene.bloomTrail.picked && scene.player.body.blocked.down;
  });
  const startingScore = await page.evaluate(() => (window as any).__game.scene.getScene('Game').score);
  for (const [index, flower] of flowers.entries()) {
    await page.keyboard.down('z');
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(x => (window as any).__game.scene.getScene('Game').player.x >= x - 12, flower.x);
    await page.keyboard.up('ArrowRight');
    await page.waitForFunction(step => {
      const scene = (window as any).__game.scene.getScene('Game');
      return scene.bloomTrail.landed === step && scene.player.body.blocked.down;
    }, index + 1);
    const bottom = await page.evaluate(() => (window as any).__game.scene.getScene('Game').player.body.bottom);
    expect(bottom).toBeCloseTo(flower.y, 0);
    await page.keyboard.up('z');
    await page.waitForFunction(() => !(window as any).__game.scene.getScene('Game').jumpState.wasDown);
  }
  const result = await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return { score: scene.score, lives: scene.lives, finished: scene.isTransitioning };
  });
  expect(result).toEqual({ score: startingScore + 500, lives: 3, finished: false });
});
