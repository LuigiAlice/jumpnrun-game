import type Phaser from 'phaser';

/** Larger, repeating material textures for the exposed sides of terrain. */
export const TERRAIN_MATERIALS = {
  grass:  { base: 0xc99072, shade: 0x9e6654, light: 0xf0bf92, style: 'soil' },
  snow:   { base: 0x9ebed1, shade: 0x719cb8, light: 0xe7f8ff, style: 'snow' },
  sand:   { base: 0xe2bb7f, shade: 0xb98c5d, light: 0xffe6af, style: 'sand' },
  ice:    { base: 0x91d1e7, shade: 0x559bbd, light: 0xe6fcff, style: 'ice' },
  cave:   { base: 0x9983a9, shade: 0x706185, light: 0xcdb0d5, style: 'cave' },
  castle: { base: 0x8d9bb8, shade: 0x647694, light: 0xc9d9eb, style: 'masonry' },
  ruins:  { base: 0xbba485, shade: 0x907962, light: 0xe1cba5, style: 'ruins' },
  metal:  { base: 0x93afb9, shade: 0x607e8e, light: 0xd1e4e6, style: 'metal' },
  space:  { base: 0x8e8cbd, shade: 0x66649a, light: 0xcac0ef, style: 'space' },
  stone:  { base: 0xb3a9aa, shade: 0x857a86, light: 0xdccdcc, style: 'stone' },
} as const;

export const TERRAIN_DETAIL_WIDTH = 256;
export const TERRAIN_DETAIL_HEIGHT = 128;

type Material = typeof TERRAIN_MATERIALS[keyof typeof TERRAIN_MATERIALS];

// Coordinate-derived noise keeps the artwork stable across runs and restarts.
function grain(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function line(g: Phaser.GameObjects.Graphics, points: { x: number; y: number }[]) {
  g.beginPath();
  g.moveTo(points[0].x, points[0].y);
  for (const p of points.slice(1)) g.lineTo(p.x, p.y);
  g.strokePath();
}

function strata(g: Phaser.GameObjects.Graphics, m: Material, amount: number) {
  for (let row = 0; row < 4; row++) {
    const y = 16 + row * 32;
    const points = Array.from({ length: 33 }, (_, i) => ({
      x: i * 8,
      y: y + Math.sin(i * Math.PI / 8 + row * Math.PI / 2) * amount,
    }));
    g.lineStyle(2, m.shade, 0.38);
    line(g, points);
    g.lineStyle(1.4, m.light, 0.46);
    line(g, points.map(p => ({ x: p.x, y: p.y - 2 })));
  }
}

function masonry(g: Phaser.GameObjects.Graphics, m: Material, style: Material['style']) {
  for (let row = 0; row < 4; row++) {
    const y = row * 32;
    const offset = row % 2 ? -32 : 0;
    for (let x = offset; x < 256; x += 64) {
      g.lineStyle(2, m.shade, 0.65);
      g.strokeRoundedRect(x + 1, y + 1, 62, 30, 4);
      g.lineStyle(1.5, m.light, 0.65);
      g.lineBetween(x + 6, y + 4, x + 56, y + 4);
      if (style === 'metal') {
        for (const dx of [7, 57]) {
          g.fillStyle(m.shade, 0.85); g.fillCircle(x + dx, y + 24, 2.5);
          g.fillStyle(m.light, 0.85); g.fillCircle(x + dx - 0.7, y + 23, 1.1);
        }
      } else if (style === 'ruins' && (row + Math.abs(x / 32)) % 3 === 0) {
        g.lineStyle(1.6, m.shade, 0.7);
        line(g, [{x:x+40,y:y+2},{x:x+34,y:y+11},{x:x+39,y:y+17},{x:x+35,y:y+24}]);
      }
    }
  }
}

function paintFill(g: Phaser.GameObjects.Graphics, m: Material) {
  g.fillStyle(m.base, 1);
  g.fillRect(0, 0, 256, 128);
  if (m.style === 'masonry' || m.style === 'ruins' || m.style === 'metal') {
    masonry(g, m, m.style);
  } else {
    strata(g, m, m.style === 'sand' ? 5 : m.style === 'snow' ? 2 : 3.5);
  }
  if (m.style === 'ice') {
    for (const x of [22, 107, 191]) {
      g.lineStyle(2, m.light, 0.62);
      line(g, [{x, y: 7}, {x: x + 8, y: 21}, {x: x + 5, y: 34}, {x: x + 17, y: 48}]);
      g.lineStyle(1.3, m.shade, 0.6);
      line(g, [{x: x + 8, y: 21}, {x: x + 18, y: 27}, {x: x + 22, y: 35}]);
    }
  } else if (m.style === 'cave') {
    for (const x of [24, 85, 151, 215]) {
      g.fillStyle(m.light, 0.7);
      g.fillTriangle(x, 68, x + 5, 54, x + 10, 70);
      g.fillStyle(m.shade, 0.65);
      g.fillTriangle(x + 5, 54, x + 10, 70, x + 5, 67);
      g.fillStyle(m.light, 0.5);
      g.fillTriangle(x + 10, 70, x + 15, 60, x + 17, 72);
    }
  } else if (m.style === 'space') {
    for (const [x, y] of [[35, 29], [119, 89], [207, 48]]) {
      g.lineStyle(2, m.shade, 0.72); g.strokeEllipse(x, y, 22, 12);
      g.lineStyle(1.5, m.light, 0.7); g.strokeEllipse(x - 1, y - 2, 15, 6);
      g.fillStyle(m.light, 0.8); g.fillCircle(x + 17, y + 8, 1.8);
    }
  }
  for (let i = 0; i < 32; i++) {
    const x = 8 + (i % 8) * 32 + grain(i + 1) * 12;
    const y = 7 + Math.floor(i / 8) * 32 + grain(i + 61) * 13;
    if (m.style === 'ice' || m.style === 'cave' || m.style === 'space') {
      const w = 3 + grain(i + 27) * 5;
      g.fillStyle(m.light, 0.46);
      g.fillTriangle(x, y - 4, x + w, y + 1, x + 1, y + 6);
      g.fillStyle(m.shade, 0.38);
      g.fillTriangle(x + 1, y + 6, x + w, y + 1, x + w + 2, y + 4);
    } else if (m.style === 'soil' || m.style === 'stone') {
      g.fillStyle(m.shade, 0.46); g.fillEllipse(x, y + 1, 7, 3.5);
      g.fillStyle(m.light, 0.62); g.fillEllipse(x - 1, y, 4.5, 2);
    } else if (m.style === 'snow' || m.style === 'sand') {
      g.lineStyle(1.5, m.light, 0.6); g.lineBetween(x - 4, y, x + 5, y - 1);
    }
  }
}

/** Draw only below the lip, leaving the collision surface unchanged. */
function paintCap(g: Phaser.GameObjects.Graphics, m: Material) {
  for (let i = 0; i < 8; i++) {
    const x = i * 32 + 8 + grain(i + 11) * 14;
    const y = 13 + grain(i + 38) * 8;
    if (m.style === 'soil') {
      g.lineStyle(1.5, m.shade, 0.6);
      line(g, [{x,y:8},{x:x+2,y:y},{x:x-2,y:y+5}]);
      g.fillStyle(m.light, 0.65); g.fillEllipse(x + 8, y + 3, 5, 2.5);
    } else if (m.style === 'metal' || m.style === 'masonry' || m.style === 'ruins') {
      g.lineStyle(1.5, m.shade, 0.5); g.lineBetween(x, 8, x, 29);
      g.fillStyle(m.light, 0.65); g.fillCircle(x + 4, 13, 1.8);
    } else {
      g.lineStyle(1.5, m.light, 0.7);
      g.lineBetween(x - 4, y + 3, x + 5, y + 1);
      g.lineStyle(1.3, m.shade, 0.45);
      g.lineBetween(x + 1, y + 7, x + 6, y + 5);
    }
  }
}

export function createTerrainDetails(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  for (const [name, material] of Object.entries(TERRAIN_MATERIALS)) {
    g.clear();
    paintFill(g, material);
    g.generateTexture(`ground_${name}_detail`, TERRAIN_DETAIL_WIDTH, TERRAIN_DETAIL_HEIGHT);
    g.clear();
    paintCap(g, material);
    g.generateTexture(`ground_${name}_detail_cap`, TERRAIN_DETAIL_WIDTH, 32);
  }
  g.destroy();
}
