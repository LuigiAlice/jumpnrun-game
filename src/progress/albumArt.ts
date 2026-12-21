import type Phaser from 'phaser';
import { drawPreviewArt, getPreviewMotif } from '../rendering/goalPreview';
import { LEVELS_PER_WORLD, type AlbumVariant, type CampaignProgress } from './campaignProgress';

type Graphics = Phaser.GameObjects.Graphics;

// Each world has its own colours even when a player has skipped the scene.
const WORLD_COLOURS = [
  [0xb9e8d2, 0x7fbd93, 0x4e946d], [0xf8d49b, 0xe9aa72, 0xb97851],
  [0x9bdde0, 0x63b5c3, 0x43899e], [0xd2e9f2, 0x9fc3df, 0x779bb9],
  [0xb9dcec, 0x8db5d7, 0x7197bd], [0xc1dbac, 0x8db679, 0x588c65],
  [0xf3d8ac, 0xd7ac83, 0xa57e64], [0xb4e3df, 0x82bdc8, 0xc49b70],
  [0xb9cdd5, 0x8da8b4, 0x667d8a], [0x765d77, 0xad7065, 0x694e59],
  [0x928bb6, 0x6d6996, 0x554e77], [0xe8c69a, 0xc79973, 0xa47759],
  [0xe6b393, 0xc08470, 0x985e58], [0x777eae, 0x626e9d, 0x535e8b],
  [0xd6c2ab, 0xad9b96, 0x7f7883],
] as const;

export function albumWorldColours(world: number): readonly number[] {
  return WORLD_COLOURS[world] ?? WORLD_COLOURS[0];
}

export function albumVariants(progress: CampaignProgress, index: number): AlbumVariant[] {
  const recorded = progress.variants[index] ?? [];
  const paths = recorded.filter(v => v === 'upper' || v === 'lower');
  return paths.length ? paths : recorded.includes('seen') ? ['seen'] : [];
}

export function albumCaption(progress: CampaignProgress, index: number, variant?: AlbumVariant): string {
  if (!progress.completed.includes(index)) return 'Noch offen';
  if (!variant) return 'Level geschafft';
  const label = getPreviewMotif(index).label;
  return variant === 'upper' ? `${label} · oben` : variant === 'lower' ? `${label} · unten` : label;
}

export function drawAlbumArt(g: Graphics, index: number, completed: boolean, variant?: AlbumVariant): void {
  if (!completed) {
    g.clear().fillStyle(0xdce9df).fillRoundedRect(0, 0, 100, 76, 8)
      .lineStyle(2, 0x9eb7a7).strokeRoundedRect(1, 1, 98, 74, 8)
      .lineStyle(2, 0xa9bfaf).lineBetween(42, 38, 58, 38)
      .lineBetween(50, 30, 50, 46);
    return;
  }
  if (variant) {
    drawPreviewArt(g, index);
    if (variant === 'upper' || variant === 'lower') {
      // Highlight the route that was actually taken.
      g.fillStyle(0x445661, 0.93).fillRoundedRect(4, 59, 52, 15, 5)
        .lineStyle(2, 0x9eb7a7).lineBetween(9, 67, 21, 67)
        .lineBetween(21, 67, 32, 63).lineBetween(32, 63, 47, 63)
        .lineBetween(21, 67, 32, 71).lineBetween(32, 71, 47, 71)
        .lineStyle(2, 0xffe6a3).lineBetween(9, 67, 21, 67);
      const y = variant === 'upper' ? 63 : 71;
      g.lineBetween(21, 67, 32, y).lineBetween(32, y, 47, y);
    }
    return;
  }
  const [sky, hills, ground] = WORLD_COLOURS[Math.floor(index / LEVELS_PER_WORLD)] ?? WORLD_COLOURS[0];
  const lane = index % LEVELS_PER_WORLD;
  g.clear().fillStyle(sky).fillRoundedRect(0, 0, 100, 76, 8)
    .fillStyle(0xffe6a3).fillCircle(78, 16, 8)
    .fillStyle(hills).fillEllipse(24, 50, 90, 29).fillEllipse(79, 49, 88, 27)
    .fillStyle(ground).fillRoundedRect(0, 60, 100, 16, 5)
    .lineStyle(2, 0xffe6a3, 0.75).lineBetween(8, 65, 24 + lane * 3, 65);
  // A small goal house records the finish without implying a scene was seen.
  g.fillStyle(0x755547).fillRoundedRect(37, 39, 26, 22, 3)
    .fillStyle(0xf6d9aa).fillRoundedRect(39, 41, 22, 19, 3)
    .fillStyle(0xbd506b).fillTriangle(33, 42, 50, 27, 67, 42)
    .fillStyle(0x755547).fillRoundedRect(46, 48, 8, 13, 3);
}

/** Join the six finished scenes into one illustrated landscape. */
export function drawWorldPanorama(g: Graphics, world: number, progress?: CampaignProgress): void {
  const [sky, hills, ground] = WORLD_COLOURS[world] ?? WORLD_COLOURS[0];
  g.clear().fillStyle(sky).fillRoundedRect(0, 0, 630, 44, 8)
    .fillStyle(0xffe6a3, 0.8).fillCircle(596, 10, 7)
    .fillStyle(hills).fillEllipse(100, 32, 195, 21).fillEllipse(292, 32, 240, 24)
    .fillEllipse(509, 32, 240, 21)
    .fillStyle(ground).fillRoundedRect(0, 35, 630, 9, 5);
  for (let i = 0; i < LEVELS_PER_WORLD; i++) {
    const index = world * LEVELS_PER_WORLD + i;
    g.save().translateCanvas(i * 105 + 24, 1).scaleCanvas(0.55, 0.55);
    if (!progress || albumVariants(progress, index).length) {
      drawPreviewArt(g, index, true);
    } else {
      g.fillStyle(0x755547).fillRoundedRect(37, 39, 26, 22, 3)
        .fillStyle(0xf6d9aa).fillRoundedRect(39, 41, 22, 19, 3)
        .fillStyle(0xbd506b).fillTriangle(33, 42, 50, 27, 67, 42);
    }
    g.restore();
  }
}
