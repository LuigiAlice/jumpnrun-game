import { expect, test } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, viewport: {width: 844, height: 390} });

for (const bank of [
  { id: 14, x: 760, y: 565, edge: 650, top: 430, big: false, touch: false },
  { id: 14, x: 760, y: 565, edge: 650, top: 430, big: true, touch: true },
  { id: 44, x: 1570, y: 655, edge: 1660, top: 580, big: true, touch: true },
]) {
  test(`swims onto dry land L${bank.id} with held ${bank.touch ? 'touch' : 'keyboard'} input`, async ({page}) => {
    await page.goto('http://localhost:5173');
    await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
    await page.evaluate(b => {
      const game = (window as any).__game;
      game.scene.stop('Title');
      game.scene.start('Game', {levelIndex:b.id - 1, isPlayerBig:b.big});
    }, bank);
    await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player?.body);
    await page.evaluate(b => {
      const scene = (window as any).__game.scene.getScene('Game');
      scene.enemies.clear(true, true);
      scene.player.body.reset(b.x, b.y);
    }, bank);
    await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player.body.gravity.y < 0);
    const left = bank.x > bank.edge;
    const cdp = await page.context().newCDPSession(page);
    if (bank.touch) {
      const points = await Promise.all([left ? 'left' : 'right','jump'].map(async (key,i) => {
        const box = (await page.locator('[data-action='+key+']').boundingBox())!;
        return {id:i+1,x:box.x+box.width/2,y:box.y+box.height/2};
      }));
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
    } else {
      await page.keyboard.down('ArrowLeft');
      await page.keyboard.down('ArrowUp');
    }
    await page.waitForFunction(b => {
      const body = (window as any).__game.scene.getScene('Game').player.body;
      return (b.x > b.edge ? body.right < b.edge : body.left > b.edge) && body.bottom < b.top;
    },bank);
    if (bank.touch) await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    else { await page.keyboard.up('ArrowLeft'); await page.keyboard.up('ArrowUp'); }
    await page.waitForFunction(() => (window as any).__game.scene.getScene('Game').player.body.blocked.down);
    const feet = await page.evaluate(() => (window as any).__game.scene.getScene('Game').player.body.bottom);
    expect(feet).toBeCloseTo(bank.top, 0);
  });
}
