import { drawWoodlandProps } from './woodlandProps';
import { createForestFinds } from './forestFinds';
import { snail, spiral } from './woodlandCreatures';
import type Phaser from 'phaser';
import { STORYBOOK as P, storybookPainter } from './storybookPrimitives';

// Public names remain stable for saved levels; the artwork is now softly rounded, not pixelated.
export const ANIMATED_ENEMY_TEXTURES = {
  forest_imp: [28, 42], snail: [32, 34], hedgehog: [28, 32], robot: [28, 34], crab: [28, 34],
} as const;

export function createPixelEnemies(scene: Phaser.Scene): void {
  const p = storybookPainter(scene);
  const { make, ellipse: e, round: r, blob, eye, cheek, mouth, triangle: t } = p;
  const feet = (w: number, y: number, phase: number, color = P.brown) => {
    const stride = phase === 1 ? 1.8 : phase === 2 ? -1.8 : 0;
    blob(color, P.brown, 2 + stride, y, 10, 4.5);
    blob(color, P.brown, w - 12 - stride, y, 10, 4.5);
  };
  const walkers = {
    // A sprouting forest imp with leaf ears and a bell collar.
    forest_imp: (phase: number) => {
      const sway = phase === 1 ? 2 : phase === 2 ? -2 : 0;
      feet(28, 37, phase, P.greenShade);
      blob(0x65bca7, 0x418875, 4, 21, 20, 19);
      e(0xcceca6, 8, 28, 12, 9);
      r(P.greenShade, 12 + sway, 4, 3, 10);
      blob(P.green, P.greenShade, 4 + sway, 1, 11, 7);
      blob(0xbfdf70, P.greenShade, 13 + sway, 0, 11, 7);
      t(P.outline, 0, 10, 9, 15, 5, 23); t(P.outline, 28, 10, 19, 15, 23, 23);
      t(P.green, 2, 13, 9, 16, 5, 21); t(P.green, 26, 13, 19, 16, 23, 21);
      blob(0x7acc9f, P.greenShade, 3, 8, 22, 21);
      eye(7, 14, 6, 9); eye(16, 14, 6, 9);
      cheek(5, 22); cheek(19, 22); mouth(12, 23);
      blob(P.gold, P.goldShade, 12 + sway, 27, 6, 6);
    },
    snail: (phase: number) => snail(p, phase),
    hedgehog: (phase: number) => {
      feet(28, 27, phase);
      for (const [x, y] of [[0, 9], [3, 3], [11, 0], [20, 4]]) {
        t(P.outline, x, y, x + 8, 11, x + 3, 23);
        t(0xd67a52, x + 1, y + 3, x + 7, 12, x + 3, 19);
      }
      blob(0xa36765, 0x865066, 1, 10, 24, 19);
      blob(0xffcc98, P.brown, 10, 12, 16, 17);
      eye(16, 15, 6, 8); cheek(12, 22, 4);
      e(P.outline, 23, 20, 5, 4);
    },
    robot: (phase: number) => {
      feet(28, 29, phase, P.blueShade);
      r(P.outline, 2, 5, 24, 24, 7); r(P.blueShade, 3, 6, 22, 22, 6);
      r(P.blue, 4, 6, 20, 19, 6); e(P.cream, 6, 7, 11, 3, 0.55);
      r(P.outline, 6, 12, 16, 8, 3); eye(8, 12.5, 5, 6); eye(17, 12.5, 4, 6);
      mouth(11, 23, 7); r(P.blueShade, 0, 16, 4, 10, 2); r(P.blueShade, 24, 16, 4, 10, 2);
      r(P.outline, 12, 1, 3, 5, 1); blob(P.red, P.redShade, 10, 0, 7, 4);
    },
    crab: (phase: number) => {
      const lift = phase === 1 ? 2 : phase === 2 ? -2 : 0;
      for (let i = 0; i < 3; i++) { e(P.redShade, 2 + i * 2, 26 + (i % 2 ? lift / 2 : 0), 7, 5); e(P.redShade, 19 - i * 2, 26 - (i % 2 ? lift / 2 : 0), 7, 5); }
      blob(P.red, P.redShade, 3, 15, 22, 15);
      r(P.redShade, 7, 10, 4, 10, 2); r(P.redShade, 18, 10, 4, 10, 2);
      blob(P.red, P.redShade, 0, 11 - lift, 7, 10); blob(P.red, P.redShade, 21, 11 + lift, 7, 10);
      eye(7, 7, 5, 9); eye(18, 7, 5, 9); cheek(5, 22, 5); cheek(19, 22, 5); mouth(12, 25, 5);
    },
  };
  for (const type of Object.keys(walkers) as (keyof typeof walkers)[]) {
    const [w, h] = ANIMATED_ENEMY_TEXTURES[type];
    make(type, w, h, () => walkers[type](0));
    for (const phase of [1, 2]) make(`${type}_walk${phase}`, w, h, () => walkers[type](phase));
  }
  make('snail_shell', 32, 34, () => {
    blob(0xa6e5cb, 0x5ca699, 2, 24, 28, 10);
    spiral(p, 8, 18, 16);
  });
  // A woodpecker emerging from a hollow trunk.
  const woodpecker = (open: boolean) => {
    blob(0x7793c2, P.blueShade, 4, 17, 18, 27);
    blob(0x4d6286, P.outline, 1, 19, 11, 18);
    t(P.redShade, 9, 12, 1, 2, 15, 7); t(P.red, 11, 7, 11, 0, 20, 8);
    blob(0x729ed2, P.blueShade, 2, 5, 21, 21);
    e(P.cream, 9, 11, 12, 13);
    eye(11, 10, 7, 9); cheek(8, 20);
    t(P.goldShade, 18, 17, 28, open ? 23 : 17, 18, 21);
    t(P.gold, 17, 13, 28, open ? 14 : 17, 17, 18);
  };
  make('woodpecker', 28, 44, () => woodpecker(true)); make('woodpecker_open', 28, 44, () => woodpecker(true)); make('woodpecker_closed', 28, 44, () => woodpecker(false));
  const ghost = (shy: boolean, color = 0xc4a2ed) => {
    t(P.blueShade, 2, 0, 14, 9, 4, 16);
    t(P.blueShade, 30, 0, 18, 9, 28, 16);
    t(color, 4, 3, 11, 9, 5, 14); t(color, 28, 3, 21, 9, 27, 14);
    t(color, 2, 32, 9, 18, 23, 24);
    blob(color, P.blueShade, 2, 5, 28, 23);
    t(P.gold, 13, 9, 19, 9, 16, 13);
    if (shy) {
      r(P.outline, 8, 16, 6, 2); r(P.outline, 19, 16, 6, 2);
      blob(0xe4d8ff, P.blueShade, 6, 17, 9, 9);
      blob(0xe4d8ff, P.blueShade, 18, 17, 9, 9);
    } else {
      eye(9, 13, 5, 7); eye(20, 13, 5, 7); mouth(14, 21);
      cheek(6, 20, 5); cheek(22, 20, 4);
    }
  };
  make('wisp', 32, 34, () => ghost(false)); make('wisp_shy', 32, 34, () => ghost(true));
  make('ghost', 32, 32, () => ghost(false, 0x91e2d4));
  make('dart_acorn', 30, 26, () => {
    t(P.greenShade, 18, 10, 30, 3, 25, 16); t(P.green, 18, 12, 30, 22, 26, 10);
    blob(P.earth, P.brown, 1, 5, 23, 18);
    blob(P.brown, P.outline, 16, 2, 10, 22);
    eye(6, 8, 7, 8, -1); cheek(8, 17);
  });
  make('falling_stump', 32, 34, () => {
    r(P.outline, 1, 5, 30, 28, 8); r(P.brown, 3, 7, 26, 24, 6);
    for (const x of [6, 13, 22]) r(P.earth, x, 9, 3, 20);
    blob(P.green, P.greenShade, 0, 1, 21, 11); blob(P.green, P.greenShade, 15, 2, 17, 9);
    eye(6, 14, 7, 9); eye(19, 14, 7, 9);
    t(P.cream, 10, 26, 16, 33, 22, 26);
  });
  make('owl', 40, 40, () => {
    blob(0xa38ac4, P.blueShade, 0, 4, 13, 27);
    blob(0xa38ac4, P.blueShade, 27, 4, 13, 27);
    blob(0x82678e, P.outline, 7, 6, 26, 32);
    e(0xffdeb4, 13, 21, 14, 14);
    for (const x of [7, 20]) {
      e(P.earth, x, 7, 13, 16); eye(x + 3, 10, 8, 11);
      blob(P.gold, P.goldShade, x + 2, 33, 9, 6);
    }
    t(P.goldShade, 16, 19, 24, 19, 20, 25);
  });
  make('squid', 32, 32, () => {
    for (let i = 0; i < 4; i++) r(0xd995de, 4 + i * 7, 15, 4, 16 - i % 2 * 4);
    blob(0xf1abe2, 0xb478bd, 1, 1, 30, 22);
    eye(8, 9, 5, 8); eye(20, 9, 5, 8); cheek(6, 17, 5); cheek(22, 17, 5);
  });
  make('ufo', 32, 44, () => { blob(P.blue, P.blueShade, 6, 7, 20, 18); blob(0xb2abd9, P.blueShade, 0, 21, 32, 13); e(P.cream, 6, 25, 4, 3); e(P.gold, 22, 25, 4, 3); e(P.goldShade, 10, 32, 12, 8); e(P.red, 13, 36, 6, 7); });
  make('boss', 32, 36, () => {
    // The dusk badger wears a crown of thorns and a scarlet mantle.
    feet(32, 31, 0);
    blob(0xaf4977, 0x804364, 1, 13, 30, 21);
    for (const x of [2, 21]) blob(0x735b87, P.outline, x, 6, 9, 10);
    blob(0x685883, P.outline, 2, 7, 28, 21);
    e(P.cream, 13, 9, 6, 16); e(P.cream, 9, 19, 14, 8);
    eye(7, 14, 6, 7); eye(20, 14, 6, 7); e(P.outline, 13, 20, 7, 4);
    for (const x of [6, 12, 18]) t(P.gold, x, 10, x + 4, 1, x + 8, 10);
    r(P.goldShade, 6, 9, 20, 3); e(P.red, 14, 7, 4, 5);
    blob(P.gold, P.goldShade, 13, 27, 6, 6);
  });
  make('fire_bar', 32, 32, () => { for (let i = 0; i < 4; i++) { blob(P.red, P.redShade, i * 8, 10, 8, 12); e(P.gold, i * 8 + 2, 12, 4, 7); } });
  p.destroy();
}

export function createPixelCoins(scene: Phaser.Scene): void {
  createForestFinds(scene);
}

export function createPixelBlocks(scene: Phaser.Scene): void {
  const p = storybookPainter(scene);
  const { make, rect, round: r, ellipse: e } = p;
  const terrains: Record<string, { fill: number; dark: number; fleck: number; cap: number; light: number }> = {
    grass: { fill: 0xc99072, dark: 0xaf755f, fleck: 0xe8bc91, cap: 0x8ed978, light: 0xd5efa0 },
    snow: { fill: 0x9ebed1, dark: 0x82a7c2, fleck: 0xc2dfeb, cap: 0xf3fcff, light: 0xffffff },
    sand: { fill: 0xe2bb7f, dark: 0xc49b69, fleck: 0xf5d8a5, cap: 0xf2d592, light: 0xffedbb },
    ice: { fill: 0x91d1e7, dark: 0x69accd, fleck: 0xc4edf3, cap: 0xe0faff, light: 0xffffff },
    cave: { fill: 0x9983a9, dark: 0x786b90, fleck: 0xb6a2c3, cap: 0xc4a6d0, light: 0xe1caec },
    castle: { fill: 0x8d9bb8, dark: 0x6c7e9d, fleck: 0xb2c1d5, cap: 0xafc3de, light: 0xe0e7f7 },
    ruins: { fill: 0xbba485, dark: 0x9a876f, fleck: 0xddc9a7, cap: 0xe4d3ae, light: 0xf7e8c8 },
    metal: { fill: 0x93afb9, dark: 0x708e9d, fleck: 0xc0d1d7, cap: 0xc0d8dc, light: 0xe9f5f4 },
    space: { fill: 0x8e8cbd, dark: 0x706d9e, fleck: 0xb9b1dd, cap: 0xc6c4ed, light: 0xe9e4ff },
    stone: { fill: 0xb3a9aa, dark: 0x948a99, fleck: 0xd1c4be, cap: 0xd5c7c3, light: 0xf0e4dd },
  };
  for (const [name, colors] of Object.entries(terrains)) {
    const fill = () => { rect(colors.fill, 0, 0, 32, 32); e(colors.fleck, 4, 6, 8, 4, 0.65); e(colors.dark, 23, 21, 5, 3, 0.4); e(colors.fleck, 13, 26, 5, 3, 0.55); };
    make(`ground_${name}_fill`, 32, 32, fill);
    make(`ground_${name}`, 32, 32, () => {
      fill(); rect(colors.dark, 0, 5, 32, 4); rect(colors.cap, 0, 0, 32, 7); rect(colors.light, 0, 0, 32, 2);
      if (name === 'grass' || name === 'snow') { e(colors.cap, 0, 3, 12, 7); e(colors.cap, 10, 4, 12, 6); e(colors.cap, 20, 3, 12, 7); }
      if (name === 'grass') { e(0xf4a5b1, 7, 3, 3, 3); e(0xffe5a0, 23, 4, 3, 3); }
      if (name === 'ice') { r(colors.light, 5, 13, 2, 7, 1); r(colors.light, 8, 10, 6, 2, 1); }
    });
  }
  make('ground_water', 32, 32, () => { rect(0x77b9d8, 0, 0, 32, 32); e(0xc6edf2, 1, 3, 12, 4, 0.7); e(0xb0e5ef, 18, 7, 13, 3, 0.55); });
  make('ground_lava', 32, 32, () => { rect(0xb75667, 0, 0, 32, 32); rect(0xf89777, 0, 0, 32, 9); e(0xffd08a, 2, 2, 11, 5); e(0xffb580, 20, 4, 10, 5); });
  const block = (used: boolean) => {
    const metal = used ? 0xafa298 : P.gold;
    r(P.outline, 0, 0, 32, 32, 6);
    r(used ? 0xbba591 : 0xa26249, 1, 1, 30, 30, 5);
    r(used ? 0xd3c7b9 : 0xe59a57, 2, 2, 28, 12, 5);
    r(P.cream, 5, 3, 22, 2);
    r(used ? 0x897970 : P.outline, 1, 13, 30, used ? 7 : 3);
    for (const x of [4, 24]) {
      r(metal, x, 2, 4, 28, 1);
      for (const y of [6, 24]) e(P.brown, x + 1, y, 2, 2);
    }
    if (!used) {
      r(P.outline, 10, 10, 12, 12, 4); r(P.gold, 11, 11, 10, 10, 3);
      e(P.outline, 14, 13, 4, 4); r(P.outline, 15, 15, 2, 4);
    }
  };
  make('question', 32, 32, () => block(false)); make('question_used', 32, 32, () => block(true));
  drawWoodlandProps(p);
  for (const [key, color] of [['platform_easy', P.green], ['platform_medium', P.blue], ['platform_hard', 0xdba1b5]] as const) make(key, 64, 24, () => { r(P.outline, 0, 0, 64, 24, 5); r(color, 1, 1, 62, 21, 4); r(P.cream, 3, 2, 58, 3, 1.5, 0.65); for (let x = 8; x < 64; x += 16) e(0xffffff, x, 12, 3, 3, 0.35); });
  make('cloud_block', 32, 32, () => { e(0xa8c8e6, 1, 12, 30, 19); e(P.cream, 1, 8, 30, 19); e(P.cream, 5, 3, 15, 20); e(P.cream, 16, 5, 13, 20); e(0xffffff, 7, 6, 9, 4, 0.7); });
  make('spike', 24, 16, () => { r(P.blueShade, 0, 12, 24, 4, 1); for (const x of [0, 8, 16]) { p.triangle(P.outline, x, 13, x + 4, 0, x + 8, 13); p.triangle(P.cream, x + 1.5, 12, x + 4, 3, x + 6.5, 12); } });
  p.destroy();
}

export function createPixelItems(scene: Phaser.Scene): void {
  const p = storybookPainter(scene);
  const { make, blob, ellipse: e, round: r, triangle: t } = p;
  make('mushroom', 32, 28, () => {
    t(P.outline, 3, 13, 29, 13, 16, 28);
    blob(0xff536c, 0xb83656, 3, 5, 26, 19);
    t(0xe33e60, 6, 16, 26, 16, 16, 27);
    for (const [x, y] of [[8, 12], [15, 12], [22, 12], [12, 16], [19, 16], [15, 21]])
      e(0xffde9d, x, y, 2, 3);
    e(P.cream, 6, 9, 5, 2, 0.6);
    r(P.greenShade, 15, 0, 3, 7);
    t(P.greenShade, 16, 4, 3, 3, 10, 10); t(P.greenShade, 16, 4, 29, 3, 22, 10);
    t(P.green, 10, 4, 22, 4, 16, 12);
  });
  make('flower', 32, 32, () => {
    // Star-tipped wand with a lilac grip.
    t(P.outline, 1, 29, 20, 8, 5, 32); t(P.outline, 5, 32, 20, 8, 24, 12);
    t(0xc5a9ee, 3, 29, 20, 10, 5, 31); t(0xc5a9ee, 5, 31, 20, 10, 22, 12);
    blob(P.gold, P.goldShade, 0, 25, 7, 7);
    const points = Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 5 : 10.5;
      return { x: 21 + Math.cos(a) * rad, y: 11 + Math.sin(a) * rad };
    });
    p.g.fillStyle(0xe99937); p.g.fillPoints(points, true);
    blob(P.gold, P.goldShade, 15, 5, 12, 12);
    e(P.cream, 18, 7, 5, 5);
    for (const [x,y] of [[5, 8], [26, 23]]) { r(P.gold, x, y, 2, 6); r(P.gold, x - 2, y + 2, 6, 2); }
  });
  make('star', 32, 36, () => {
    for (const side of [-1, 1]) {
      const wingX = side < 0 ? 0 : 16;
      const tip = 16 + side * 6;
      t(P.outline, 15, 14, 17, 14, tip, 3);
      e(P.outline, tip - 1.5, 1, 3, 3);
      blob(P.goldShade, 0xc76440, wingX + 1, 18, 14, 15);
      blob(P.gold, 0xef9946, wingX, 5, 16, 18);
      e(P.cream, wingX + 4, 9, 6, 6);
      e(0xffef99, wingX + 5, 23, 6, 6);
    }
    r(P.outline, 14, 12, 4, 18); e(P.outline, 13, 10, 6, 6);
    e(P.cream, 14, 11, 2, 2);
  });
  p.destroy();
}
