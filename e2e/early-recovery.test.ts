import { expect, test } from '@playwright/test';

test('missed first climbs land on reachable recovery ground', async ({ page }) => {
  test.setTimeout(180000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  const results = await page.evaluate(() => {
    const game = (window as any).__game;
    game.loop.sleep();
    game.scene.stop('Title');
    let clock = performance.now();
    const step = () => {
      clock += 1000 / 60;
      game.headlessStep(clock, 1000 / 60);
      if (game.scene.isActive('Game')) game.scene.getScene('Game').cameras.main.preRender();
    };
    const routes = [
      [4, 1400, 740], [11, 750, 740], [22, 1900, 800], [43, 1030, 620],
      [46, 1100, 700], [61, 1100, 720], [61, 2000, 780], [75, 1400, 860],
    ];
    const results = [];
    for (const [id, target, floor] of routes) {
      for (const large of [false, true]) {
        game.scene.stop('Game');
        game.scene.start('Game', { levelIndex: id - 1, lives: 3, isPlayerBig: large });
        const scene = game.scene.getScene('Game');
        for (let i = 0; i < 10 && (!game.scene.isActive('Game') || scene.currentLevelData?.id !== id); i++) step();
        // Test the terrain independently of hazards and automatic spring launches.
        scene.enemies.clear(true, true);
        scene.springs.clear(true, true);
        scene.spikes.clear(true, true);
        scene.questionBlocks.clear(true, true);
        const body = scene.player.body;
        for (let i = 0; i < 90 && !body.blocked.down && !body.touching.down && !scene.isDead; i++) step();
        scene.cursors.right.isDown = true;
        let blockedAtStair = false;
        for (let i = 0; i < 500 && scene.player.x < target && !scene.isDead; i++) {
          step();
          // The tall form meets the solid first mansion stair at its side.
          if (id === 61 && large && target === 2000 && scene.player.x >= 1740 && body.blocked.right) {
            blockedAtStair = true;
            break;
          }
        }
        scene.cursors.right.isDown = false;
        for (let i = 0; i < 45 && !scene.isDead; i++) step();
        results.push({ id, large, target, x: scene.player.x, reached: scene.player.x >= target || blockedAtStair, alive: !scene.isDead,
          grounded: body.blocked.down || body.touching.down, bottom: body.bottom, floor });
      }
    }
    return results;
  });
  for (const result of results) {
    const label = `L${result.id} ${result.large ? 'big' : 'small'} at ${result.x} toward ${result.target}`;
    expect(result.reached, label).toBe(true);
    expect(result.alive, label).toBe(true);
    expect(result.grounded, label).toBe(true);
    expect(result.bottom, label).toBeLessThanOrEqual(result.floor + 2);
  }
});

test('recovery floors lead back to the upper steps', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  const results = await page.evaluate(() => {
    const game = (window as any).__game;
    game.loop.sleep();
    game.scene.stop('Title');
    let clock = performance.now();
    const step = () => {
      clock += 1000 / 60;
      game.headlessStep(clock, 1000 / 60);
      if (game.scene.isActive('Game')) game.scene.getScene('Game').cameras.main.preRender();
    };
    const results = [];
    for (const [id, floorX, jumpX, stepTop] of [
      [43, 1030, 1030, 510], [46, 1100, 1170, 530], [61, 1700, 1830, 650], [75, 1400, 1400, 740],
    ]) {
      game.scene.stop('Game');
      game.scene.start('Game', { levelIndex: id - 1, lives: 3 });
      const scene = game.scene.getScene('Game');
      for (let i = 0; i < 10 && (!game.scene.isActive('Game') || scene.currentLevelData?.id !== id); i++) step();
      scene.enemies.clear(true, true);
      scene.springs.clear(true, true);
      scene.spikes.clear(true, true);
      scene.questionBlocks.clear(true, true);
      const body = scene.player.body;
      for (let i = 0; i < 90 && !body.blocked.down && !body.touching.down && !scene.isDead; i++) step();
      scene.cursors.right.isDown = true;
      for (let i = 0; i < 500 && scene.player.x < floorX && !scene.isDead; i++) step();
      scene.cursors.right.isDown = false;
      for (let i = 0; i < 45 && !scene.isDead; i++) step();
      scene.jumpKey.isDown = true;
      let landed = false;
      for (let i = 0; i < 150 && !scene.isDead; i++) {
        scene.cursors.right.isDown = scene.player.x < jumpX;
        step();
        if ((body.blocked.down || body.touching.down) && Math.abs(body.bottom - stepTop) <= 2) {
          landed = true;
          break;
        }
      }
      scene.cursors.right.isDown = false;
      scene.jumpKey.isDown = false;
      results.push({ id, landed, alive: !scene.isDead });
    }
    return results;
  });
  for (const result of results) {
    expect(result.alive, `L${result.id}`).toBe(true);
    expect(result.landed, `L${result.id}`).toBe(true);
  }
});

test('cliff exit catches a shortened jump and the second crypt lantern clears the wisp', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  const runs = await page.evaluate(() => {
    const game = (window as any).__game;
    game.loop.sleep();
    game.scene.stop('Title');
    let time = performance.now();
    const step = () => game.headlessStep(time += 1000 / 60, 1000 / 60);
    const runs = [];
    for (const id of [46, 66]) {
      for (const big of [false, true]) {
        game.scene.stop('Game');
        game.scene.start('Game', { levelIndex: id - 1 });
        const scene = game.scene.getScene('Game');
        step();
        const cp = scene.currentLevelData.checkpoints?.[1];
        const respawn = id === 46 ? { x: 3220, y: 214 } : { x: cp.x, y: cp.y - 40 };
        scene.scene.restart({ levelIndex: id - 1, respawn, isPlayerBig: big });
        step(); step(); step();
        const body = scene.player.body;
        for (let i = 0; i < 65 && !scene.isDead; i++) {
          scene.cursors.right.isDown = id === 46 && i < 48;
          scene.jumpKey.isDown = id === 46 && i < 30;
          step();
        }
        runs.push({ id, big, alive: !scene.isDead, stillBig: scene.isPlayerBig,
          grounded: body.blocked.down || body.touching.down, feet: body.bottom });
      }
    }
    return runs;
  });
  for (const run of runs) {
    expect(run).toMatchObject({ alive: true, stillBig: run.big, grounded: true, feet: run.id === 46 ? 200 : 900 });
  }
});

test('both sizes can jump out of the crypt pit before the low stair', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  const runs = await page.evaluate(() => {
    const game = (window as any).__game;
    game.loop.sleep();
    game.scene.stop('Title');
    let time = performance.now();
    const step = () => game.headlessStep(time += 1000 / 60, 1000 / 60);
    const runs = [];
    for (const big of [false, true]) {
      for (const x of [3450, 3480, 3530, 3580, 3600]) {
        game.scene.stop('Game');
        game.scene.start('Game', { levelIndex: 65, isPlayerBig: big, respawn: { x, y: 1010 } });
        const scene = game.scene.getScene('Game');
        for (let i = 0; i < 20; i++) step();
        const body = scene.player.body;
        const start = body.bottom;
        for (let i = 0; i < 70; i++) {
          scene.cursors.right.isDown = scene.player.x < 3700;
          scene.jumpKey.isDown = i < 36;
          step();
        }
        runs.push({ start, alive: !scene.isDead, sizeKept: scene.isPlayerBig === big,
          feet: body.bottom, grounded: body.blocked.down || body.touching.down });
      }
    }
    return runs;
  });
  for (const run of runs) {
    expect(run).toEqual({ start: 1040, alive: true, sizeKept: true, feet: 900, grounded: true });
  }
});
