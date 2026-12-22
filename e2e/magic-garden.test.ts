import { expect, test } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } });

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
  await page.getByRole('button', { name: '‹ Bilderbuch' }).tap();
  await expect(page.locator('#magic-garden')).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('milli.garden.rewards.v1')!).featherEquipped)).toBe(false);
});
