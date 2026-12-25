import type Phaser from 'phaser';
import { GAME_WIDTH } from '../config';
import { levelNumber } from '../progress/campaignProgress';
import { gardenPiece } from '../progress/garden';
import { addGardenPieceImage } from '../progress/gardenArt';
import { drawPreviewArt, goalPreviewFor } from './goalPreview';

/** A short, screen-fixed preview shown during the existing goal animation. */
export function showGoalPreview(scene: Phaser.Scene, levelIndex: number, count: number, firstGardenPiece = false): void {
  const preview = goalPreviewFor(levelIndex, count);
  if (!preview) return;
  const width = firstGardenPiece ? 760 : 470;
  const height = firstGardenPiece ? 132 : 110;
  const left = (GAME_WIDTH - width) / 2;
  const top = firstGardenPiece ? 130 : 122;
  const panel = scene.add.graphics().setScrollFactor(0).setDepth(1100);
  panel.fillStyle(0x263e48, 0.22).fillRoundedRect(left, top + 5, width, height, 19)
    .fillStyle(0xfffcf0, 0.98).fillRoundedRect(left, top, width, height, 19)
    .lineStyle(2, 0x65818a, 0.7).strokeRoundedRect(left + 1, top + 1, width - 2, height - 2, 18)
    .fillStyle(0x527e78, 0.25).fillRoundedRect(left + 10, top + height / 2 - 45, 112, 90, 10);
  const art = scene.add.graphics().setScrollFactor(0).setDepth(1101)
    .setPosition(left + 16, top + height / 2 - 38);
  drawPreviewArt(art, preview.next);
  const heading = scene.add.text(left + 140, top + 24,
    preview.ending ? 'Reise abgeschlossen' : `Nächstes Abenteuer · ${levelNumber(preview.next)}`, {
      fontFamily: 'Fredoka, Trebuchet MS, sans-serif', fontSize: '17px', color: '#527e78',
    }).setScrollFactor(0).setDepth(1101);
  const label = scene.add.text(left + 140, top + 51,
    preview.ending ? 'Zurück zur Blütentreppe' : preview.label, {
      fontFamily: 'Fredoka, Trebuchet MS, sans-serif', fontSize: '24px', color: '#38565a',
      wordWrap: { width: firstGardenPiece ? 280 : 315 },
    }).setScrollFactor(0).setDepth(1101);
  const objects = [panel, art, heading, label];
  if (firstGardenPiece) {
    const piece = gardenPiece(levelIndex);
    panel.lineStyle(2, 0x9bb7aa, 0.6).lineBetween(left + 438, top + 18, left + 438, top + height - 18);
    const pieceHeading = scene.add.text(left + 536, top + 30, 'Neu im Zaubergarten', {
      fontFamily: 'Fredoka, Trebuchet MS, sans-serif', fontSize: '17px', color: '#527e78',
    }).setScrollFactor(0).setDepth(1101);
    const pieceName = scene.add.text(left + 536, top + 57, piece.name, {
      fontFamily: 'Fredoka, Trebuchet MS, sans-serif', fontSize: '23px', color: '#38565a',
      wordWrap: { width: 194 },
    }).setScrollFactor(0).setDepth(1101);
    objects.push(pieceHeading, pieceName);
    addGardenPieceImage(scene, levelIndex, left + 486, top + 67, 74, 68, image => {
      image.setScrollFactor(0).setDepth(1101).setAlpha(0);
      scene.tweens.add({ targets: image, alpha: 1, duration: 180 });
    });
  }
  objects.forEach(object => object.setAlpha(0));
  scene.tweens.add({ targets: objects, alpha: 1, duration: 180 });
}
