import { describe, expect, it } from 'vitest';
import type Phaser from 'phaser';
import { storybookPainter } from '../src/art/storybookPrimitives';
import { drawWoodlandProps } from '../src/art/woodlandProps';

function drawProps() {
  const frames: Record<string, number[]> = {};
  const artwork: Record<string, number[][]> = {};
  let strokes: number[][] = [], color = 0;
  const graphics = {
    clear() { strokes = []; },
    fillStyle(value: number) { color = value; },
    fillRoundedRect(...args: number[]) { strokes.push([color, ...args]); },
    fillEllipse(...args: number[]) { strokes.push([color, ...args]); },
    fillTriangle(...args: number[]) { strokes.push([color, ...args]); },
    generateTexture(key: string, width: number, height: number) {
      frames[key] = [width, height];
      artwork[key] = strokes;
    },
  };
  const scene = { add: { graphics: () => graphics }, textures: { exists: () => false } };
  drawWoodlandProps(storybookPainter(scene as unknown as Phaser.Scene));
  return { frames, artwork };
}

describe('Woodland props', () => {
  it('keeps collision frames for cottages, hollow logs, planks and flowers', () => {
    expect(drawProps().frames).toEqual({
      flag: [40, 50], goal: [40, 64], rest_lantern: [40, 50], grove_key: [32, 36],
      pipe: [64, 64], pipe_top: [80, 24], decoration_pipe: [48, 24],
      brick: [32, 32], spring: [32, 20],
    });
  });

  it('draws a distinct cottage roof, log hollows and five pink petals', () => {
    const { artwork } = drawProps();
    expect(artwork.flag).toContainEqual([0x51364a, 0, 28, 20, 1, 40, 28]);
    expect(artwork.rest_lantern).not.toEqual(artwork.flag);
    for (const key of ['pipe_top', 'decoration_pipe']) {
      expect(artwork[key].some(([color, , , width]) => color === 0x352438 && width >= 26)).toBe(true);
    }
    expect(artwork.spring.filter(([color]) => color === 0xff84ac)).toHaveLength(5);
  });
});
