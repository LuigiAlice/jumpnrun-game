// Offline Phaser Arcade Physics play probe. Canvas drawing is stubbed.
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';
import { probeDiscovery } from './arcade-probes.mjs';
import { probeForms } from './arcade-forms.mjs';
import { probeMoment } from './arcade-moments.mjs';
import { probeSetpiece } from './arcade-setpieces.mjs';
import { parseLevelSelection } from './selection.mjs';

const mode = process.argv[3] ?? 'starts';
const defaults = mode === 'forms' ? '28,32,33,43,64,74,82,89' : mode === 'setpieces' ? '15,20,29' : '1-90';
const ids = parseLevelSelection(process.argv[2] ?? defaults, mode);

const dom = new JSDOM('<!doctype html><html><body><div id="game-container"></div></body></html>', {
  url: 'http://localhost/', pretendToBeVisual: true,
});
const win = dom.window;
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLCanvasElement',
  'HTMLVideoElement', 'Element', 'Image', 'ImageData', 'screen', 'localStorage',
  'requestAnimationFrame', 'cancelAnimationFrame']) {
  if (win[key] !== undefined) Object.defineProperty(globalThis, key, {
    value: win[key], configurable: true, writable: true,
  });
}
win.focus = () => {};
win.CanvasRenderingContext2D = class CanvasRenderingContext2D {};
const gradient = () => ({ addColorStop() {} });
const context = new Proxy({
  canvas: null, measureText: text => ({ width: String(text).length * 8 }),
  getImageData: (_x, _y, width = 1, height = 1) => ({
    data: new Uint8ClampedArray(width * height * 4), width, height,
  }),
  createImageData: (width = 1, height = 1) => ({
    data: new Uint8ClampedArray(width * height * 4), width, height,
  }),
  createLinearGradient: gradient, createRadialGradient: gradient,
  getContextAttributes: () => ({}),
}, { get: (target, key) => key in target ? target[key] : () => {} });
win.HTMLCanvasElement.prototype.getContext = function (type) {
  if (type !== '2d') return null;
  context.canvas = this;
  return context;
};
win.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';
const src = Object.getOwnPropertyDescriptor(win.HTMLImageElement.prototype, 'src');
Object.defineProperty(win.HTMLImageElement.prototype, 'src', {
  get: src.get,
  set(value) {
    src.set.call(this, value);
    if (String(value).startsWith('data:')) queueMicrotask(() => this.onload?.(new win.Event('load')));
  },
});
const { default: Phaser } = await import('phaser/dist/phaser.js');
globalThis.Phaser = Phaser;
// Phaser tweens consult Date.now(). Advance it with the same fixed game clock
// as Arcade Physics so activation animations finish during fast probes.
const realDateNow = Date.now;
let wallClock = realDateNow();
Date.now = () => Math.floor(wallClock);
const vite = await createServer({
  configFile: false, appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true, include: [] },
  ssr: { noExternal: ['phaser'] },
  plugins: [{
    name: 'headless-phaser',
    enforce: 'pre',
    resolveId(id) { if (id === 'phaser') return '\0headless-phaser'; },
    load(id) { if (id === '\0headless-phaser') return 'export default globalThis.Phaser;'; },
  }],
});

let game;
try {
  const { BootScene } = await vite.ssrLoadModule('/src/scenes/BootScene.ts');
  const { GameScene } = await vite.ssrLoadModule('/src/scenes/GameScene.ts');
  game = new Phaser.Game({
    type: Phaser.CANVAS, width: 1200, height: 800, banner: false,
    audio: { noAudio: true },
    physics: { default: 'arcade', arcade: { gravity: { y: 2000 } } },
    scene: [BootScene, { key: 'Title' }, GameScene, { key: 'GameOver' }],
  });
  await new Promise((resolve, reject) => {
    let count = 0;
    const poll = setInterval(() => {
      if (game.scene.isActive('Title')) { clearInterval(poll); resolve(); }
      else if (++count > 300) { clearInterval(poll); reject(Error('Phaser boot timed out')); }
    }, 100);
  });
  game.loop.sleep();
  const dt = 1000 / 60;
  let time = performance.now();
  const step = () => {
    wallClock += dt;
    game.headlessStep(time += dt, dt);
    if (game.scene.isActive('Game')) game.scene.getScene('Game').cameras.main.preRender();
  };
  game.scene.stop('Title');
  const startLevel = id => {
    game.scene.stop('Game');
    game.scene.stop('GameOver');
    game.scene.start('Game', { levelIndex: id - 1, lives: 3, score: 0, coinCount: 0 });
    for (let i = 0; i < 10 && (!game.scene.isActive('Game') ||
      game.scene.getScene('Game').currentLevelData?.id !== id); i++) step();
    const scene = game.scene.getScene('Game');
    if (!game.scene.isActive('Game') || scene.currentLevelData?.id !== id) throw Error('Levelstart ' + id);
    return scene;
  };
  const results = [];
  for (const id of ids) {
    const scene = startLevel(id);
    if (mode === 'moments') {
      const result = probeMoment(scene, id, step);
      results.push(result);
      if (!result.ok) console.error(JSON.stringify(result));
      continue;
    }
    if (mode === 'setpieces') {
      const result = probeSetpiece(scene, id, step);
      results.push(result);
      console.log(JSON.stringify(result));
      continue;
    }
    if (mode === 'forms') {
      const result = probeForms(scene, id, step);
      results.push(result);
      console.log(JSON.stringify(result));
      continue;
    }
    if (mode !== 'starts') {
      const result = probeDiscovery(scene, id, step, dt, mode === 'journey');
      results.push(result);
      if (!result.ok) console.error(JSON.stringify(result));
      continue;
    }
    const body = scene.player.body;
    for (let i = 0; i < 120 && !body.blocked.down && !body.touching.down && !scene.isDead; i++) step();
    const grounded = body.blocked.down || body.touching.down;
    const x = scene.player.x;
    scene.cursors.right.isDown = true;
    scene.jumpKey.isDown = true;
    let jumped = false;
    for (let i = 0; i < 15 && !scene.isDead; i++) {
      step();
      if (body.velocity.y < -100) jumped = true;
    }
    scene.cursors.right.isDown = false;
    scene.jumpKey.isDown = false;
    const result = { id, grounded, jumped, moved: scene.player.x > x,
      alive: !scene.isDead, finite: Number.isFinite(body.bottom) };
    results.push(result);
    if (!result.grounded || !result.jumped || !result.moved || !result.alive || !result.finite)
      console.error(JSON.stringify(result));
  }
  const failed = results.filter(r => mode !== 'starts' ? !r.ok :
    !r.grounded || !r.jumped || !r.moved || !r.alive || !r.finite);
  console.log(JSON.stringify({ test: mode, passed: results.length - failed.length, total: results.length }));
  if (failed.length) process.exitCode = 1;
} finally {
  if (game) { game.destroy(true); game.headlessStep(performance.now(), 1000 / 60); }
  await vite.close();
  dom.window.close();
  Date.now = realDateNow;
}
