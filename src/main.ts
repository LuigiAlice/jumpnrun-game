// Main entry point for the Phaser game
import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { GameScene } from './scenes/GameScene';
import { GameOverScene } from './scenes/GameOverScene';
import { goToTitle } from './sceneNav';

import { isTouchDevice } from './input/touchControls';
import { installFullscreen } from './input/fullscreen';
import './input/touch.css';

document.documentElement.classList.toggle('touch', isTouchDevice());
if (isTouchDevice()) {
  // Safari also exposes pinch gestures separately from game pointer events.
  for (const type of ['gesturestart', 'gesturechange']) {
    document.addEventListener(type, event => event.preventDefault(), { passive: false });
  }
  installFullscreen();
}

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  pixelArt: false,
  antialias: true,
  roundPixels: false,
  parent: 'game-container',
  width: 1200,
  height: 800,
  backgroundColor: '#a7dcdf',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    max: isTouchDevice() ? { width: 4096, height: 4096 } : { width: 1200, height: 800 }
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 1000 },
      debug: false
    }
  },
  scene: [BootScene, TitleScene, GameScene, GameOverScene]
};

const game = new Phaser.Game(config);

(window as any).game = game;
(window as any).__game = game;

game.events.once('ready', () => {
  game.canvas?.setAttribute('tabindex', '0');
  game.canvas?.focus();
});

window.addEventListener('keydown', (event: KeyboardEvent) => {
  if (event.key !== 'Escape' || event.repeat || document.fullscreenElement) return;
  const activeGame = game.scene.isActive('Game');
  const activeGameOver = game.scene.isActive('GameOver');
  if (!activeGame && !activeGameOver) return;
  event.preventDefault();
  event.stopPropagation();
  if (activeGame) {
    const gameScene = game.scene.getScene('Game') as GameScene;
    if (gameScene?.scene?.isActive()) {
      gameScene.handleEscape();
    }
  } else if (activeGameOver) {
    goToTitle(game, game.scene.getScene('GameOver'));
  }
});
