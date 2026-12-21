import { describe, expect, it, vi } from 'vitest';
import {
  CAMPAIGN_LEVELS, CAMPAIGN_STORAGE_KEY, emptyCampaignProgress, levelNumber,
  parseCampaignProgress, withLevelCompletion,
} from '../src/progress/campaignProgress';

describe('campaign progress', () => {
  it('starts at the first level and numbers all worlds consistently', () => {
    expect(emptyCampaignProgress().resumeIndex).toBe(0);
    expect(levelNumber(0)).toBe('1-1');
    expect(levelNumber(5)).toBe('1-6');
    expect(levelNumber(6)).toBe('2-1');
    expect(levelNumber(89)).toBe('15-6');
  });

  it('advances after a finish without losing later progress on replay', () => {
    let progress = withLevelCompletion(emptyCampaignProgress(), 0, 'upper');
    expect(progress.resumeIndex).toBe(1);
    progress = withLevelCompletion(progress, 1);
    progress = withLevelCompletion(progress, 0, 'lower');
    expect(progress.resumeIndex).toBe(2);
    expect(progress.completed).toEqual([0, 1]);
    expect(progress.lastCompletedIndex).toBe(0);
    expect(progress.variants[0]).toEqual(['upper', 'lower']);
    expect(withLevelCompletion(progress, 0, 'upper').variants[0]).toEqual(['upper', 'lower']);
  });

  it('keeps free selection and continues at an unfinished level after the last stage', () => {
    let progress = withLevelCompletion(emptyCampaignProgress(), 89);
    expect(progress.resumeIndex).toBe(0);
    progress = withLevelCompletion(progress, 4);
    expect(progress.resumeIndex).toBe(5);
    expect(progress.completed).toEqual([4, 89]);
    progress = withLevelCompletion(progress, 89, 'lower');
    expect(progress.resumeIndex).toBe(5);
    expect(progress.variants[89]).toEqual(['lower']);
    expect(parseCampaignProgress(JSON.stringify(progress)).resumeIndex).toBe(5);
  });

  it('finishes the book after all 90 levels', () => {
    let progress = emptyCampaignProgress();
    for (let i = 0; i < CAMPAIGN_LEVELS; i++) progress = withLevelCompletion(progress, i);
    expect(progress.completed).toHaveLength(90);
    expect(progress.resumeIndex).toBeNull();
    expect(withLevelCompletion(progress, 0).resumeIndex).toBeNull();
  });

  it('validates stored data and ignores malformed or out-of-range values', () => {
    expect(parseCampaignProgress('{')).toEqual(emptyCampaignProgress());
    const result = parseCampaignProgress(JSON.stringify({
      version: 1, completed: [0, 0, -1, 90, 2, '3'],
      variants: { 0: ['upper', 'upper', '<script>'], 9: ['lower'] },
      resumeIndex: 0, lastCompletedIndex: 50,
    }));
    expect(result.completed).toEqual([0, 2]);
    expect(result.variants).toEqual({ 0: ['upper'] });
    expect(result.resumeIndex).toBe(1);
    expect(result.lastCompletedIndex).toBeNull();
    expect(withLevelCompletion(result, -1)).toEqual(result);
  });

  it('persists completions and remains playable when storage is denied', async () => {
    vi.resetModules();
    const progress = await import('../src/progress/campaignProgress');
    const data = new Map<string, string>();
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => { data.set(key, value); },
    };
    vi.stubGlobal('window', { localStorage: storage });
    try {
      progress.recordLevelCompletion(0);
      expect(JSON.parse(data.get(CAMPAIGN_STORAGE_KEY)!).completed).toEqual([0]);
      storage.setItem = () => { throw new Error('Storage disabled'); };
      progress.recordLevelCompletion(1);
      expect(progress.readCampaignProgress().resumeIndex).toBe(2);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
