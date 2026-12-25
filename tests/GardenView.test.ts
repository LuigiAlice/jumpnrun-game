import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyCampaignProgress, parseCampaignProgress, withLevelCompletion } from '../src/progress/campaignProgress';
import { gardenPiece, gardenScenes, gardenState } from '../src/progress/garden';
import { pieceArt } from '../src/progress/gardenArt';
import { GardenView } from '../src/progress/GardenView';
import { BIOME_MUSIC } from '../src/audio/biomeMusic';
import type { Biome } from '../src/data/levels';
import { recordGardenRewards, getGardenRewards } from '../src/progress/gardenRewards';

const progress = (count: number) => ({
  ...emptyCampaignProgress(), completed: Array.from({ length: count }, (_, i) => i),
});
const labels = Object.keys(BIOME_MUSIC) as Biome[];
const click = (selector: string) => document.querySelector<HTMLButtonElement>(selector)!.click();
let view: GardenView | undefined;
beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
});
afterEach(() => {
  view?.destroy();
  view = undefined;
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe('Zaubergarten', () => {
  it('uses exactly the 90 numbered illustrations and 15 ensembles in the plan', () => {
    const plan = readFileSync('docs/MOTIVATION.md', 'utf8').split('### Spielplan für alle 90 Level')[1];
    const rows = [...plan.matchAll(/^\| (\d+-\d+) \| .+? \| ([^|]+) \|$/gm)];
    const all = gardenState(progress(90)).worlds.flatMap(w => w.pieces);
    expect(all.map(p => [p.id, p.name])).toEqual(rows.map(row => [row[1], row[2]]));
    const pictures = all.map(p => pieceArt(p.index));
    expect(new Set(pictures).size).toBe(90);
    expect(pictures.join('')).not.toMatch(/undefined|NaN/);
    expect(gardenScenes).toHaveLength(15);
    expect(gardenScenes.every(scene => plan.includes(scene))).toBe(true);
    expect(gardenPiece(60).hint).toContain('Luftmarken');
  });

  it.each([
    [0, 0, false, false, false], [29, 4, false, false, false], [30, 5, true, false, false],
    [59, 9, true, false, false], [60, 10, true, true, false],
    [89, 14, true, true, false], [90, 15, true, true, true],
  ])('derives garden milestones at %i completions', (count, complete, pond, waterfall, festival) => {
    expect(gardenState(progress(count))).toMatchObject({ count, complete, pond, waterfall, festival });
  });

  it('grants one plot retroactively, without granting an ensemble on scattered finishes', () => {
    const past = parseCampaignProgress(JSON.stringify({ ...progress(0), completed: [3, 3, 8, 12, 18, 24, 89], variants: {3:['seen']} }));
    const replay = withLevelCompletion(past, 3);
    const garden = gardenState(replay);
    expect(garden).toMatchObject({ complete: 0, count: 6, festival: false });
    expect(garden.worlds[0].pieces.filter(p => p.earned).map(p => p.name)).toEqual(['Vogelnest']);
    expect(replay.resumeIndex).toBe(past.resumeIndex);
    expect(replay.variants).toEqual({ 3: ['seen'] });
  });

  it('offers the correct replay only after selecting the plot and leaves the book intact', () => {
    const play = vi.fn(), close = vi.fn();
    const save = withLevelCompletion(emptyCampaignProgress(), 3);
    const before = JSON.stringify(save);
    view = new GardenView(save, labels, labels, close, play);
    click('[data-world="1"]');
    expect(document.querySelectorAll('.empty')).toHaveLength(5);
    expect(document.querySelector('.garden-song')).toBeNull();
    click('[data-piece="1-4"]');
    expect(document.querySelector('.garden-hint')?.textContent).toContain('Vogelnest');
    expect(play).not.toHaveBeenCalled();
    click('.garden-play');
    expect(play).toHaveBeenCalledWith(3);
    click('.garden-back');
    click('.garden-exit');
    expect(close).toHaveBeenCalledOnce();
    expect(JSON.stringify(save)).toBe(before);
  });

  it('connects tree, flower and nest only when the corresponding levels are complete', () => {
    for (const [count, effect] of [[1, null], [2, 'drop'], [4, 'feed']] as const) {
      view = new GardenView(progress(count), labels, labels, vi.fn(), vi.fn());
      click('[data-world="1"]');
      click('[data-piece="1-1"]');
      expect(document.querySelector('.traveller')?.classList.item(1) ?? null).toBe(effect);
      view.destroy();
    }
  });

  it('replays each complete ensemble, the medley and the unlocked outfit independently', () => {
    recordGardenRewards({ geeseRescued: true, featherCap: true });
    view = new GardenView(progress(90), labels, labels, vi.fn(), vi.fn());
    click('.concert');
    expect(document.querySelectorAll('.garden-land.celebrate')).toHaveLength(15);
    click('footer button');
    expect(getGardenRewards().featherEquipped).toBe(false);
    for (let i = 0; i < 15; i++) {
      click(`[data-world="${i+1}"]`);
      click('.garden-song');
      expect(document.querySelector('.garden-hint')?.textContent).toBe(gardenScenes[i]);
      expect(document.querySelectorAll('.traveller')).toHaveLength(1);
      click('.garden-back');
    }
    view.destroy();
    expect(document.querySelector('#magic-garden')).toBeNull();
  });

  it('navigates the empty garden with arrows and restores focus on Escape', () => {
    const menu = document.createElement('section');
    menu.id = 'touch-menu';
    const gate = document.createElement('button');
    menu.append(gate);
    document.body.append(menu);
    gate.focus();
    view = new GardenView(progress(0), labels, labels, () => view!.destroy(), vi.fn());
    const key = (key: string, repeat = false) => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, repeat, bubbles: true }));
    key('ArrowDown');
    expect(document.activeElement?.getAttribute('data-world')).toBe('6');
    key('ArrowDown', true);
    expect(document.activeElement?.getAttribute('data-world')).toBe('11');
    click('[data-world="11"]');
    key('ArrowRight');
    key('ArrowRight', true);
    expect(document.activeElement?.getAttribute('data-piece')).toBe('11-3');
    expect(document.querySelectorAll('.earned')).toHaveLength(0);
    key('Escape');
    expect(document.activeElement?.getAttribute('data-world')).toBe('11');
    key('Escape');
    expect(document.activeElement).toBe(gate);
    expect(menu.inert).toBe(false);
  });

  it('stops scheduled notes when closing a complete world', () => {
    const close = vi.fn(async () => {});
    const start = vi.fn();
    class Context {
      currentTime = 0;
      close = close;
      createGain() {
        return { gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
          connect: vi.fn() };
      }
      createOscillator() {
        return { frequency: { value: 0 }, start, stop: vi.fn(), connect: (node: GainNode) => node };
      }
    }
    vi.stubGlobal('AudioContext', Context);
    view = new GardenView(progress(90), labels, labels, vi.fn(), vi.fn());
    expect(start).toHaveBeenCalledTimes(45);
    click('[data-world="1"]');
    expect(close).toHaveBeenCalledTimes(1);
    expect(start).toHaveBeenCalledTimes(57);
    view.destroy();
    expect(close).toHaveBeenCalledTimes(2);
  });
});
