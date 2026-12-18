import { expect, test, type Page } from '@playwright/test';

async function startAt(page: Page, levelIndex: number, x: number, top: number) {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(index => {
    (window as any).__game.scene.start('Game', { levelIndex: index, lives: 3, score: 0 });
  }, levelIndex);
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player?.body.blocked.down);
  await page.evaluate(({ x, top }) => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.player.body.reset(x, top - 32);
    scene.cameras.main.centerOn(x, top);
  }, { x, top });
  await page.waitForFunction(top => {
    const body = (window as any).__game.scene.getScene('Game').player.body;
    return body.blocked.down && Math.abs(body.bottom - top) < 1;
  }, top);
}

async function jump(page: Page, target: number, top: number, left = false) {
  const key = left ? 'ArrowLeft' : 'ArrowRight';
  await page.keyboard.down('z');
  await page.keyboard.down(key);
  await page.waitForFunction(({ target, left }) => {
    const x = (window as any).__game.scene.getScene('Game').player.x;
    return left ? x <= target + 9 : x >= target - 9;
  }, { target, left });
  await page.keyboard.up(key);
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player.body.blocked.down);
  await page.keyboard.up('z');
  await page.waitForFunction(() => !(window as any).__game.scene.getScene('Game').jumpState.wasDown);
  const feet = await page.evaluate(() => (window as any).__game.scene.getScene('Game').player.body.bottom);
  expect(feet).toBeCloseTo(top, 0);
}

test('6-2 climbs from the forest floor through the crown without sprint', async ({ page }) => {
  test.setTimeout(60000);
  await startAt(page, 31, 1376, 850);
  await jump(page, 1500, 720);
  await jump(page, 1700, 600);
  await jump(page, 1840, 480);
});

test('9-2 climbs all three piston caps after watching a full cycle', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  const landings = await page.evaluate(() => {
    const game = (window as any).__game, dt = 1000 / 60;
    game.loop.sleep();
    let time = performance.now();
    const step = () => game.headlessStep(time += dt, dt);
    game.scene.stop('Title');
    game.scene.start('Game', { levelIndex: 49, lives: 3, score: 0 });
    for (let i = 0; i < 5; i++) step();
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(1280, 804);
    for (let i = 0; i < 260; i++) {
      step();
      const elapsed = scene.pistonHall.elapsed;
      if (elapsed >= 3240 && elapsed % 3240 < 20) break;
    }
    const result = [];
    for (const [x, top] of [[1370, 678], [1550, 571], [1495, 472]]) {
      const right = x > scene.player.x;
      scene.cursors.right.isDown = right;
      scene.cursors.left.isDown = !right;
      scene.jumpKey.isDown = true;
      let airborne = false;
      for (let i = 0; i < 100; i++) {
        if (right ? scene.player.x >= x : scene.player.x <= x) {
          scene.cursors.right.isDown = scene.cursors.left.isDown = false;
          scene.jumpKey.isDown = false;
        }
        step();
        const body = scene.player.body;
        if (!body.blocked.down && !body.touching.down) airborne = true;
        if (airborne && (body.blocked.down || body.touching.down) &&
            Math.abs(body.bottom - top) < 5) break;
      }
      result.push(Math.round(scene.player.body.bottom));
      scene.cursors.right.isDown = scene.cursors.left.isDown = false;
      scene.jumpKey.isDown = false;
      step();
    }
    return result;
  });
  expect(landings).toHaveLength(3);
  for (const [i, top] of [678, 571, 472].entries()) expect(Math.abs(landings[i] - top)).toBeLessThan(5);
});

test('1-1 reveals the bud before contact and catches a missed flower on grass', async ({ page }) => {
  test.setTimeout(60000);
  await startAt(page, 0, 4350, 530);
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').bloomTrail.opening === 1);
  expect(await page.evaluate(() => (window as any).__game.scene.getScene('Game').bloomTrail.picked)).toBe(false);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').bloomTrail.picked);
  await page.keyboard.up('ArrowRight');
  await jump(page, 4650, 435);
  // Walk off the first petal into the gap below the second.
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => {
    const body = (window as any).__game.scene.getScene('Game').player.body;
    return body.blocked.down && Math.abs(body.bottom - 530) < 1;
  });
  await page.keyboard.up('ArrowRight');
  expect(await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return [scene.bloomTrail.landed, scene.lives];
  })).toEqual([1, 3]);
});
