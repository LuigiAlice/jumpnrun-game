import { expect, test, type Page } from '@playwright/test';

async function startAtTrigger(page: Page, index: number) {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(idx => {
    (window as any).__game.scene.start('Game', { levelIndex: idx, lives: 3, score: 0 });
  }, index);
  await page.waitForFunction(() => !!(window as any).__game?.scene.getScene('Game').middleDirection);
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    const event = scene.currentLevelData.stageEvents[0];
    const x = event.trigger.x + event.trigger.w / 2 - 22;
    const top = event.trigger.y + event.trigger.h;
    scene.enemies.getChildren().forEach((enemy: any) => enemy.destroy());
    scene.makeInvincible(60000);
    scene.player.body.reset(x, top - 32);
    scene.cameras.main.centerOn(x, top);
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').middleDirection.age >= 0);
}

test('6-1 rolls the acorn into a usable one-way step', async ({ page }) => {
  test.setTimeout(60000);
  await startAtTrigger(page, 30);
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').middleDirection.acornLanding.body.enable);
  const x = await page.evaluate(() => (window as any).__game.scene.getScene('Game').middleDirection.x);
  await page.keyboard.down('z');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(target => (window as any).__game.scene.getScene('Game').player.x >= target, x + 34);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('z');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').middleDirection.acornLanded);
  expect(await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return [scene.player.body.blocked.down, scene.middleDirection.acornLanded, scene.lives];
  })).toEqual([true, true, 3]);
});

test('6-6 shows a warning before the branch falls and resets its cycle', async ({ page }) => {
  test.setTimeout(60000);
  await startAtTrigger(page, 35);
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    const direction = scene.middleDirection;
    scene.player.body.reset(direction.x + 120, direction.y - 32);
  });
  await page.waitForFunction(() => {
    const age = (window as any).__game.scene.getScene('Game').middleDirection.branchAge;
    return age >= 0 && age < 900;
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').middleDirection.branchAge >= 1700);
  expect(await page.evaluate(() => (window as any).__game.scene.getScene('Game').isDead)).toBe(false);
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').middleDirection.branchAge >= 3100);
});

test('8-6 carries the buoy landings with the rising water surface', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    (window as any).__game.scene.start('Game', { levelIndex: 47, lives: 3, score: 0 });
  });
  await page.waitForFunction(() => !!(window as any).__game.scene.getScene('Game').risingBuoys);
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.enemies.getChildren().forEach((enemy: any) => enemy.destroy());
    scene.makeInvincible(60000);
    const water = scene.platforms.getChildren().find((p: any) => p.getData('risingLava'));
    // Move the existing water surface for a fast, deterministic check of the binding.
    water.y -= 200;
    water.body.updateFromGameObject();
    scene.player.body.reset(7840, 590);
    scene.cameras.main.centerOn(7840, 680);
  });
  await page.waitForFunction(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    const buoy = scene.risingBuoys.buoys[0];
    const water = scene.platforms.getChildren().find((p: any) => p.getData('risingLava'));
    return buoy.top === Math.round(Math.min(780, water.body.y) - 18) &&
      buoy.landed && scene.player.body.blocked.down;
  });
  expect(await page.evaluate(() => (window as any).__game.scene.getScene('Game').lives)).toBe(3);
});

test('6-5 kicks a real shell into the hollow trunk', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    (window as any).__game.scene.start('Game', { levelIndex: 34, lives: 3, score: 0 });
  });
  await page.waitForFunction(() => !!(window as any).__game.scene.getScene('Game').middleDirection);
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    const shell = scene.enemies.getChildren().find((e: any) => e.getData('type') === 'koopa' && Math.abs(e.x - 3900) < 120);
    scene.enemies.getChildren().filter((e: any) => e !== shell).forEach((e: any) => e.destroy());
    shell.setVelocityX(0);
    scene.testShell = shell;
    scene.player.body.reset(shell.x, shell.y - 100);
    scene.cameras.main.centerOn(shell.x, shell.y);
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').testShell.getData('state') === 'shell_idle');
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.player.body.reset(scene.testShell.x - 60, 648);
  });
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').testShell.getData('state') === 'shell_moving');
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').middleDirection.shellReward);
  expect(await page.evaluate(() => (window as any).__game.scene.getScene('Game').testShell.getData('state'))).toBe('shell_idle');
});
