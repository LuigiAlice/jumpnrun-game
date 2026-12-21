import { expect, test } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } });

test('album records real finishes and continues without losing progress on replay', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await expect(page.locator('#continue-level')).toBeHidden();
  await page.locator('#start-level').tap();
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').currentLevelData?.id === 1);
  await page.evaluate(() => (window as any).__game.scene.getScene('Game').reachGoal());
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').currentLevelData?.id === 2);
  await page.locator('.pause').tap();
  await page.getByText('Levelwahl', { exact: true }).tap();
  await expect(page.locator('#continue-level')).toHaveText('Weiter · 1-2');
  await expect(page.locator('[data-level="1"] img')).toBeVisible();
  await expect(page.locator('[data-level="2"] img')).toBeHidden();

  await page.locator('[data-level="1"]').tap();
  await page.locator('#start-level').tap();
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').currentLevelData?.id === 1);
  await page.evaluate(() => (window as any).__game.scene.getScene('Game').reachGoal());
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').currentLevelData?.id === 2);
  await page.locator('.pause').tap();
  await page.getByText('Levelwahl', { exact: true }).tap();
  await page.reload();
  await expect(page.locator('#continue-level')).toHaveText('Weiter · 1-2');
  await page.locator('#continue-level').tap();
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').currentLevelData?.id === 2);
});

test('album switches between observed upper and lower routes', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => localStorage.setItem('milli.campaign.v1', JSON.stringify({
    version: 1, completed: [29], variants: { 29: ['upper', 'lower'] },
    resumeIndex: 30, lastCompletedIndex: 29,
  })));
  await page.reload();
  await page.locator('#world-select').selectOption('4');
  await page.locator('[data-level="6"]').tap();
  await expect(page.locator('.album-caption')).toContainText('unten');
  const before = await page.locator('[data-level="6"] img').getAttribute('src');
  await page.locator('#album-variant').tap();
  await expect(page.locator('.album-caption')).toContainText('oben');
  await expect(page.locator('[data-level="6"] img')).not.toHaveAttribute('src', before!);
});
