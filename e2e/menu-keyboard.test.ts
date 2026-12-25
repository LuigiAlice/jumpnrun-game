import { expect, test } from '@playwright/test';

test('desktop arrows choose a level and Enter starts it', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => page.evaluate(() => {
    const title = (window as any).__game.scene.getScene('Title');
    return [title.selectedBiome, title.selectedLevel];
  })).toEqual([2, 0]);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => {
    const game = (window as any).__game;
    return game.scene.isActive('Game') && game.scene.getScene('Game').levelIndex === 12;
  });
});

test('arrow repeats navigate the open garden while held and Escape returns to the title', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.keyboard.press('g');
  await expect(page.locator('#magic-garden')).toBeVisible();
  await expect(page.locator('#magic-garden [data-world="1"]')).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#magic-garden [data-world="6"]')).toBeFocused();
  await page.evaluate(() => document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', {
    key: 'ArrowDown', bubbles: true, repeat: true,
  })));
  await expect(page.locator('#magic-garden [data-world="11"]')).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(page.locator('#magic-garden')).toHaveCount(0);
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Title'));
});

test('R retries the failed level with three lives and zero score', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    const game = (window as any).__game;
    game.scene.stop('Title');
    game.scene.start('GameOver', { levelIndex: 12, victory: false, score: 900, coins: 5 });
  });
  await page.waitForFunction(() => {
    const scene = (window as any).__game.scene.getScene('GameOver');
    return scene.canRestart === true;
  });

  await page.keyboard.press('r');
  await page.waitForFunction(() => {
    const game = (window as any).__game;
    const scene = game.scene.getScene('Game');
    return game.scene.isActive('Game') && scene.levelIndex === 12 && scene.lives === 3 && scene.score === 0;
  });
});

test.describe('touch menu with a keyboard', () => {
  test.use({ hasTouch: true, viewport: { width: 844, height: 390 } });

  test('arrows move focus and Enter launches the focused level', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.goto('http://localhost:5173');
    await expect(page.locator('#touch-menu [data-level="1"]')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#touch-menu [data-level="2"]')).toBeFocused();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => {
      const game = (window as any).__game;
      return game.scene.isActive('Game') && game.scene.getScene('Game').levelIndex === 7;
    });
    expect(errors).toEqual([]);
  });
});
