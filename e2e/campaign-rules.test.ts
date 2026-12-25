import { test, expect, type Page } from '@playwright/test';

async function start(page: Page, index: number, coins: number, query = '') {
  await page.goto('http://localhost:5173/' + query);
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(({ index, coins }) => {
    const game = (window as any).__game;
    game.scene.stop('Title');
    game.scene.start('Game', { levelIndex: index, score: 230, lives: 3, coinCount: coins });
  }, { index, coins });
  await page.waitForFunction(i => {
    const scene = (window as any).__game.scene.getScene('Game');
    return scene.levelIndex === i && scene.player?.body.blocked.down;
  }, index);
}

test('skipping gives no bonus, progress or victory even in the final arena', async ({ page }) => {
  for (const index of [4, 89]) {
    await start(page, index, 0);
    const before = await page.evaluate(() => JSON.stringify(localStorage));
    await page.keyboard.press('n');
    if (index === 89) {
      await page.waitForFunction(() => (window as any).__game.scene.isActive('Title'));
      expect(await page.evaluate(() => (window as any).__game.scene.isActive('GameOver'))).toBe(false);
    } else {
      await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').levelIndex === 5);
      expect(await page.evaluate(() => (window as any).__game.scene.getScene('Game').score)).toBe(230);
    }
    expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(before);
  }
});

test('terrace trial counts local finds across R and death while retaining the basket', async ({ page }) => {
  test.setTimeout(60000);
  await start(page, 4, 30);
  const state = () => page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    return [scene.coinCount, scene.goalUnlocked(), scene.coinGateText.text];
  });
  expect(await state()).toEqual([30, true, expect.stringContaining('Mitgebrachte')]);
  await start(page, 3, 30, '?terrassen=lokal');
  const scoreAfterGoal = await page.evaluate(() => {
    const game = (window as any).__game;
    game.loop.sleep();
    const dt = 1000 / 60;
    let time = performance.now(), wall = Date.now();
    Date.now = () => Math.floor(wall);
    (window as any).advance = (frames: number) => {
      for (let i = 0; i < frames; i++) {
        wall += dt;
        game.headlessStep(time += dt, dt);
      }
    };
    const scene = game.scene.getScene('Game');
    scene.reachGoal();
    // The contact itself already awarded the height-dependent points.
    const expected = scene.score + 1000 + scene.timeLeft;
    scene.reachGoal();
    (window as any).advance(145);
    return { expected, actual: scene.score };
  });
  expect(scoreAfterGoal.actual).toBe(scoreAfterGoal.expected);
  expect(await state()).toEqual([30, false, 'Auf den Terrassen 0 / 25']);
  await page.evaluate(() => {
    const scene = (window as any).__game.scene.getScene('Game');
    for (let i = 0; i < 24; i++) scene.addCoin();
    scene.probePlayer = scene.player;
  });
  await page.keyboard.press('r');
  expect(await page.evaluate(() => {
    (window as any).advance(25);
    const s = (window as any).__game.scene.getScene('Game');
    return s.player !== s.probePlayer && s.player.body?.blocked.down;
  })).toBe(true);
  expect(await state()).toEqual([54, false, 'Auf den Terrassen 24 / 25']);
  expect(await page.evaluate(() => {
    const s = (window as any).__game.scene.getScene('Game');
    s.die();
    (window as any).advance(110);
    return !s.isDead && s.lives === 2 && s.player.body?.blocked.down;
  })).toBe(true);
  expect(await state()).toEqual([54, false, 'Auf den Terrassen 24 / 25']);
  await page.evaluate(() => (window as any).__game.scene.getScene('Game').addCoin());
  expect(await state()).toEqual([55, true, 'Haus offen!']);
  await start(page, 4, 0, '?terrassen=lokal');
  expect(await state()).toEqual([0, false, 'Auf den Terrassen 0 / 25']);
  await start(page, 9, 30, '?terrassen=lokal');
  expect(await state()).toEqual([30, true, 'Haus offen!']);
});

test('two short jumps reveal the hill hint and a held jump collects the marked mushroom', async ({ page }) => {
  await start(page, 0, 0);
  const result = await page.evaluate(() => {
    const game = (window as any).__game;
    game.loop.sleep();
    const scene = game.scene.getScene('Game');
    const target = scene.hillGuide.target;
    scene.player.body.reset(target.x, 514);
    const dt = 1000 / 60;
    let clock = performance.now();
    const advance = (frames: number, jump = false) => {
      scene.jumpKey.isDown = jump;
      for (let frame = 0; frame < frames; frame++) game.headlessStep(clock += dt, dt);
    };
    const hint = () => scene.children.list.some((item: any) => item.text === 'Für den hohen Sprung gedrückt halten');
    advance(6);
    const hints = [hint()];
    for (let attempt = 0; attempt < 2; attempt++) {
      advance(1, true);
      advance(35);
      hints.push(hint());
    }
    const before = target.active;
    advance(35, true);
    return { hints, before, after: target.active, visible: hint(), dead: scene.isDead };
  });
  expect(result).toEqual({ hints: [false, false, true], before: true, after: false, visible: false, dead: false });
});
