import { expect, test } from '@playwright/test';

test('world score reaches the game mixer and releases its room on level change', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  for (const levelIndex of [0, 84]) {
    await page.evaluate(index => {
      const game = (window as any).__game;
      game.scene.stop('Title');
      game.scene.stop('Game');
      game.scene.start('Game', { levelIndex: index });
    }, levelIndex);
    await page.waitForFunction(id => (window as any).__game.scene.getScene('Game').currentLevelData?.id === id, levelIndex + 1);
    await page.keyboard.press('Shift');
    await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').audioContext?.state === 'running');
    const biome = await page.evaluate(() => {
      const w = window as any;
      const scene = w.__game.scene.getScene('Game');
      if (w.oldScore?.reflections.length) throw Error('room still connected');
      w.oldScore = scene.musicPlayer;
      w.meter = scene.audioContext.createAnalyser();
      scene.audioMaster.connect(w.meter);
      return scene.musicPlayer.getBiome();
    });
    expect(biome).toBe(levelIndex === 0 ? 'grasslands' : 'castle-final');
    await page.waitForFunction(() => {
      const meter = (window as any).meter;
      const samples = new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(samples);
      return samples.some(v => Math.abs(v) > 0.005);
    });
  }
});
