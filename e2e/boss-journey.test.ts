import { test, expect } from '@playwright/test';

// The same fixed game clock as scripts/playtest/run.mjs. Only steer via game keys
// after the initial spawn. All hits, pickups, score and transitions come from Phaser.
for (const checkpoint of [false, true]) {
  test(`wins with three real shots from the ${checkpoint ? 'lantern' : 'start after losing the wand'}`, async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
    const result = await page.evaluate(async fromLantern => {
      const game = (window as any).__game;
      game.loop.sleep();
      const dt = 1000 / 60;
      let clock = performance.now(), wall = Date.now();
      Date.now = () => Math.floor(wall);
      const step = () => {
        wall += dt;
        game.headlessStep(clock += dt, dt);
        if (game.scene.isActive('Game')) game.scene.getScene('Game').cameras.main.preRender();
      };
      game.scene.stop('Title');
      game.scene.start('Game', { levelIndex: 89 });
      const scene = game.scene.getScene('Game');
      for (let i = 0; i < 10 && !scene.currentLevelData; i++) step();
      if (fromLantern) {
        const cp = scene.currentLevelData.checkpoints[0];
        scene.scene.restart({ levelIndex: 89, respawn: { x: cp.x, y: cp.y - 40 } });
        step();
        step();
      }
      const health = [scene.remainingBossHp()];
      const wand = [scene.isPlayerFire];
      function play(frames: number, direction = 0, jump = false, fire = false) {
        for (let i = 0; i < frames && game.scene.isActive('Game'); i++) {
          if (scene.isDead) throw new Error('Tod bei x=' + scene.player.x);
          scene.cursors.right.isDown = direction > 0;
          scene.cursors.left.isDown = direction < 0;
          scene.jumpKey.isDown = jump;
          scene.shootKey.isDown = fire;
          step();
          if (!game.scene.isActive('Game')) break;
          const hp = scene.remainingBossHp();
          if (hp !== health.at(-1)) health.push(hp);
          if (scene.isPlayerFire !== wand.at(-1)) wand.push(scene.isPlayerFire);
        }
      }
      function go(x: number, jump = false, fire = false) {
        const direction = Math.sign(x - scene.player.x);
        let budget = 600;
        while ((x - scene.player.x) * direction > 1 && !scene.isTransitioning) {
          if (!budget--) throw new Error(`Stillstand bei ${scene.player.x} auf dem Weg zu ${x}`);
          play(1, direction, jump, fire);
        }
      }
      // Strike the chest, back up and jump onto its lid to collect the wand.
      function getWand(x: number) {
        go(x);
        play(36, 0, true);
        go(x - 70);
        play(8);
        play(15, 0, true);
        go(x + 10, true);
        play(40);
      }
      play(12);
      if (!fromLantern) {
        getWand(400);
        go(1340); go(1650, true);
        go(1760); go(2040, true);
        go(2210); go(2390, true);
        play(7); go(2700, true);
      }
      go(3630); go(4010, true);
      if (fromLantern) {
        go(4180); go(4510, true);
      } else {
        for (let i = 0; i < 100 && scene.isPlayerFire; i++) play(1, 1);
        go(4650, true);
      }
      go(5360); go(5710, true);
      getWand(5800);
      go(5695, false, true);
      play(280, 0, false, true);
      go(6810); go(7310, true);
      play(145);
      return { health, wand, victory: game.scene.isActive('GameOver') && game.scene.getScene('GameOver').victory,
        completed: JSON.parse(localStorage.getItem('milli.campaign.v1') ?? '{}').completed };
    }, checkpoint);
    expect(result).toEqual({ health: [3, 2, 1, 0], wand: checkpoint ? [false, true] : [false, true, false, true],
      victory: true, completed: [89] });
  });
}
