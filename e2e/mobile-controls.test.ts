import { expect, test, type Page } from '@playwright/test';

const landscape = { width: 844, height: 390 };
test.use({ hasTouch: true, isMobile: true, viewport: landscape });

async function startLevel(page: Page, levelIndex = 0) {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(index => {
    const game = (window as any).__game;
    game.scene.stop('Title');
    game.scene.start('Game', { levelIndex: index });
  }, levelIndex);
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player?.body.blocked.down);
}

async function holdTouch(page: Page, action: string, whileHeld: () => Promise<void>) {
  const button = page.locator(`[data-action="${action}"]`);
  await expect(button).toBeVisible();
  const box = (await button.boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ id: 1, x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  });
  try {
    await whileHeld();
  } finally {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
  }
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

test('left and right touch arrows have equal hit areas in landscape', async ({ page }) => {
  await startLevel(page);
  for (const viewport of [landscape, { width: 568, height: 320 }, { width: 932, height: 430 }, { width: 1024, height: 768 }]) {
    await page.setViewportSize(viewport);
    const left = page.locator('[data-action="left"]');
    const right = page.locator('[data-action="right"]');
    await expect(left).toBeInViewport({ ratio: 0.99 });
    await expect(right).toBeInViewport({ ratio: 0.99 });
    const [leftBox, rightBox] = await Promise.all([left.boundingBox(), right.boundingBox()]);
    expect(leftBox!.width).toBeCloseTo(rightBox!.width, 2);
    expect(leftBox!.height).toBeCloseTo(rightBox!.height, 2);
    expect(leftBox!.width).toBeCloseTo(leftBox!.height, 2);
    expect(Math.min(leftBox!.width, leftBox!.height)).toBeGreaterThanOrEqual(60);
    for (const action of ['left', 'right', 'jump', 'fire']) {
      const box = await page.locator(`[data-action="${action}"]`).boundingBox();
      expect(box).not.toBeNull();
      expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(60);
      expect(viewport.height - box!.y - box!.height).toBeGreaterThanOrEqual(15);
    }
    const arrows = await page.evaluate(() => {
      const shape = (direction: string) => {
        const button = document.querySelector(`[data-action="${direction}"]`)!;
        const style = getComputedStyle(button, '::before');
        const transform = new DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform);
        return { width: parseFloat(style.width), height: parseFloat(style.height), clip: style.clipPath,
          content: style.content, scaleX: transform.a, scaleY: transform.d };
      };
      return { left: shape('left'), right: shape('right') };
    });
    expect(arrows.left.content).not.toBe('none');
    expect(arrows.left.width).toBeGreaterThan(0);
    expect(arrows.left.height).toBeGreaterThan(0);
    expect(arrows.left.width).toBeCloseTo(arrows.right.width, 2);
    expect(arrows.left.height).toBeCloseTo(arrows.right.height, 2);
    expect(arrows.left.clip).toBe(arrows.right.clip);
    expect(arrows.left.clip).not.toBe('none');
    expect(arrows.left.scaleX).toBeCloseTo(-arrows.right.scaleX, 2);
    expect(arrows.left.scaleY).toBeCloseTo(arrows.right.scaleY, 2);
  }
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

test('touch shows contextual actions only near a pipe or vine', async ({ page }) => {
  await startLevel(page);
  await expect(page.locator('[data-action="up"], [data-action="down"]')).toHaveCount(0);
  for (const action of ['enter', 'climbUp', 'climbDown']) {
    await expect(page.locator(`[data-action="${action}"]`)).toBeHidden();
  }
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.enemies.clear(true, true);
    const warp = scene.currentLevelData.pipeWarps[0];
    const lip = scene.currentLevelData.platforms.find((p: any) =>
      p.type === 'pipe_top' && p.x === warp.pipeX && p.y === warp.pipeY);
    scene.player.body.reset(lip.x, lip.y - lip.h / 2 - 30);
    scene.player.setVelocity(0, 100);
  });
  await expect(page.locator('[data-action="enter"]')).toBeVisible();
  await expect(page.locator('[data-action="climbUp"]')).toBeHidden();
  await expect(page.locator('[data-action="climbDown"]')).toBeHidden();
  await holdTouch(page, 'enter', async () => {
    await page.waitForFunction(() => {
      const scene = (window as any).__game.scene.getScene('Game');
      return scene.isTransitioning || scene.levelIndex === 2;
    });
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').levelIndex === 2);
});

test('touch holds and releases vine climbing and can jump off', async ({ page }) => {
  await startLevel(page, 3);
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    const vine = scene.currentLevelData.vines[0];
    scene.enemies.clear(true, true);
    scene.spikes.clear(true, true);
    scene.currentLevelData.windZones = [];
    scene.player.body.reset(vine.x, vine.y - 60);
    scene.player.setVelocity(0, 0);
    scene.touchVineStartY = scene.player.y;
  });
  await expect(page.locator('[data-action="enter"]')).toBeHidden();
  await expect(page.locator('[data-action="climbDown"]')).toBeVisible();
  await holdTouch(page, 'climbUp', async () => {
    await page.waitForFunction(() => {
      const scene = (window as any).__game.scene.getScene('Game');
      return scene.classicElements.isClimbing && scene.player.y < scene.touchVineStartY - 10;
    });
  });
  await page.waitForFunction(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return scene.classicElements.isClimbing && scene.player.body.velocity.y === 0;
  });
  const startY = await page.evaluate(() => (window as any).__game.scene.getScene('Game').player.y);
  await holdTouch(page, 'climbDown', async () => {
    await page.waitForFunction(y => {
      const scene = (window as any).__game.scene.getScene('Game');
      return scene.classicElements.isClimbing && scene.player.y > y + 10;
    }, startY);
  });
  await page.waitForFunction(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return scene.classicElements.isClimbing && scene.player.body.velocity.y === 0;
  });
  await page.locator('[data-action="jump"]').tap();
  await page.waitForFunction(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return !scene.classicElements.isClimbing && scene.player.body.allowGravity;
  });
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

test('touch sprint changes actual movement speed', async ({ page }) => {
  await startLevel(page);
  await page.locator('.sprint').tap();
  await holdTouch(page, 'right', async () => {
    await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player.body.velocity.x >= 399);
  });
  await page.locator('.sprint').tap();
  await expect(page.locator('.sprint')).toHaveAttribute('aria-pressed', 'false');
  await holdTouch(page, 'right', async () => {
    await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player.body.velocity.x === 300);
  });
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
