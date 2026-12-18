import { expect, test } from '@playwright/test';

test('9-1 follows the moving parcel, lands on its stack and collects the label', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    (window as any).__game.scene.start('Game', { levelIndex: 48, lives: 3, score: 0 });
  });
  await page.waitForFunction(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return scene.parcelRoute && scene.player?.body.blocked.down;
  });
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.enemies.clear(true, true);
    scene.makeInvincible(60000);
    scene.player.body.reset(2600, 520 - 32);
    scene.cameras.main.centerOn(2600, 520);
    // Seek to the start of the first belt, then let game time drive the parcel.
    scene.parcelRoute.elapsed = 1400;
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').parcelRoute.lastPhase === 'outgoing');
  const first = await page.evaluate(() => {
    const route = (window as any).__game.scene.getScene('Game').parcelRoute;
    return { x: route.moving.x, time: route.elapsed, speed: route.plan.firstSpeed };
  });
  await page.waitForFunction(time => (window as any).__game.scene.getScene('Game').parcelRoute.elapsed >= time + 300, first.time);
  const later = await page.evaluate(() => {
    const route = (window as any).__game.scene.getScene('Game').parcelRoute;
    return { x: route.moving.x, time: route.elapsed, phase: route.lastPhase };
  });
  expect(later.phase).toBe('outgoing');
  expect(later.x - first.x).toBeCloseTo((later.time - first.time) * first.speed / 1000, 1);

  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    const route = scene.parcelRoute;
    const plan = route.plan;
    const start = plan.first[0].left + 22;
    const exit = plan.first[plan.first.length - 1].right + 22;
    route.elapsed = 550 + 650 + (exit - start) / plan.firstSpeed * 1000 +
      (3820 - exit) / 180 * 1000 + 150 / 180 * 1000 + 700 + 420 + 40;
    scene.player.body.reset(4040, 624 - 60);
    scene.cameras.main.centerOn(4040, 624);
  });
  await page.waitForFunction(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return scene.parcelRoute.cap.body.enable && scene.player.body.blocked.down &&
      Math.abs(scene.player.body.bottom - 624) < 1;
  });
  expect(await page.evaluate(() => (window as any).__game.scene.getScene('Game').lives)).toBe(3);

  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    // Stand just past the question block so the jump can reach the label above it.
    scene.player.body.reset(4530, 560 - 32);
    scene.cameras.main.centerOn(4530, 560);
  });
  await page.waitForFunction(() => {
    const body = (window as any).__game.scene.getScene('Game').player.body;
    return body.blocked.down && Math.abs(body.bottom - 560) < 1;
  });
  await page.keyboard.down('z');
  await page.keyboard.down('ArrowRight');
  try {
    await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').parcelRoute.collected);
  } finally {
    await page.keyboard.up('ArrowRight');
    await page.keyboard.up('z');
  }
  expect(await page.evaluate(() => (window as any).__game.scene.getScene('Game').parcelRoute.label.text)).toBe('ERFASST');
});
