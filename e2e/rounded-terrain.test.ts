import { expect, test } from '@playwright/test';

test('exposed terrain corners are rounded while bodies and shared seams stay intact', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => void (window as any).__game.scene.start('Game', { levelIndex: 0 }));
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').currentLevelData?.id === 1);
  const first = await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    const floors = scene.solidPlatforms.getChildren().filter((p: any) => p.platformType === 'grass');
    const floor = floors[0], joined = floors[1];
    const canvas = floor.texture.getSourceImage() as HTMLCanvasElement;
    const alpha = (x: number, y: number) => canvas.getContext('2d')!.getImageData(x, y, 1, 1).data[3];
    const mover = scene.movingPlatforms.getChildren()[0];
    return { corner: alpha(0, 0), interior: alpha(16, 16), joinedType: joined.type,
      body: [floor.body.width, floor.body.height], size: [floor.displayWidth, floor.displayHeight],
      moverRounded: mover.texture.key.startsWith('terrain-rounded:') };
  });
  expect(first).toEqual({ corner: 0, interior: 255, joinedType: 'TileSprite',
    body: [500, 270], size: [500, 270], moverRounded: true });

  await page.evaluate(() => {
    const game = (window as any).__game;
    game.scene.stop('Game');
    game.scene.start('Game', { levelIndex: 89 });
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').currentLevelData?.id === 90);
  const wide = await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    const floor = scene.solidPlatforms.getChildren().find((p: any) => p.displayWidth === 4400);
    (window as any).__oldTerrainMask = scene.terrainMasks[0];
    return [!!floor.mask, floor.body.width, floor.body.height];
  });
  expect(wide).toEqual([true, 4400, 40]);
  await page.evaluate(() => {
    const game = (window as any).__game;
    game.scene.stop('Game');
    game.scene.start('Game', { levelIndex: 0 });
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').currentLevelData?.id === 1);
  expect(await page.evaluate(() => (window as any).__oldTerrainMask.mask.geometryMask)).toBeNull();
});
