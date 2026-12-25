import { expect, test, type Page } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } });

async function checkMenuButtons(page: Page) {
  const gate = page.getByRole('button', { name: /Zaubergarten öffnen/ });
  const diary = page.locator('#open-diary');
  await expect(gate).toContainText('Zaubergarten öffnen');
  await expect(gate).toBeInViewport({ ratio: 1 });
  await expect(diary).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => document.fonts.ready);
  const a = (await gate.boundingBox())!;
  const b = (await diary.boundingBox())!;
  expect(Math.abs(a.y + a.height / 2 - b.y - b.height / 2)).toBeLessThan(5);
  expect(a.x >= b.x + b.width || b.x >= a.x + a.width).toBe(true);
  return { gate, diary };
}

test.describe('desktop', () => {
  test.use({ hasTouch: false, isMobile: false, viewport: { width: 1200, height: 800 } });

  test('desktop garden gate opens by click and Enter and restores keyboard focus', async ({ page }) => {
    await page.goto('http://localhost:5173');
    const { gate } = await checkMenuButtons(page);
    const garden = page.locator('#magic-garden');
    const before = await page.evaluate(() => JSON.stringify(localStorage));
    await gate.click();
    await expect(garden.locator('[data-world]')).toHaveCount(15);
    await page.keyboard.press('Escape');
    await expect(garden).toHaveCount(0);
    await expect(gate).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(garden).toBeVisible();
    await expect(page.locator('#diary')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(gate).toBeFocused();
    expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(before);
  });
});

test.describe('small phone landscape', () => {
  test.use({ viewport: { width: 568, height: 320 } });

  test('touch garden gate fits beside the diary with a completed world', async ({ page }) => {
    const save = JSON.stringify({
      version: 1, completed: [0, 1, 2, 3, 4, 5], variants: {}, resumeIndex: 6, lastCompletedIndex: 3,
    });
    await page.addInitScript(data => localStorage.setItem('milli.campaign.v1', data), save);
    await page.goto('http://localhost:5173');
    await page.locator('#last-completed').tap();
    const { gate, diary } = await checkMenuButtons(page);
    await expect(gate.locator('img')).toBeVisible();
    await expect(gate.locator('small')).toContainText('Vogelnest');
    await expect(page.locator('#continue-level')).toBeInViewport({ ratio: 1 });
    await gate.tap();
    await expect(page.locator('#magic-garden [data-world]')).toHaveCount(15);
    await page.locator('.garden-exit').tap();
    await diary.tap();
    await expect(page.locator('#diary [data-entry]')).toHaveCount(6);
    await page.locator('#diary-close').tap();
    await expect(gate).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('milli.campaign.v1'))).toBe(save);
  });
});

test('garden gate shows an earned piece illustration and stays neutral on an empty save', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await expect(page.locator('#garden-gate img')).toBeHidden();
  await expect(page.locator('#garden-gate small')).toContainText('0/90');

  await page.evaluate(() => localStorage.setItem('milli.campaign.v1', JSON.stringify({
    version: 1, completed: [3], variants: {}, resumeIndex: 4, lastCompletedIndex: 3,
  })));
  await page.reload();
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await expect(page.locator('#garden-gate img')).toBeVisible();
  await expect(page.locator('#garden-gate small')).toHaveText('Vogelnest');
  const gateImage = await page.locator('#garden-gate img').getAttribute('src');

  await page.locator('#garden-gate').tap();
  const samePieceArt = await page.locator('#magic-garden [data-world="1"] .garden-land svg').evaluate((svg, source) => {
    const template = document.createElement('template');
    template.innerHTML = decodeURIComponent((source as string).split(',')[1]);
    return svg.isEqualNode(template.content.firstElementChild);
  }, gateImage);
  expect(samePieceArt).toBe(true);
});

test('garden opens from the album and starts a selected level without changing progress', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('milli.campaign.v1', JSON.stringify({
      version: 1, completed: [0, 1, 2, 3, 4, 5], variants: {}, resumeIndex: 6, lastCompletedIndex: 5,
    }));
    localStorage.setItem('milli.garden.rewards.v1', JSON.stringify({
      version: 1, crystals: [], geeseRescued: true, featherCap: true, featherEquipped: true,
      secretExit: false, medals: [], encounters: [],
    }));
  });
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.locator('#garden-gate').tap();
  await expect(page.locator('#magic-garden [data-world]')).toHaveCount(15);
  await page.locator('#magic-garden [data-world="1"]').tap();
  await expect(page.locator('.garden-song')).toBeVisible();
  await page.locator('[data-piece="1-2"]').tap();
  await expect(page.locator('.garden-hint')).toContainText('Apfelbaum');
  await page.locator('.garden-play').tap();
  await page.waitForFunction(() => (window as any).__game?.scene.getScene('Game').currentLevelData?.id === 2);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('milli.campaign.v1')!).resumeIndex)).toBe(6);
});

test('garden can be closed and the feather cap can be removed', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('milli.garden.rewards.v1', JSON.stringify({
    version: 1, crystals: [], geeseRescued: true, featherCap: true, featherEquipped: true,
    secretExit: false, medals: [], encounters: [],
  })));
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.locator('#garden-gate').tap();
  await page.getByRole('button', { name: 'Federkappe ablegen' }).tap();
  await page.getByRole('button', { name: '‹ Hauptmenü' }).tap();
  await expect(page.locator('#magic-garden')).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('milli.garden.rewards.v1')!).featherEquipped)).toBe(false);
});

test('short landscape keeps all menu actions clear of fullscreen with both routes earned', async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 270 });
  await page.addInitScript(() => localStorage.setItem('milli.campaign.v1', JSON.stringify({
    version: 1, completed: [24, 25, 26, 27, 28, 29], variants: { 29: ['upper', 'lower'] },
    lastCompletedIndex: 29, resumeIndex: 30,
  })));
  await page.goto('http://localhost:5173');
  await page.locator('#last-completed').tap();
  const { gate } = await checkMenuButtons(page);
  await expect(page.locator('#album-variant')).toBeVisible();
  await expect(page.locator('#touch-menu .selection')).toBeInViewport({ ratio: 1 });
  const blocked = await page.locator('#touch-menu button:visible').evaluateAll(buttons =>
    buttons.filter(button => {
      const rect = button.getBoundingClientRect();
      return button.scrollWidth > button.clientWidth + 1 || button.scrollHeight > button.clientHeight + 1 ||
        !button.contains(document.elementFromPoint(rect.right - 9, rect.top + 9));
    }).map(button => button.id || button.textContent));
  expect(blocked).toEqual([]);
  await gate.tap();
  await expect(page.locator('#magic-garden [data-world="15"]')).toBeInViewport({ ratio: 1 });
});
