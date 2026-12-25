import { describe, expect, it } from 'vitest';
import type Phaser from 'phaser';
import { albumCaption, albumVariants, albumWorldColours, drawAlbumArt, drawWorldPanorama } from '../src/progress/albumArt';
import { emptyCampaignProgress, withLevelCompletion } from '../src/progress/campaignProgress';

function graphics() {
  const calls: { method: string; args: unknown[] }[] = [];
  const g = new Proxy({}, {
    get: (_, method: string) => (...args: unknown[]) => {
      calls.push({ method, args });
      return g;
    },
  });
  return { art: g as Phaser.GameObjects.Graphics, calls };
}

describe('album illustrations', () => {
  it('keeps the landscape inside the thumbnail beside the caption', () => {
    for (const variant of [undefined, 'seen'] as const) {
      const { art, calls } = graphics();
      drawAlbumArt(art, 4, true, variant);
      const hills = calls.filter(c => c.method === 'fillEllipse').slice(0, 2);
      expect(hills).toHaveLength(2);
      for (const { args } of hills) {
        const [x, , width] = args as number[];
        expect(x - width / 2).toBeGreaterThanOrEqual(0);
        expect(x + width / 2).toBeLessThanOrEqual(100);
      }
    }
  });

  it('distinguishes unplayed, completed and observed scenes', () => {
    let progress = emptyCampaignProgress();
    expect(albumCaption(progress, 0)).toBe('Noch offen');
    progress = withLevelCompletion(progress, 0);
    expect(albumCaption(progress, 0)).toBe('Level geschafft');
    expect(albumVariants(progress, 0)).toEqual([]);
    progress = withLevelCompletion(progress, 0, 'seen');
    expect(albumCaption(progress, 0, albumVariants(progress, 0)[0])).toBe('Die Blütentreppe');
  });

  it('shows only observed route variants and keeps both when replaying', () => {
    let progress = withLevelCompletion(emptyCampaignProgress(), 29, 'seen');
    progress = withLevelCompletion(progress, 29, 'upper');
    progress = withLevelCompletion(progress, 29, 'lower');
    expect(albumVariants(progress, 29)).toEqual(['upper', 'lower']);
    expect(albumCaption(progress, 29, 'upper')).toBe('Der Wolkenbruch · oben');
    expect(albumCaption(progress, 29, 'lower')).toBe('Der Wolkenbruch · unten');
  });

  it('draws different pictures for empty, finished and observed levels', () => {
    const empty = graphics();
    const finished = graphics();
    const upper = graphics();
    const lower = graphics();
    drawAlbumArt(empty.art, 29, false);
    drawAlbumArt(finished.art, 29, true);
    drawAlbumArt(upper.art, 29, true, 'upper');
    drawAlbumArt(lower.art, 29, true, 'lower');
    expect(empty.calls).not.toEqual(finished.calls);
    expect(finished.calls).not.toEqual(upper.calls);
    expect(upper.calls).not.toEqual(lower.calls);
    expect(upper.calls.some(c => c.method === 'lineBetween' && c.args[3] === 63)).toBe(true);
    expect(lower.calls.some(c => c.method === 'lineBetween' && c.args[3] === 71)).toBe(true);
  });

  it('joins six observed pictures without clearing the shared landscape', () => {
    let progress = emptyCampaignProgress();
    for (let i = 0; i < 6; i++) progress = withLevelCompletion(progress, i, i === 0 ? 'seen' : undefined);
    const result = graphics();
    drawWorldPanorama(result.art, 0, progress);
    expect(result.calls.filter(c => c.method === 'clear')).toHaveLength(1);
    expect(result.calls.filter(c => c.method === 'save')).toHaveLength(6);
    expect(result.calls.filter(c => c.method === 'restore')).toHaveLength(6);
    expect(result.calls.filter(c => c.method === 'scaleCanvas')).toHaveLength(6);
  });

  it('draws a world panorama using its own palette', () => {
    const result = graphics();
    drawWorldPanorama(result.art, 14);
    expect(result.calls.some(c => c.method === 'fillEllipse')).toBe(true);
    expect(albumWorldColours(14)).not.toEqual(albumWorldColours(0));
  });
});
