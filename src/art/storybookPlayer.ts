import type Phaser from 'phaser';

type Pose = 'idle' | 'walk1' | 'walk2' | 'jump' | 'fall';
export const STORYBOOK_PLAYER_SIZES = {
  player_idle: [30, 52], player_walk1: [30, 52], player_walk2: [30, 52], player_jump: [30, 52], player_fall: [30, 52],
  player_big_idle: [36, 52], player_big_walk1: [36, 52], player_big_walk2: [36, 52], player_big_jump: [36, 52], player_big_fall: [36, 52],
  player_fire_idle: [36, 52], player_fire_walk1: [36, 52], player_fire_walk2: [36, 52], player_fire_jump: [36, 52], player_fire_fall: [36, 52],
  fireball: [16, 16], title_milli: [144, 208],
} as const;

/** Milli, a woodland mushroom picker. The art changes; native Arcade geometry does not. */
export function createStorybookPlayer(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  let scale = 1;
  const ink = 0x644651;
  const skin = 0xffc99f;
  const skinLight = 0xffe2bc;
  const cream = 0xfff8e8;
  const hair = 0x8b452f;
  const ellipse = (color: number, x: number, y: number, w: number, h: number, alpha = 1) => {
    g.fillStyle(color, alpha); g.fillEllipse(x * scale, y * scale, w * scale, h * scale);
  };
  const rounded = (color: number, x: number, y: number, w: number, h: number, radius: number, alpha = 1) => {
    g.fillStyle(color, alpha); g.fillRoundedRect(x * scale, y * scale, w * scale, h * scale, radius * scale);
  };
  const make = (key: keyof typeof STORYBOOK_PLAYER_SIZES, draw: () => void) => {
    scale = key === 'title_milli' ? 4 : 1;
    g.clear();
    if (scene.textures.exists(key)) scene.textures.remove(key);
    draw();
    const [w, h] = STORYBOOK_PLAYER_SIZES[key];
    g.generateTexture(key, w, h);
  };

  const flower = (x: number, y: number, size: number, petals: number) => {
    for (let i = 0; i < 5; i++) {
      const angle = 2 * Math.PI * i / 5;
      ellipse(petals, x + Math.cos(angle) * size, y + Math.sin(angle) * size, size * 1.4, size * 1.4);
    }
    ellipse(0xe98b34, x, y, size * 1.25, size * 1.25);
  };
  const sparkle = (x: number, y: number, r: number) => {
    ellipse(0xffde68, x, y, 2 * r, r * 0.6);
    ellipse(0xffde68, x, y, r * 0.6, 2 * r);
    ellipse(cream, x, y, r * 0.36, 1.6 * r);
    ellipse(cream, x, y, 1.6 * r, r * 0.36);
  };

  const drawHero = (key: keyof typeof STORYBOOK_PLAYER_SIZES, big: boolean, magic: boolean, pose: Pose) => make(key, () => {
    const x = big ? 18 : 15;
    const stride = pose === 'walk1' ? 1 : pose === 'walk2' ? -1 : 0;
    const jumping = pose === 'jump', falling = pose === 'fall';
    const bob = stride > 0 ? 3 : falling ? 3 : 0;
    const head = (big ? 12 : 23) + bob;
    const shoulder = head + 10;
    const hem = (big ? 40 : 43) + (stride > 0 ? 1 : jumping ? -2 : falling ? -3 : 0);
    const gold = magic ? 0xffe98a : 0xffce36;
    const trim = magic ? 0x8446ac : 0xce6b2b;

    // Lift one boot at a time and keep the planted sole on the baseline.
    for (const side of [-1, 1]) {
      const footX = x + side * (stride ? 7 : jumping ? 6 : 4);
      const sole = side === (jumping ? -1 : falling ? 1 : stride) ? (jumping ? 45 : 48) : 52;
      rounded(ink, footX - 2.4, hem - 3, 5, sole - hem + 2, 1.5);
      rounded(cream, footX - 1.6, hem - 3, 3.2, sole - hem + 1, 1);
      rounded(0x22584d, footX - 3, sole - 6, 6, 6, 2);
      rounded(0x22584d, footX - 3, sole - 4.5, 8.5, 4.5, 2);
      rounded(0x3da679, footX - 2.2, sole - 5.5, 4.7, 4.2, 1);
      rounded(0x52be7c, footX - 2, sole - 4, 6.7, 2.8, 1.3);
      rounded(0x96dc87, footX - 3.2, sole - 6.4, 6.4, 1.5, 0.7);
    }

    const handY = shoulder + (jumping ? -4 : falling ? -2 : 3 + stride);
    const handX = x + (big ? 13 : 11.6);
    const basketX = x - (big ? 10 : 8.5);
    const rim = hem - 5 + stride;
    // Bent arms behind the dress connect the sleeves to the swinging handles.
    for (const [from, to, end] of [[x - 5, basketX + 1, rim - 5], [x + 6, handX, handY]]) {
      for (let i = 0; i <= 4; i++) {
        const part = i / 4;
        const armX = from + (to - from) * part;
        const armY = shoulder + (end - shoulder) * part + 1.8 * Math.sin(part * Math.PI);
        ellipse(trim, armX, armY, 5, 5);
        ellipse(gold, armX, armY, 3.8, 3.8);
      }
    }

    // The hem fans out as Milli falls. Stacked rounded bands form the pleats.
    const skirt = (big ? 22 : 18) + (falling ? 4 : 0);
    const waist = shoulder + (big ? 5 : 2);
    rounded(trim, x - 7, shoulder - 4, 14, waist - shoulder + 7, 4);
    rounded(gold, x - 6, shoulder - 3, 12, waist - shoulder + 5, 3);
    for (let i = 0; i < 4; i++) {
      const width = 13 + (skirt - 13) * i / 3;
      const top = waist - 2 + i * (hem - waist - 1) / 3;
      rounded(trim, x - width / 2, top, width, hem - top + 1, 2);
      rounded(gold, x - width / 2 + 1, top, width - 2, hem - top, 1.5);
    }
    rounded(cream, x - skirt / 2 + 2, hem - 1.8, skirt - 4, 1.2, 0.5);
    flower(x + 2, hem - 4.2, 1.25, 0xfffdf1);
    flower(x + 6, hem - 3.5, 0.82, 0xfffdf1);
    if (big) {
      rounded(trim, x - 6, waist - 2, 12, 1.9, 0.9);
      flower(x - 2, waist - 1.1, 1.35, cream);
    }
    ellipse(cream, x - 2, shoulder - 1, 5, 5);
    ellipse(cream, x + 3, shoulder - 1, 5, 5);

    // Alternating locks form two chestnut braids, with a different arc in each pose.
    for (const side of [-1, 1]) {
      const reach = falling ? -6 : jumping ? 9 : stride ? 3 + side * stride * 2 : 8;
      for (let i = 0; i < 5; i++) {
        const cx = x + side * (9 + i * (big ? 1.1 : 0.78)) + (i % 2 - 0.5) * 1.1;
        const cy = head + 2 + reach * i / 4;
        ellipse(ink, cx, cy, 5.1 - i * 0.42, 5.3 - i * 0.4);
        ellipse(i % 2 ? 0xc97442 : hair, cx, cy - 0.2, 4 - i * 0.38, 4.1 - i * 0.38);
      }
      const tip = x + side * (big ? 13.5 : 12.5);
      ellipse(0xc13669, tip, head + reach + 2, 4.8, 3.8);
      ellipse(0xff87a2, tip - 0.6, head + reach + 1.5, 2.6, 2);
    }

    // Round cheeks, a curved fringe, and a daisy tucked behind one ear.
    ellipse(ink, x, head, 23, 22);
    ellipse(hair, x, head - 0.3, 21.5, 20.6);
    ellipse(0xc56c3d, x - 0.5, head - 3, 18, 13);
    ellipse(skin, x + 1, head + 2, 18.7, 16.3);
    ellipse(skinLight, x + 1.5, head + 1.5, 17.4, 15.2);
    ellipse(hair, x - 5, head - 3.5, 10.2, 8.6);
    ellipse(0xb96135, x - 2.5, head - 6, 12, 7);
    ellipse(hair, x + 6, head - 4.8, 8, 6.3);
    ellipse(0xffc583, x - 2, head - 7.5, 7, 1.8, 0.56);
    flower(x - 7.8, head - 4.7, 2, magic ? 0xeecaff : cream);
    const gaze = jumping ? -1 : falling ? 1 : 0;
    for (const side of [-1, 1]) {
      const eyeX = x + 1.6 + side * 4;
      ellipse(cream, eyeX, head + 2, 4.7, 6);
      ellipse(0x35576e, eyeX + 0.4, head + 2 + gaze, 3.5, 4.9);
      ellipse(0xffffff, eyeX, head + 0.9 + gaze, 1.4, 1.8);
      ellipse(0xff887e, eyeX + side, head + 5.2, 4.5, 2.4, 0.62);
      for (const dx of [-1, 0, 1]) ellipse(0xb86546, eyeX + side + dx, head + 5 + (dx ? 0 : 0.7), 0.63, 0.7);
    }
    ellipse(0x9c484f, x + 1.6, head + 6.4, falling ? 2 : 4.6, jumping ? 3.2 : 2.5);
    if (!falling && !jumping) ellipse(skinLight, x + 1.6, head + 5.5, 5, 2.1);
    if (jumping) ellipse(0xff9096, x + 1.6, head + 7.2, 2.8, 1.1);

    ellipse(trim, x + 8, shoulder + 1, 7, 6.3);
    ellipse(gold, x + 8, shoulder + 0.5, 6, 5);
    if (magic) {
      rounded(0x723981, handX - 1, handY - 10, 2.5, 13, 1);
      ellipse(0xffb3de, handX, handY - 10, 9.5, 9.5, 0.36);
      sparkle(handX, handY - 10, 4.8);
    }
    ellipse(ink, handX, handY, 6.4, 6.4);
    ellipse(skin, handX, handY - 0.2, 5, 5);

    for (let i = 0; i <= 12; i++) {
      const a = i * Math.PI / 12;
      ellipse(0x814224, basketX + 4.7 * Math.cos(a), rim - 5.7 * Math.sin(a), 1.8, 1.8);
    }
    rounded(0x793f2c, basketX - 6, rim, 12, 7.6, 3);
    rounded(0xd38a3f, basketX - 5, rim + 1, 10, 5.6, 2);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        rounded(0xffcc79, basketX - 4.6 + col * 3 + row % 2, rim + 1.5 + row * 1.7, 2.3, 1.1, 0.5);
      }
    }
    rounded(0x854729, basketX - 6.4, rim - 1, 12.8, 2.6, 1.3);
    rounded(0xffdc93, basketX - 5.7, rim - 0.5, 11.4, 1.1, 0.5);
    ellipse(ink, basketX + 1, rim - 5, 5.6, 5.1);
    ellipse(skin, basketX + 1, rim - 5.3, 4.5, 4.1);
  });

  for (const pose of ['idle', 'walk1', 'walk2', 'jump', 'fall'] as const) {
    drawHero(`player_${pose}`, false, false, pose);
    drawHero(`player_big_${pose}`, true, false, pose);
    drawHero(`player_fire_${pose}`, true, true, pose);
  }
  make('fireball', () => {
    ellipse(0xb85be0, 8, 8, 16, 16, 0.36);
    ellipse(0xffb4d6, 9, 8, 12, 12, 0.66);
    sparkle(9, 8, 6.8);
    sparkle(3, 3, 2);
    sparkle(2, 12, 1.7);
  });
  drawHero('title_milli', true, false, 'idle');
  g.destroy();
}
