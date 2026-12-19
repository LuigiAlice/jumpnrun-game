import { expect, test } from '@playwright/test';

test('L45 start islands have a reachable recovery floor', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  const result = await page.evaluate(() => {
    const game = (window as any).__game;
    game.loop.sleep();
    game.scene.stop('Title');
    game.scene.start('Game', { levelIndex: 44 });
    let clock = performance.now();
    const step = () => {
      clock += 1000 / 60;
      game.headlessStep(clock, 1000 / 60);
      if (game.scene.isActive('Game')) game.scene.getScene('Game').cameras.main.preRender();
    };
    for (let i = 0; i < 10 && !game.scene.isActive('Game'); i++) step();
    const scene = game.scene.getScene('Game');
    scene.enemies.clear(true, true);
    scene.cursors.right.isDown = true;
    let deepest = scene.player.body.bottom;
    for (let i = 0; i < 240 && scene.player.x < 1050 && !scene.isDead; i++) {
      step();
      deepest = Math.max(deepest, scene.player.body.bottom);
    }
    return { x: scene.player.x, deepest, alive: !scene.isDead,
      grounded: scene.player.body.blocked.down || scene.player.body.touching.down };
  });
  expect(result.alive).toBe(true);
  expect(result.x).toBeGreaterThanOrEqual(1050);
  expect(result.deepest).toBeLessThanOrEqual(685);
  expect(result.grounded).toBe(true);
});

test('visible terrain has a matching player collider in all 90 levels', async ({ page }) => {
  test.setTimeout(300000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    const game = (window as any).__game;
    game.loop.sleep();
    game.scene.stop('Title');
    (window as any).__terrainClock = performance.now();
  });

  for (let first = 1; first <= 90; first += 5) {
    const problems = await page.evaluate((start: number) => {
      const game = (window as any).__game;
      const step = () => {
        (window as any).__terrainClock += 1000 / 60;
        game.headlessStep((window as any).__terrainClock, 1000 / 60);
        if (game.scene.isActive('Game')) game.scene.getScene('Game').cameras.main.preRender();
      };
      const issues: string[] = [];
      for (let id = start; id < start + 5; id++) {
        game.scene.stop('Game');
        game.scene.start('Game', { levelIndex: id - 1 });
        const scene = game.scene.getScene('Game');
        for (let i = 0; i < 10 && (!game.scene.isActive('Game') || scene.currentLevelData?.id !== id); i++) step();
        if (!game.scene.isActive('Game') || scene.currentLevelData?.id !== id) {
          issues.push(`L${id}: level did not start`);
          continue;
        }
        // Arcade promotes newly registered colliders from its pending queue on the next step.
        step();
        const groups = [scene.solidPlatforms, scene.platforms];
        const colliders = scene.physics.world.colliders.getActive();
        const objects = new Map<string, { object: any; group: any }>();
        for (const group of groups) {
          for (const object of group.getChildren()) {
            const type = object.getData('sourcePlatformType');
            if (type) objects.set(`${type}:${object.getData('sourcePlatformX')}:${object.getData('sourcePlatformY')}`, { object, group });
          }
        }
        for (const p of scene.currentLevelData.platforms) {
          // Hidden blocks and lava are not ordinary landing surfaces.
          if (p.type === 'hidden' || p.type === 'lava') continue;
          const entry = objects.get(`${p.type}:${p.x}:${p.y}`);
          const body = entry?.object.body;
          const label = `L${id} ${p.type} at ${p.x},${p.y}`;
          if (!body?.enable || !body.checkCollision.up || body.checkCollision.none) {
            issues.push(`${label}: missing top collision`);
            continue;
          }
          const expected = [p.x - p.w / 2, p.x + p.w / 2, p.y - p.h / 2, p.y + p.h / 2];
          const actual = [body.left, body.right, body.top, body.bottom];
          // Rasterized terrain textures can round fractional widths by less than a pixel.
          if (actual.some((value, i) => Math.abs(value - expected[i]) > 0.5)) {
            issues.push(`${label}: body ${actual.join(',')} differs from terrain ${expected.join(',')}`);
          }
          const indexed = scene.physics.world.staticTree.search({
            minX: p.x - 0.1, maxX: p.x + 0.1, minY: body.top, maxY: body.top + 0.1,
          }).includes(body);
          const collides = colliders.some((c: any) => c.active && !c.overlapOnly &&
            ((c.object1 === scene.player && c.object2 === entry!.group) ||
              (c.object2 === scene.player && c.object1 === entry!.group)));
          if (!indexed || !collides) issues.push(`${label}: not indexed or not connected to player`);
        }
      }
      return issues;
    }, first);
    expect(problems, `Levels ${first}–${first + 4}`).toEqual([]);
  }
});
