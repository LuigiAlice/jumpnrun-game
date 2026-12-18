import { expect, test, type Page } from '@playwright/test';

async function start(page: Page, levelIndex: number) {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(index => {
    (window as any).__game.scene.start('Game', { levelIndex: index, lives: 3, score: 0 });
  }, levelIndex);
  await page.waitForFunction(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return scene.scene.isActive() && scene.lateDirection15 && scene.player?.body.blocked.down;
  });
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.enemies.clear(true, true);
    scene.makeInvincible(60000);
  });
}

test('15-4 rings the tower bell on successive real balcony landings', async ({ page }) => {
  test.setTimeout(60000);
  await start(page, 87);
  const ramp = await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    const p = scene.lateDirection15.balconies[0];
    const top = p.y - p.h / 2;
    scene.player.body.reset(p.x, top - 32);
    scene.cameras.main.centerOn(p.x, top);
    return { top, nextX: scene.lateDirection15.balconies[1].x,
      nextTop: scene.lateDirection15.balconies[1].y - scene.lateDirection15.balconies[1].h / 2 };
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').lateDirection15.lastBalcony === 0);
  await page.keyboard.down('z');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(x => (window as any).__game.scene.getScene('Game').player.x >= x - 35, ramp.nextX);
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').lateDirection15.lastBalcony === 1);
  await page.keyboard.up('z');
  const landed = await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return { bottom: scene.player.body.bottom, dead: scene.isDead, lives: scene.lives };
  });
  expect(landed.bottom).toBeCloseTo(ramp.nextTop, 0);
  expect([landed.dead, landed.lives]).toEqual([false, 3]);
});

test('15-5 keeps the 33-coin gate closed until enough coins are collected', async ({ page }) => {
  test.setTimeout(60000);
  await start(page, 88);
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.coinCount = 12;
    scene.player.body.reset(scene.goal.x - 45, scene.goal.y - 20);
  });
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').lastLockedGoalNotice >= 0);
  await page.keyboard.up('ArrowRight');
  const locked = await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return { transitioning: scene.isTransitioning, text: scene.goalRequirementText.text, gate: scene.currentLevelData.coinGoal };
  });
  expect(locked).toEqual({ transitioning: false, text: expect.stringContaining('21 Münzen'), gate: 33 });
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.player.body.reset(scene.goal.x - 140, scene.goal.y - 20);
    scene.coinCount = 33;
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').coinGateOpen);
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.player.body.reset(scene.goal.x - 45, scene.goal.y - 20);
  });
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').isTransitioning);
  await page.keyboard.up('ArrowRight');
});
