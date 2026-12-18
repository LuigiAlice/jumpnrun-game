import { expect, test } from '@playwright/test';

test('8-1 follows the pearl through the pier, collects its ring and returns to shore', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    (window as any).__game.scene.start('Game', { levelIndex: 42, lives: 3, score: 0 });
  });
  await page.waitForFunction(() => !!(window as any).__game.scene.getScene('Game').pearlDiveRoute);
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    scene.enemies.getChildren().forEach((enemy: any) => enemy.destroy());
    // Stage the approach on dry ground. All subsequent motion uses normal game physics.
    scene.player.body.reset(1488, 530);
    scene.cameras.main.centerOn(1545, 550);
    const route = scene.pearlDiveRoute;
    const probe = scene.pearlProbe = {
      stage: 'approach', elapsed: 0, startX: route.pearl.x, furthestPearl: route.pearl.x,
      ringReached: false, stepLanded: false, shoreLanded: false,
    };
    // Steer through the same key states consumed by GameScene, once per game frame.
    // Installing the controller before the approach avoids a browser-frame handoff.
    const drive = (_time: number, delta: number) => {
      probe.elapsed += delta;
      const body = scene.player.body;
      const { x, y } = body.center;
      const keys = scene.cursors;
      let tx = x, ty = y, jump = false;
      const steer = (targetX: number, targetY: number) => { tx = targetX; ty = targetY; };
      probe.furthestPearl = Math.max(probe.furthestPearl, route.pearl.x);
      if (probe.stage === 'approach' && route.phase === 'following') {
        probe.stage = 'follow';
        keys.right.isDown = false;
      }
      if (probe.stage === 'follow') {
        if (route.phase === 'following') steer(route.pearl.x + 8, route.pearl.y + 2);
        else if (route.phase === 'ring') { probe.ringReached = true; probe.stage = 'collect'; }
      }
      if (probe.stage === 'collect') {
        if (route.phase === 'complete') probe.stage = 'surface';
        else {
          let closest: any;
          let best = Infinity;
          for (const coin of route.coins.getChildren()) {
            if (!coin.active || !coin.body.enable) continue;
            const distance = Math.hypot(coin.x - x, coin.y - y);
            if (distance < best) { best = distance; closest = coin; }
          }
          if (closest) steer(closest.x, closest.y);
        }
      }
      if (probe.stage === 'surface') {
        // Rise above the return step while still inside the swimming zone.
        steer(2180, 560);
        if (Math.abs(x - 2180) < 10 && y <= 568) probe.stage = 'step';
      }
      if (probe.stage === 'step') {
        steer(2218, 590);
        if (x > 2200 && (body.blocked.down || body.touching.down) && Math.abs(body.bottom - 590) < 4) {
          probe.stepLanded = true;
          probe.stage = 'shore';
        }
      }
      if (probe.stage === 'shore') {
        steer(2265, y);
        jump = true;
        if (x >= 2245 && (body.blocked.down || body.touching.down) && Math.abs(body.bottom - 550) < 4) {
          probe.shoreLanded = true;
          probe.stage = 'done';
          jump = false;
        }
      }
      if (probe.stage !== 'approach') {
        keys.left.isDown = tx < x - 5;
        keys.right.isDown = tx > x + 5;
        keys.up.isDown = (probe.stage === 'follow' || probe.stage === 'collect' || probe.stage === 'surface') && y > ty + 3;
        scene.jumpKey.isDown = jump;
      }
      if (probe.stage === 'done') {
        keys.left.isDown = keys.right.isDown = keys.up.isDown = scene.jumpKey.isDown = false;
        scene.events.off('preupdate', drive);
      }
    };
    scene.events.on('preupdate', drive);
  });
  await page.keyboard.down('ArrowRight');
  try {
    await page.waitForFunction(() => {
      const scene = (window as any).__game.scene.getScene('Game');
      return scene.pearlProbe?.stage === 'done' || scene.pearlProbe?.elapsed > 20000 || scene.isDead;
    }, undefined, { timeout: 90000 });
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  const result = await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    const body = scene.player?.body;
    return { ...scene.pearlProbe, phase: scene.pearlDiveRoute?.phase, collected: scene.pearlDiveRoute?.collected,
      coinCount: scene.coinCount, dead: scene.isDead, lives: scene.lives,
      player: body && { x: body.center.x, y: body.center.y, bottom: body.bottom } };
  });
  expect(result.stage, JSON.stringify(result)).toBe('done');
  expect(result.phase).toBe('complete');
  expect(result.furthestPearl - result.startX).toBeGreaterThan(400);
  expect(result.ringReached && result.stepLanded && result.shoreLanded).toBe(true);
  expect(result.collected).toBe(6);
  expect(result.coinCount).toBeGreaterThanOrEqual(6);
  expect([result.dead, result.lives]).toEqual([false, 3]);
});
