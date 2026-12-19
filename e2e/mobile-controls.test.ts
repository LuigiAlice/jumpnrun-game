import { expect, test, type Page } from '@playwright/test';

const landscape = { width: 844, height: 390 };
test.use({ hasTouch: true, isMobile: true, viewport: landscape });

async function startLevel(page: Page) {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    const game = (window as any).__game;
    game.scene.stop('Title');
    game.scene.start('Game', { levelIndex: 0 });
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player?.body.blocked.down);
}

async function checkFit(page: Page) {
  await page.waitForFunction(() => {
    const rect = (window as any).__game.canvas.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && rect.left >= -1 && rect.top >= -1 &&
      rect.right <= innerWidth + 1 && rect.bottom <= innerHeight + 1 &&
      rect.width >= innerWidth - 2 && rect.height >= innerHeight - 2 &&
      Math.abs(rect.width / rect.height - (window as any).__game.canvas.width / (window as any).__game.canvas.height) < 0.01;
  });
  for (const action of ['right', 'jump']) {
    const button = page.locator('[data-action="' + action + '"]');
    await expect(button).toBeInViewport({ ratio: 0.99 });
    const bounds = await button.boundingBox();
    expect(Math.min(bounds!.width, bounds!.height)).toBeGreaterThanOrEqual(44);
  }
}

test('landscape fits the screen and keeps usable buttons after rotation', async ({ page }) => {
  await startLevel(page);
  await checkFit(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#rotate-phone')).toBeVisible();
  await page.waitForFunction(() => (window as any).__game.scene.isPaused('Game'));
  await page.setViewportSize({ width: 568, height: 320 });
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Game'));
  await checkFit(page);
  await page.setViewportSize(landscape);
  await checkFit(page);
});

test('touch gestures keep the viewport fixed in the menu and game', async ({ page }) => {
  await page.goto('http://localhost:5173');
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: [number, number][]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id: id + 1 })) });
  const viewport = () => page.evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const { scale, offsetLeft, offsetTop, width, height } = window.visualViewport!;
    return { scale, offsetLeft, offsetTop, width, height, scrollX, scrollY };
  });
  for (const screen of ['#touch-menu', '#touch-controls']) {
    await expect(page.locator(screen)).toBeVisible();
    const before = await viewport();
    expect(before.scale).toBe(1);
    expect(await page.evaluate(() => ['gesturestart', 'gesturechange'].every(type =>
      !document.dispatchEvent(new Event(type, { cancelable: true }))))).toBe(true);
    await touch('touchStart', [392, 80], [452, 80]);
    for (const gap of [50, 90, 150]) await touch('touchMove', [422 - gap, 80], [422 + gap, 80]);
    await touch('touchEnd');
    expect(await viewport()).toEqual(before);
    for (let i = 0; i < 2; i++) {
      await touch('touchStart', [422, 80]);
      await touch('touchEnd');
    }
    expect(await viewport()).toEqual(before);
    await touch('touchStart', [100, 160]);
    await touch('touchMove', [145, 110]);
    await touch('touchMove', [200, 60]);
    await touch('touchEnd');
    expect(await viewport()).toEqual(before);
    if (screen === '#touch-menu') await page.locator('#start-level').tap();
  }
});

test('two fingers run and jump together and release on touch end or cancellation', async ({ page }) => {
  await startLevel(page);
  const cdp = await page.context().newCDPSession(page);
  const points = await Promise.all(['right', 'jump'].map(async (action, id) => {
    const button = page.locator('[data-action="' + action + '"]');
    await expect(button).toBeVisible();
    const box = (await button.boundingBox())!;
    return { id: id + 1, x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points });
  await page.waitForFunction(() => {
    const velocity = (window as any).__game.scene.getScene('Game').player.body.velocity;
    return velocity.x > 0 && velocity.y < 0;
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => {
    const body = (window as any).__game.scene.getScene('Game').player.body;
    return body.velocity.x === 0 && body.blocked.down;
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points });
  await page.waitForFunction(() => {
    const velocity = (window as any).__game.scene.getScene('Game').player.body.velocity;
    return velocity.x > 0 && velocity.y < 0;
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player.body.velocity.x === 0);
});

test('touch menu starts the selected level, toggles sprint and returns from pause', async ({page}) => {
  await page.goto('http://localhost:5173');
  await page.locator('#next-world').tap();
  await page.locator('[data-level="2"]').tap();
  await expect(page.locator('#start-level')).toContainText('2–2');
  await page.locator('#start-level').tap();
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').currentLevelData?.id === 8);
  await page.locator('.sprint').tap();
  await expect(page.locator('.sprint')).toHaveAttribute('aria-pressed','true');
  await page.locator('.pause').tap();
  await page.waitForFunction(() => (window as any).__game.scene.isPaused('Game'));
  await page.getByText('Weiter', {exact:true}).tap();
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Game'));
  await page.locator('.pause').tap();
  await page.getByText('Levelwahl', {exact:true}).tap();
  await expect(page.locator('#touch-menu')).toBeVisible();
  await expect(page.locator('#touch-controls')).toHaveCount(0);
});

test('touch retry returns to the failed level with a single set of controls', async ({page}) => {
  await startLevel(page);
  await page.evaluate(() => {
    const game = (window as any).__game;
    game.scene.stop('Game');
    game.scene.start('GameOver', {levelIndex: 7});
  });
  await page.locator('#retry-level').tap();
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').currentLevelData?.id === 8);
  await expect(page.locator('#touch-controls')).toHaveCount(1);
  await expect(page.locator('#touch-results')).toHaveCount(0);
});

test('touch fullscreen persists from level selection into gameplay and exits on tap', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await expect(page.locator('#touch-menu')).toBeVisible();
  const toggle = page.locator('#fullscreen-toggle');
  await toggle.tap();
  await page.waitForFunction(() => document.fullscreenElement !== null);
  await page.locator('#start-level').tap();
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player?.body.blocked.down);
  expect(await page.evaluate(() => {
    const root = document.fullscreenElement;
    return !!root?.contains((window as any).__game.canvas) && root.contains(document.querySelector('#touch-controls'));
  })).toBe(true);
  await toggle.tap();
  await page.waitForFunction(() => document.fullscreenElement === null);
  await page.locator('[data-action="jump"]').tap();
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player.body.velocity.y < 0);
});
