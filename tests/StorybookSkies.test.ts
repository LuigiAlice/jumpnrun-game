import { describe, expect, it } from 'vitest';
import { STORYBOOK_SCENERY } from '../src/art/storybookScenery';
import { drawStorybookSkyDetails } from '../src/art/storybookSkies';

type Point = { x: number; y: number };
type Call = { kind: string; args: unknown[] };

function capture(theme: keyof typeof STORYBOOK_SCENERY) {
  const calls: Call[] = [];
  const record = (kind: string, ...args: unknown[]) => { calls.push({ kind, args }); };
  const graphics = {
    fillStyle: (color: number, alpha: number) => record('fillStyle', color, alpha),
    lineStyle: (width: number, color: number, alpha: number) => record('lineStyle', width, color, alpha),
    fillEllipse: (...args: number[]) => record('ellipse', ...args),
    strokeEllipse: (...args: number[]) => record('outline', ...args),
    lineBetween: (...args: number[]) => record('line', ...args),
    fillPoints: (points: Point[], close: boolean) => record('polygon', points.map(p => ({ ...p })), close),
  };
  drawStorybookSkyDetails(graphics as any, theme);
  return calls;
}

const themes = Object.keys(STORYBOOK_SCENERY) as (keyof typeof STORYBOOK_SCENERY)[];

describe('Storybook sky details', () => {
  it('draws fifteen distinct deterministic skies with bounded, valid paint values', () => {
    const signatures = new Set<string>();
    for (const theme of themes) {
      const calls = capture(theme);
      expect(calls, theme).toEqual(capture(theme));
      const geometry = calls.filter(c => !c.kind.endsWith('Style'));
      expect(geometry.length, theme).toBeGreaterThan(0);
      // The sky textures are generated once at boot. Keep the detail budget modest.
      expect(geometry.length, theme).toBeLessThan(1600);
      signatures.add(JSON.stringify(geometry));
      for (const { kind, args } of calls) {
        if (kind === 'fillStyle' || kind === 'lineStyle') {
          const alpha = args[args.length - 1] as number;
          expect(alpha, theme).toBeGreaterThanOrEqual(0);
          expect(alpha, theme).toBeLessThanOrEqual(1);
        } else if (kind === 'polygon') {
          expect(args[1], theme).toBe(true);
          for (const p of args[0] as Point[]) {
            expect(Number.isFinite(p.x) && Number.isFinite(p.y), theme).toBe(true);
          }
        } else {
          expect(args.every(n => typeof n === 'number' && Number.isFinite(n)), theme).toBe(true);
        }
      }
    }
    expect(signatures.size).toBe(15);
  });

  it('continues the underwater shafts across the texture boundary', () => {
    const shafts = capture('water').filter(c => c.kind === 'polygon').map(c => c.args[0] as Point[]);
    const right = shafts.find(points => points[0].x === 1000)!;
    const left = shafts.find(points => points[0].x === -200)!;
    expect(right).toBeDefined();
    expect(left).toEqual(right.map(p => ({ x: p.x - 1200, y: p.y })));
    expect(capture('water').some(c => c.kind === 'outline')).toBe(true);
  });

  it('joins the ice aurora at both edges with the same height and direction', () => {
    const bands = capture('ice').filter(c => c.kind === 'polygon').map(c => c.args[0] as Point[]);
    expect(bands.length).toBeGreaterThanOrEqual(3);
    for (const band of bands.slice(0, 3)) {
      const at = (x: number) => band.find(p => p.x === x)!.y;
      expect(at(0)).toBeCloseTo(at(1200), 8);
      expect(at(12) - at(0)).toBeCloseTo(at(1212) - at(1200), 8);
    }
  });

  it('draws a ringed planet and a constellation in space', () => {
    const calls = capture('space');
    expect(calls.some(c => c.kind === 'line')).toBe(true);
    expect(calls.some(c => c.kind === 'polygon')).toBe(true);
    expect(calls.some(c => c.kind === 'ellipse' && c.args[2] === 104 && c.args[3] === 104)).toBe(true);
  });
});
