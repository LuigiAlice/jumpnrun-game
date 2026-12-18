import { expect, test, type Page } from '@playwright/test';

async function startLandmarkLevel(page: Page, id: number) {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(levelId => {
    (window as any).__game.scene.start('Game', { levelIndex: levelId - 1, lives: 3, score: 0 });
  }, id);
  await page.waitForFunction(() => !!(window as any).__game.scene.getScene('Game').middleMovingLandmarks);
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.enemies.getChildren().forEach((enemy: any) => enemy.destroy());
    scene.makeInvincible(60000);
  });
}

for (const id of [45, 52, 56]) {
  test(`L${id} lands on and rides the moving landmark, then jumps clear`, async ({ page }) => {
    test.setTimeout(60000);
    await startLandmarkLevel(page, id);
    if (id === 45) {
      await page.evaluate(() => {
        const scene = (window as any).__game.scene.getScene('Game');
        scene.player.body.reset(2800, 400);
        scene.cameras.main.centerOn(2920, 470);
      });
      await page.waitForFunction(() =>
        (window as any).__game.scene.getScene('Game').middleMovingLandmarks.coconutAge >= 1340,
      );
    }

    await page.evaluate(() => {
      const scene = (window as any).__game.scene.getScene('Game');
      const { pose } = scene.middleMovingLandmarks.landings[0];
      scene.player.body.reset(pose.x, pose.top - 64);
      scene.cameras.main.centerOn(pose.x, pose.top);
    });
    await page.waitForFunction(() => {
      const scene = (window as any).__game.scene.getScene('Game');
      const landing = scene.middleMovingLandmarks.landings[0];
      return landing.riding && Math.abs(scene.player.body.bottom - landing.pose.top) < 4;
    }, undefined, { timeout: 30000 });

    const start = await page.evaluate(() => {
      const scene = (window as any).__game.scene.getScene('Game');
      const { pose } = scene.middleMovingLandmarks.landings[0];
      return { x: pose.x, top: pose.top, playerX: scene.player.x, playerY: scene.player.y };
    });
    await page.waitForFunction(({ start, id }) => {
      const scene = (window as any).__game.scene.getScene('Game');
      const { pose, riding } = scene.middleMovingLandmarks.landings[0];
      const distance = id === 56 ? Math.abs(pose.x - start.x) : Math.abs(pose.top - start.top);
      return riding && distance >= (id === 45 ? 1.1 : 12);
    }, { start, id }, { timeout: 30000 });
    const end = await page.evaluate(() => {
      const scene = (window as any).__game.scene.getScene('Game');
      const { pose } = scene.middleMovingLandmarks.landings[0];
      return { x: pose.x, top: pose.top, playerX: scene.player.x, playerY: scene.player.y,
        feet: scene.player.body.bottom, lives: scene.lives };
    });
    expect(end.lives).toBe(3);
    expect(Math.abs((end.playerX - start.playerX) - (end.x - start.x))).toBeLessThan(5);
    expect(Math.abs((end.playerY - start.playerY) - (end.top - start.top))).toBeLessThan(5);
    expect(Math.abs(end.feet - end.top)).toBeLessThan(5);

    await page.keyboard.down('z');
    await page.waitForFunction(() => {
      const scene = (window as any).__game.scene.getScene('Game');
      const { pose, riding } = scene.middleMovingLandmarks.landings[0];
      return !riding && scene.player.body.velocity.y < -300 && scene.player.body.bottom < pose.top - 12;
    }, undefined, { timeout: 30000 });
    await page.keyboard.up('z');
  });
}
