import type Phaser from 'phaser';
import { GAME_WIDTH } from '../config';
import { levelNumber } from '../progress/campaignProgress';
import { drawPreviewArt, goalPreviewFor } from './goalPreview';

/** A short, screen-fixed preview shown during the existing goal animation. */
export function showGoalPreview(scene: Phaser.Scene, levelIndex: number, count: number): void {
  const preview = goalPreviewFor(levelIndex, count);
  if (!preview) return;
  const left = (GAME_WIDTH - 470) / 2;
  const top = 122;
  const panel = scene.add.graphics().setScrollFactor(0).setDepth(1100);
  panel.fillStyle(0x263e48, 0.22).fillRoundedRect(left, top + 5, 470, 110, 19)
    .fillStyle(0xfffcf0, 0.98).fillRoundedRect(left, top, 470, 110, 19)
    .lineStyle(2, 0x65818a, 0.7).strokeRoundedRect(left + 1, top + 1, 468, 108, 18)
    .fillStyle(0x527e78, 0.25).fillRoundedRect(left + 10, top + 10, 112, 90, 10);
  const art = scene.add.graphics().setScrollFactor(0).setDepth(1101).setPosition(left + 12, top + 12);
  drawPreviewArt(art, preview.next);
  const heading = scene.add.text(left + 140, top + 24,
    preview.ending ? 'Reise abgeschlossen' : `Nächstes Abenteuer · ${levelNumber(preview.next)}`, {
      fontFamily: 'Fredoka, Trebuchet MS, sans-serif', fontSize: '17px', color: '#527e78',
    }).setScrollFactor(0).setDepth(1101);
  const label = scene.add.text(left + 140, top + 51,
    preview.ending ? 'Zurück zur Blütentreppe' : preview.label, {
      fontFamily: 'Fredoka, Trebuchet MS, sans-serif', fontSize: '24px', color: '#38565a',
    }).setScrollFactor(0).setDepth(1101);
  const objects = [panel, art, heading, label];
  objects.forEach(object => object.setAlpha(0));
  scene.tweens.add({ targets: objects, alpha: 1, duration: 180 });
}
