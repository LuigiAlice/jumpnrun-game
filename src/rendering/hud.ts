import type Phaser from 'phaser';
import { GAME_WIDTH } from '../config';

export const HUD_CARDS = [
  { x: 10, icon: 'score', accent: 0xc07b43 },
  { x: 150, icon: 'coin', accent: 0xb08023 },
  { x: 290, icon: 'world', accent: 0x368578 },
  { x: 430, icon: 'time', accent: 0x527ea0 },
  { x: GAME_WIDTH - 138, icon: 'lives', accent: 0xb55765 },
] as const;

export const HUD_CARD_WIDTH = 128;
export const HUD_TEXT_COLOR = '#38565a';
export const HUD_TEXT_INSET = 10;

/** Place labels and values at the same inset from their own card. */
export function hudTextX(icon: typeof HUD_CARDS[number]['icon'], compact = false): number {
  if (compact) return 130 + HUD_CARDS.findIndex(card => card.icon === icon) * 140 + HUD_TEXT_INSET;
  const card = HUD_CARDS.find(card => card.icon === icon)!;
  return card.x + HUD_TEXT_INSET;
}

export function timerColor(seconds: number): string {
  return seconds < 50 ? '#a32334' : seconds < 100 ? '#94500c' : HUD_TEXT_COLOR;
}

/** Small material-colored symbols keep the status panels readable over every biome. */
export function drawHudCards(g: Phaser.GameObjects.Graphics, compact = false): void {
  for (const [index, { x: desktopX, icon, accent }] of HUD_CARDS.entries()) {
    const x = compact ? 130 + index * 140 : desktopX;
    g.fillStyle(0x263e48, 0.22).fillRoundedRect(x, 15, HUD_CARD_WIDTH, 57, 15)
      .fillStyle(0xfffcf0, 0.97).fillRoundedRect(x, 11, HUD_CARD_WIDTH, 57, 15)
      .lineStyle(2, 0x65818a, 0.55).strokeRoundedRect(x + 1, 12, HUD_CARD_WIDTH - 2, 55, 14)
      .fillStyle(accent).fillRoundedRect(x + 10, 64, 34, 3, 2);
    if (icon === 'coin') continue; // Animated basket in GameScene
    const cx = x + 110, cy = 27;
    g.fillStyle(accent, 0.18).fillCircle(cx, cy, 12).fillStyle(accent).lineStyle(2, accent);
    if (icon === 'score') {
      g.fillTriangle(cx, cy - 8, cx + 7, cy + 5, cx - 7, cy + 5)
        .fillCircle(cx, cy + 1, 4);
    } else if (icon === 'world') {
      g.lineBetween(cx - 5, cy + 8, cx - 5, cy - 8)
        .fillTriangle(cx - 4, cy - 8, cx + 8, cy - 4, cx - 4, cy + 1);
    } else if (icon === 'time') {
      g.strokeCircle(cx, cy, 8).lineBetween(cx, cy, cx, cy - 5).lineBetween(cx, cy, cx + 4, cy + 2);
    } else {
      g.fillCircle(cx - 4, cy - 3, 4).fillCircle(cx + 4, cy - 3, 4)
        .fillTriangle(cx - 8, cy - 2, cx + 8, cy - 2, cx, cy + 8);
    }
  }
}

/** Desktop uses the gap between timer and lives. Touch reserves the top corners for controls. */
export function drawLevelCard(
  panel: Phaser.GameObjects.Graphics, title: Phaser.GameObjects.Text,
  hint: Phaser.GameObjects.Text | undefined, compact: boolean, open: boolean,
) {
  const titleWidth = Math.min(title.width, compact ? 400 : 450);
  const hintWidth = hint ? Math.min(hint.width, compact ? 570 : 450) : 0;
  const width = compact ? titleWidth + hintWidth + (hint ? 64 : 32) : 480;
  const height = compact ? 36 : 57;
  const cx = compact ? GAME_WIDTH / 2 : 810;
  const y = compact ? 79 : 11;
  const left = cx - width / 2;
  const middle = y + height / 2;
  panel.clear();
  panel.fillStyle(0x263e48, 0.22).fillRoundedRect(left, y + 4, width, height, 15)
    .fillStyle(0xfffcf0, 0.98).fillRoundedRect(left, y, width, height, 15)
    .lineStyle(2, 0x65818a, 0.55).strokeRoundedRect(left + 1, y + 1, width - 2, height - 2, 14);
  title.setScale(titleWidth / title.width).setPosition(cx, middle);
  if (!hint) return;
  hint.setScale(hintWidth / Math.max(1, hint.width)).setColor(open ? '#17634b' : '#794211');
  if (compact) {
    const divider = left + titleWidth + 32;
    title.setX(left + 16 + titleWidth / 2);
    panel.lineStyle(2, 0xb5c6bf).lineBetween(divider, y + 8, divider, y + height - 8);
    hint.setPosition(divider + 16 + hintWidth / 2, middle);
  } else {
    title.setY(y + 16);
    hint.setPosition(cx, y + 41);
    panel.fillStyle(open ? 0xd5f3df : 0xffedc5).fillRoundedRect(cx - hintWidth / 2 - 11, y + 29, hintWidth + 22, 24, 10);
  }
}
