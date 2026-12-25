import { expect, test } from '@playwright/test';

test('one Escape returns from the Kleinplanet, and the next Escape opens the title', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    const game = (window as any).__game;
    game.scene.stop('Title');
    game.scene.start('Game', { levelIndex: 79 });
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player?.body?.enable);

  const before = await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    const room = scene.lateSetpieces;
    const pocket = room.pocket;
    const player = scene.player;
    const body = player.body;
    const offsetX = body.center.x - player.x;
    const offsetY = body.bottom - player.y;
    player.setPosition(pocket.x + 26 - offsetX, pocket.floor - offsetY);
    body.updateFromGameObject();
    body.blocked.down = true;
    body.touching.down = true;
    room.interact(true);
    return { active: room.inRoom, x: player.x, y: player.y, score: scene.score, lives: scene.lives, timeLeft: scene.timeLeft };
  });
  expect(before.active).toBe(true);

  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !(window as any).__game.scene.getScene('Game').lateSetpieces.inRoom);
  const after = await page.evaluate(() => {
    const game = (window as any).__game;
    const scene = game.scene.getScene('Game');
    return { active: game.scene.isActive('Game'), room: scene.lateSetpieces.inRoom,
      x: scene.player.x, y: scene.player.y, score: scene.score, lives: scene.lives, timeLeft: scene.timeLeft };
  });
  expect(after).toMatchObject({ active: true, room: false, x: before.x, y: before.y,
    score: before.score, lives: before.lives, timeLeft: before.timeLeft });

  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', {
    key: 'Escape', repeat: true, bubbles: true,
  })));
  expect(await page.evaluate(() => (window as any).__game.scene.isActive('Game'))).toBe(true);

  await page.keyboard.press('Escape');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Title'));
});

test('one Escape returns from the Perlenkammer in 8-2 without ending the run', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    const game = (window as any).__game;
    game.scene.stop('Title');
    game.scene.start('Game', { levelIndex: 43 });
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player?.body?.enable);

  const before = await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    const encounters = scene.gardenEncounters;
    const player = scene.player;
    const body = player.body;
    const setGround = (x: number, floor: number) => {
      const offsetX = body.center.x - player.x;
      const offsetY = body.bottom - player.y;
      player.setPosition(x - offsetX, floor - offsetY);
      body.updateFromGameObject();
      body.setVelocity(0, 0);
      body.blocked.down = true;
      body.touching.down = true;
    };
    const input = { left: false, right: false, jump: false };
    setGround(1920, 580);
    for (let i = 0; i < 6; i++) encounters.update(100, input);
    setGround(2050, 580);
    encounters.update(16, input);
    return { active: encounters.inChamber, x: player.x, y: player.y,
      score: scene.score, lives: scene.lives, timeLeft: scene.timeLeft };
  });
  expect(before.active).toBe(true);

  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !(window as any).__game.scene.getScene('Game').gardenEncounters.inChamber);
  const after = await page.evaluate(() => {
    const game = (window as any).__game;
    const scene = game.scene.getScene('Game');
    return { active: game.scene.isActive('Game'), chamber: scene.gardenEncounters.inChamber,
      x: scene.player.x, y: scene.player.y, score: scene.score, lives: scene.lives, timeLeft: scene.timeLeft };
  });
  expect(after).toMatchObject({ active: true, chamber: false, x: before.x, y: before.y,
    score: before.score, lives: before.lives, timeLeft: before.timeLeft });
});

test.describe('touch room return', () => {
test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } });

test('touch Back closes an open room and exposes its matching accessible name', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    const game = (window as any).__game;
    game.scene.stop('Title');
    game.scene.start('Game', { levelIndex: 79 });
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player?.body?.enable);
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    const room = scene.lateSetpieces;
    const pocket = room.pocket;
    const player = scene.player;
    const body = player.body;
    const offsetX = body.center.x - player.x;
    const offsetY = body.bottom - player.y;
    player.setPosition(pocket.x + 26 - offsetX, pocket.floor - offsetY);
    body.updateFromGameObject();
    body.blocked.down = true;
    body.touching.down = true;
    room.interact(true);
  });

  const back = page.getByRole('button', { name: 'Zurück', exact: true });
  await expect(back).toBeVisible();
  await expect(back).toHaveText('Zurück');
  await page.locator('#fullscreen-toggle').tap();
  await page.waitForFunction(() => document.fullscreenElement !== null);
  await page.keyboard.press('Escape');
  // Headless Chromium can leave native fullscreen unchanged on synthetic keypresses.
  // The game must defer to the browser and keep the room open in either case.
  if (await page.evaluate(() => !!document.fullscreenElement)) await page.locator('#fullscreen-toggle').tap();
  await page.waitForFunction(() => document.fullscreenElement === null);
  await expect(back).toBeVisible();
  await back.tap();
  await page.waitForFunction(() => !(window as any).__game.scene.getScene('Game').lateSetpieces.inRoom);
  await expect(back).toBeHidden();
  expect(await page.evaluate(() => (window as any).__game.scene.isActive('Game'))).toBe(true);
});
});
