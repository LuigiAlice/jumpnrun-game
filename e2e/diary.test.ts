import { expect, test } from '@playwright/test';

test.describe('desktop', () => {
  test.use({ viewport: { width: 1200, height: 800 } });

  test('desktop diary opens by click and T and selects a level without starting it', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
    await page.keyboard.press('ArrowDown');
    const open = page.getByRole('button', { name: /Tagebuch öffnen/ });
    await expect(open).toBeVisible();
    await open.click();
    const diary = page.locator('#diary');
    await expect(diary.locator('[data-entry]')).toHaveCount(6);
    await expect(diary.locator('[data-entry="6"]')).toBeVisible();
    await page.locator('#diary-next').click();
    await expect(diary.locator('[data-entry="12"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(diary).toBeHidden();

    await page.keyboard.press('t');
    await expect(diary.locator('[data-entry="6"]')).toBeVisible();
    await page.locator('#diary-prev').click();
    await diary.locator('[data-entry="4"]').click();
    await expect(diary).toBeHidden();
    expect(await page.evaluate(() => {
      const scenes = (window as any).__game.scene;
      const title = scenes.getScene('Title');
      return [scenes.isActive('Title'), scenes.isActive('Game'), title.selectedBiome, title.selectedLevel];
    })).toEqual([true, false, 0, 4]);
    expect(await page.evaluate(() => localStorage.getItem('milli.campaign.v1'))).toBeNull();
  });
});

test.describe('phone landscape', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } });

  test('touch diary stays readable, restores focus and preserves progress', async ({ page }) => {
    const save = JSON.stringify({
      version: 1, completed: [6], variants: { 6: ['seen'] }, resumeIndex: 7, lastCompletedIndex: 6,
    });
    await page.addInitScript(data => localStorage.setItem('milli.campaign.v1', data), save);
    await page.goto('http://localhost:5173');
    const open = page.locator('#touch-menu button#open-diary');
    await expect(open).toContainText('Tagebuch öffnen');
    await page.evaluate(() => document.fonts.ready);
    await expect(open).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#continue-level')).toBeInViewport({ ratio: 1 });
    expect(await page.locator('#touch-menu .selection, #open-diary').evaluateAll(elements =>
      elements.every(el => el.scrollWidth <= el.clientWidth + 1))).toBe(true);

    await open.tap();
    const diary = page.locator('#diary');
    await expect(diary.locator('[data-entry]')).toHaveCount(6);
    await expect(diary.locator('[data-entry="6"] img')).toBeVisible();
    await expect(diary.locator('[data-entry="6"]')).toContainText('Geschafft');
    await expect(diary.locator('[data-entry="7"]')).toContainText('Noch offen');
    await expect(diary.locator('[data-entry="6"]')).toBeInViewport({ ratio: 1 });
    await expect(diary.locator('[data-entry="11"]')).toBeInViewport({ ratio: 1 });
    await page.locator('#diary-close').tap();
    await expect(open).toBeFocused();
    await open.tap();
    await page.locator('#diary-next').tap();
    await diary.locator('[data-entry="14"]').tap();
    await expect(diary).toBeHidden();
    await expect(page.locator('#world-select')).toHaveValue('2');
    await expect(page.locator('#touch-menu [data-level="3"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#continue-level')).toHaveText('Weiter · 2-2');
    expect(await page.evaluate(() => localStorage.getItem('milli.campaign.v1'))).toBe(save);
  });
});

test('small landscape screen fits a complete world, both routes and all diary pages', async ({ browser }) => {
  const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 568, height: 320 } });
  try {
    await page.addInitScript(() => localStorage.setItem('milli.campaign.v1', JSON.stringify({
      version: 1, completed: [24, 25, 26, 27, 28, 29], variants: { 29: ['upper', 'lower'] },
      resumeIndex: 30, lastCompletedIndex: 29,
    })));
    await page.goto('http://localhost:5173');
    await page.locator('#last-completed').tap();
    await expect(page.locator('#album-variant')).toBeVisible();
    await expect(page.locator('#touch-menu .selection')).toBeInViewport({ ratio: 1 });
    await page.locator('#open-diary').tap();
    await expect(page.locator('[data-entry="29"]')).toContainText('unten');
    await page.evaluate(() => document.fonts.ready);
    const clipped = await page.locator('#diary').evaluate(dialog => {
      const badPages = [];
      for (let i = 0; i < 15; i++) {
        if (dialog.scrollHeight > dialog.clientHeight || dialog.scrollWidth > dialog.clientWidth)
          badPages.push(dialog.querySelector('h3')?.textContent);
        dialog.querySelector<HTMLButtonElement>('#diary-next')!.click();
      }
      return badPages;
    });
    expect(clipped).toEqual([]);
  } finally {
    await page.close();
  }
});
