import { test, expect, type Page } from '@playwright/test';

async function startLevel(page: Page, levelIndex = 0) {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(index => { (window as any).__game.scene.start('Game', { levelIndex: index }); }, levelIndex);
  await page.waitForFunction(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return scene.scene.isActive() && scene.player?.body;
  });
}

async function overlapGroundEnemy(page: Page, star: boolean) {
  await page.evaluate(isStar => {
    const scene = (window as any).__game.scene.getScene('Game');
    const enemy = scene.enemies.getChildren().find((e: any) => e.getData('type') === 'forest_imp');
    scene.enemyProbe = enemy;
    enemy.body.reset(800, 509);
    enemy.setVelocity(0, 0);
    scene.makeInvincible(2000, isStar);
    scene.player.body.reset(782, 514);
    scene.player.setVelocity(0, 0);
    scene.probeFrames = 0;
    scene.events.on('postupdate', () => { scene.probeFrames++; });
  }, star);
}

test('walkers pass through each other', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  const result = await page.evaluate(() => {
    const game = (window as any).__game;
    game.loop.sleep();
    game.scene.stop('Title');
    game.scene.start('Game', { levelIndex: 0 });
    let clock = performance.now();
    const step = () => {
      clock += 1000 / 60;
      game.headlessStep(clock, 1000 / 60);
      game.scene.getScene('Game').cameras?.main?.preRender();
    };
    for (let i = 0; i < 10 && !game.scene.isActive('Game'); i++) step();
    const scene = game.scene.getScene('Game');
    const floor = scene.walkSurfaces.find((s: any) => s.platformType === 'grass' &&
      s.body?.width >= 900 && s.body.left > scene.player.x + 250);
    if (!floor) throw new Error('No wide ground surface for the crossing');
    scene.enemies.clear(true, true);
    const top = floor.body.top;
    const center = floor.body.left + floor.body.width / 2;
    const walker = (x: number, vx: number) => {
      const enemy = scene.enemies.create(x, top, 'forest_imp');
      enemy.setData('type', 'forest_imp').setBounce(0);
      enemy.body.reset(x, top - enemy.body.height / 2 - 0.5);
      enemy.setVelocity(vx, 0);
      return enemy;
    };
    const a = walker(center - 45, 80);
    const b = walker(center + 45, -80);
    let crossed = false;
    let keptSpeed = true;
    let stayedOnGround = true;
    for (let frame = 0; frame < 120; frame++) {
      step();
      crossed ||= a.x > b.x;
      keptSpeed &&= a.body.velocity.x === 80 && b.body.velocity.x === -80;
      stayedOnGround &&= Math.abs(a.body.bottom - top) <= 3 && Math.abs(b.body.bottom - top) <= 3;
    }
    // The player still takes a hit from a walker after the crossing.
    scene.player.body.reset(a.x + 22, a.y + 5);
    scene.player.setVelocity(-300, 0);
    for (let frame = 0; frame < 10 && !scene.isDead; frame++) step();
    return { crossed, keptSpeed, stayedOnGround, playerHit: scene.isDead };
  });
  expect(result).toEqual({ crossed: true, keptSpeed: true, stayedOnGround: true, playerHit: true });
});

test('hit protection does not kill enemies while a star does', async ({ page }) => {
  await startLevel(page);
  await overlapGroundEnemy(page, false);
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').probeFrames >= 8);
  expect(await page.evaluate(() => {
    const s = (window as any).__game.scene.getScene('Game');
    return !!s.enemyProbe.active && !s.enemyProbe.getData('defeated') && !s.isDead;
  })).toBe(true);

  await startLevel(page);
  await overlapGroundEnemy(page, true);
  await page.waitForFunction(() => {
    const e = (window as any).__game.scene.getScene('Game').enemyProbe;
    return !e.active || e.getData('defeated');
  });
});

test('a moving snail shell can be stopped by landing on it', async ({ page }) => {
  await startLevel(page);
  await page.evaluate(() => {
    const s = (window as any).__game.scene.getScene('Game');
    s.enemies.getChildren().forEach((e: any) => e.destroy());
    const shell = s.enemies.create(300, 513, 'snail_shell');
    shell.setData('type', 'snail').setData('state', 'shell_moving').setData('noEdgeDetection', true);
    shell.body.setSize(28, 16, false).setOffset(2, 18);
    shell.setVelocity(0, 0);
    s.shellProbe = shell;
    s.player.body.reset(300, 466);
    s.player.setVelocity(0, 250);
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').shellProbe.getData('state') === 'shell_idle');
  expect(await page.evaluate(() => {
    const s = (window as any).__game.scene.getScene('Game');
    return { alive: !s.isDead, texture: s.shellProbe.texture.key, shellVx: s.shellProbe.body.velocity.x };
  })).toEqual({ alive: true, texture: 'snail_shell', shellVx: 0 });
});

test('moving shells defeat walkers once and pass through the boss', async ({ page }) => {
  await startLevel(page);
  await page.evaluate(() => {
    const s = (window as any).__game.scene.getScene('Game');
    s.enemies.clear(true, true);
    const shell = s.enemies.create(800, 100, 'snail_shell');
    shell.setData('type', 'snail').setData('state', 'shell_moving').setData('noEdgeDetection', true);
    const walker = s.enemies.create(900, 100, 'forest_imp');
    walker.setData('type', 'forest_imp').setData('noEdgeDetection', true);
    const boss = s.enemies.create(1040, 100, 'forest_imp');
    boss.setData('type', 'boss').setData('hp', 3).setData('noEdgeDetection', true);
    for (const enemy of [shell, walker, boss]) enemy.body.setAllowGravity(false);
    shell.setVelocity(400, 0);
    walker.setVelocity(0, 0);
    s.shellContactProbe = { shell, walker, boss, initialScore: s.score };
  });
  await page.waitForFunction(() => {
    const p = (window as any).__game.scene.getScene('Game').shellContactProbe;
    return p.shell.x > p.boss.x + 65;
  });
  expect(await page.evaluate(() => {
    const s = (window as any).__game.scene.getScene('Game');
    const { shell, walker, boss, initialScore } = s.shellContactProbe;
    return {
      shellSpeed: shell.body.velocity.x,
      walkerDefeated: !walker.active || walker.getData('defeated'),
      bossAlive: boss.active && !boss.getData('defeated'),
      points: s.score - initialScore
    };
  })).toEqual({ shellSpeed: 400, walkerDefeated: true, bossAlive: true, points: 500 });
});

test('dart acorns keep horizontal flight without gravity', async ({ page }) => {
  await startLevel(page, 25);
  expect(await page.evaluate(() => {
    const s = (window as any).__game.scene.getScene('Game');
    const bullet = s.enemies.getChildren().find((e: any) => e.getData('type') === 'dart_acorn');
    return bullet ? { found: true, gravity: bullet.body.allowGravity, vy: bullet.body.velocity.y } : { found: false };
  })).toEqual({ found: true, gravity: false, vy: 0 });
});

test('standing on a warp pipe and pressing down enters it', async ({ page }) => {
  await startLevel(page);
  await page.evaluate(() => {
    const s = (window as any).__game.scene.getScene('Game');
    s.makeInvincible(600000);
    const lip = s.currentLevelData.platforms.find((p: any) => p.type === 'pipe_top' && p.x === 2050);
    s.player.body.reset(lip.x, lip.y - lip.h / 2 - 30);
    s.player.setVelocity(0, 100);
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player.body.blocked.down);
  await page.keyboard.down('ArrowDown');
  await page.waitForFunction(() => {
    const s = (window as any).__game.scene.getScene('Game');
    return s.isTransitioning || s.levelIndex === 2;
  });
  await page.keyboard.up('ArrowDown');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').levelIndex === 2);
});
