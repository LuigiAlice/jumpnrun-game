import { expect, test } from '@playwright/test';

for (const touch of [false, true]) {
  test.describe(touch ? 'phone landscape' : 'desktop', () => {
    test.use({ hasTouch: touch, isMobile: touch,
      viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 860 } });

    test('keeps the goal hint clear of the title and status values in 9-5', async ({ page }) => {
      await page.goto('http://localhost:5173');
      await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
      await page.evaluate(() => {
        const game = (window as any).__game;
        game.scene.stop('Title');
        game.scene.start('Game', { levelIndex: 52, coinCount: 12, lives: 2, score: 1600 });
      });
      await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').worldValText?.text === '9-5');
      const { width, height, boxes } = await page.evaluate(() => {
        const scene = (window as any).__game.scene.getScene('Game');
        const fields = [scene.levelTitle, scene.coinGateText, scene.scoreValText, scene.coinValText,
          scene.worldValText, scene.timerValText, scene.livesValText];
        const boxes = fields.map(field => {
          const { left, right, top, bottom } = field.getBounds();
          return { left, right, top, bottom, text: field.text, color: field.style.color, visible: field.visible };
        });
        return { width: scene.scale.width, height: scene.scale.height, boxes };
      });
      expect(boxes[0].text).toContain('Robot Rampage');
      expect(boxes[1].text).toContain('12');
      for (const [i, box] of boxes.slice(0, 2).entries()) {
        expect(box.visible).toBe(true);
        expect(Math.min(box.left, box.top, width - box.right, height - box.bottom)).toBeGreaterThanOrEqual(0);
        const [r, g, b] = box.color.slice(1).match(/../g).map((hex: string) => parseInt(hex, 16));
        expect(0.299 * r + 0.587 * g + 0.114 * b).toBeLessThan(128);
        for (const other of boxes.slice(i + 1)) {
          const gap = Math.max(other.left - box.right, box.left - other.right,
            other.top - box.bottom, box.top - other.bottom);
          expect(gap, `${box.text} / ${other.text}`).toBeGreaterThan(0);
        }
      }
    });
  });
}
