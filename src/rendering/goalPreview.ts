import type Phaser from 'phaser';
import { GAME_WIDTH } from '../config';

/** The small illustrations shared by the goal card and Millis Bilderbuch. */
const MOTIFS = [
  [['flower', 'Die Blütentreppe'], ['apple', 'Das Apfelrennen'], ['log', 'Der hohle Stamm'], ['nest', 'Das Vogelnest'], ['mushrooms', 'Die Pilzterrassen'], ['mill', 'Die Windmühle']],
  [['sand', 'Der Sandvorhang'], ['oasis', 'Die Oasenstufen'], ['mirror', 'Die Sonnenspiegel'], ['dragonfly', 'Die Libellenschleife'], ['fan', 'Die Staubfächer'], ['pillar', 'Die Steilküste']],
  [['shell', 'Die Muschelkette'], ['bubble', 'Die Luftglocken'], ['coral', 'Die Fächerkoralle'], ['harp', 'Die Harfenbögen'], ['squid', 'Der Leuchtfischschwarm'], ['horn', 'Das Muschelhorn']],
  [['ice', 'Die Schlittenspuren'], ['iceberg', 'Die Schneeinseln'], ['key', 'Der Eisschlüssel'], ['echo', 'Die Eiswand'], ['aurora', 'Das Polarlicht'], ['icicle', 'Die Eiszapfen']],
  [['ring', 'Die Wolkenringe'], ['kite', 'Der Papierdrachen'], ['harp', 'Die Wolkenorgel'], ['tower', 'Der Nebelturm'], ['cloud', 'Die Flugschatten'], ['cloud', 'Der Wolkenbruch']],
  [['acorn', 'Das Eichelrennen'], ['branch', 'Der Blättervorhang'], ['firefly', 'Die Glühwürmchenspalte'], ['feather', 'Die Flügelsamen'], ['shell', 'Der hohle Waldstamm'], ['branch', 'Die Astschauer']],
  [['fountain', 'Der Brunnenbogen'], ['awning', 'Der Markisenhof'], ['drain', 'Der Dorfkanal'], ['smoke', 'Die Schornsteinringe'], ['cart', 'Der Marktkarren'], ['bell', 'Die Glockenböe']],
  [['pearl', 'Die Perle am Steg'], ['shell', 'Die Muschelbuchten'], ['coconut', 'Die schwimmende Kokosnuss'], ['bird', 'Die Klippennester'], ['crab', 'Die Krabbenzange'], ['buoy', 'Die steigenden Bojen']],
  [['parcel', 'Das rote Paket'], ['piston', 'Die Kolbenfolge'], ['steam', 'Die Dampfpfeifen'], ['basket', 'Das Gegengewicht'], ['robot', 'Die Roboterwende'], ['press', 'Die Paketpresse']],
  [['rock', 'Die Basaltstufen'], ['raft', 'Die glühenden Flöße'], ['vent', 'Die Obsidianmündungen'], ['harp', 'Die Kraterringe'], ['ash', 'Die Aschewellen'], ['lava', 'Die Flucht vor der Lava']],
  [['clock', 'Die Standuhr'], ['mirror', 'Der Flurspiegel'], ['shoes', 'Die Geisterschuhe'], ['gate', 'Der Mondhof'], ['mask', 'Die Geisterchöre'], ['vault', 'Das Gewölbe']],
  [['fossil', 'Das versteinerte Tier'], ['pillar', 'Die Sonnensäulen'], ['drum', 'Die Säulentrommel'], ['bowl', 'Das Spiegelbecken'], ['eye', 'Die Wächteraugen'], ['pyramid', 'Die Sandpyramide']],
  [['ridge', 'Die beiden Grate'], ['band', 'Die Felsbänder'], ['feather', 'Die Windfahne'], ['crystal', 'Der Felsschacht'], ['egg', 'Das Adlernest'], ['crack', 'Der Stampfer']],
  [['orbit', 'Die Schwerkraftringe'], ['stars', 'Das Sternbild'], ['station', 'Die Raumstation'], ['dish', 'Die Antennenschüsseln'], ['ufo', 'Die UFO-Formation'], ['nova', 'Die Nova']],
  [['pennant', 'Die Burgwimpel'], ['chain', 'Die Zugbrücke'], ['window', 'Die Kerkerfenster'], ['bell', 'Die Turmglocke'], ['banner', 'Die Gegnerbanner'], ['shield', 'Das Bosswappen']],
] as const;

export type PreviewSymbol = typeof MOTIFS[number][number][0];
export const PREVIEW_COUNT = MOTIFS.length * 6;

export function getPreviewMotif(index: number): { symbol: PreviewSymbol; label: string } {
  const safe = Number.isInteger(index) && index >= 0 && index < PREVIEW_COUNT ? index : 0;
  const [symbol, label] = MOTIFS[Math.floor(safe / 6)][safe % 6];
  return { symbol, label };
}

export function goalPreviewFor(levelIndex: number, count: number) {
  if (!Number.isInteger(levelIndex) || levelIndex < 0 || levelIndex >= count || count < 1) return undefined;
  const ending = levelIndex === count - 1;
  const next = ending ? 0 : levelIndex + 1;
  return { next, ending, ...getPreviewMotif(next) };
}

// Sky, distant hills, ground and the light used for each world.
const PALETTES = [
  [0xb9e8d2, 0x7fbd93, 0x4e946d, 0xffe6a3],
  [0xf8d49b, 0xe9aa72, 0xb97851, 0xffefb5],
  [0x9bdde0, 0x63b5c3, 0x43899e, 0xffdba0],
  [0xd2e9f2, 0x9fc3df, 0x779bb9, 0xf2fbff],
  [0xb9dcec, 0x8db5d7, 0x7197bd, 0xffedb5],
  [0xc1dbac, 0x8db679, 0x588c65, 0xffda86],
  [0xf3d8ac, 0xd7ac83, 0xa57e64, 0xffebaa],
  [0xb4e3df, 0x82bdc8, 0xc49b70, 0xffe5a5],
  [0xb9cdd5, 0x8da8b4, 0x667d8a, 0xffd68c],
  [0x765d77, 0xad7065, 0x694e59, 0xffad59],
  [0x928bb6, 0x6d6996, 0x554e77, 0xf0c6df],
  [0xe8c69a, 0xc79973, 0xa47759, 0xffe5ad],
  [0xe6b393, 0xc08470, 0x985e58, 0xffde9c],
  [0x777eae, 0x626e9d, 0x535e8b, 0xb6edff],
  [0xd6c2ab, 0xad9b96, 0x7f7883, 0xffe0a1],
] as const;

/** Draw in a local 100 × 76 rectangle. The caller positions and scales the Graphics. */
export function drawPreviewArt(g: Phaser.GameObjects.Graphics, index: number, foregroundOnly = false): void {
  const world = Math.max(0, Math.min(14, Math.floor(index / 6) || 0));
  const [sky, hills, ground, light] = PALETTES[world];
  const dark = 0x445661, pink = 0xe77989, gold = 0xf4b85e, green = 0x6cab78, blue = 0x79bccb;
  const ellipse = (x: number, y: number, w: number, h: number, color: number) =>
    g.fillStyle(color).fillEllipse(x, y, w, h);
  const line = (x: number, y: number, xx: number, yy: number, color: number = dark, width = 2) =>
    g.lineStyle(width, color, 0.95).lineBetween(x, y, xx, yy);
  const tri = (x: number, y: number, xx: number, yy: number, xxx: number, yyy: number, color: number) =>
    g.fillStyle(color).fillTriangle(x, y, xx, yy, xxx, yyy);
  const box = (x: number, y: number, w: number, h: number, color: number, r = 3) =>
    g.fillStyle(color).fillRoundedRect(x, y, w, h, r);
  const ring = (x: number, y: number, w: number, h: number, color: number = light, width = 2) =>
    g.lineStyle(width, color).strokeEllipse(x, y, w, h);
  const star = (x: number, y: number, r: number, color: number = light) => {
    tri(x, y - r, x - r * .35, y, x + r * .35, y, color);
    tri(x - r, y, x, y - r * .35, x, y + r * .35, color);
    tri(x + r, y, x, y - r * .35, x, y + r * .35, color);
    tri(x, y + r, x - r * .35, y, x + r * .35, y, color);
  };
  const flower = (x: number, y: number, size: number, color: number = pink) => {
    line(x, y + 3, x, 64, green, 3);
    ellipse(x - 5, y + 12, 12, 5, green);
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 2 / 5 - Math.PI / 2;
      ellipse(x + Math.cos(a) * size * .62, y + Math.sin(a) * size * .62, size, size, color);
    }
    ellipse(x, y, size * .8, size * .8, light);
  };
  const mushroom = (x: number, y: number, size: number) => {
    box(x - size * .22, y, size * .44, size * .7, 0xf6d9aa);
    ellipse(x, y, size * 1.5, size * .7, pink);
    ellipse(x, y - size * .2, size * 1.1, size * .55, pink);
    ellipse(x - size * .3, y - 2, size * .27, size * .16, light);
  };
  const ringAt = (x: number, y: number, w: number, h: number) => {
    ring(x, y, w, h, dark, 5); ring(x, y - 1, w, h, light, 2);
  };
  const bird = (x: number, y: number, color: number = light) => {
    ellipse(x, y, 13, 7, color); ellipse(x + 5, y - 3, 6, 6, color);
    tri(x - 5, y, x - 11, y - 5, x - 7, y + 2, color);
    tri(x + 8, y - 3, x + 12, y - 1, x + 8, y, gold);
    ellipse(x + 6, y - 4, 2, 2, dark);
  };
  if (!foregroundOnly) {
    g.clear();
    box(0, 0, 100, 76, sky, 7);
    ellipse(78, 15, 17, 17, light);
    ellipse(20, 52, 100, 26, hills); ellipse(81, 52, 96, 24, hills);
    box(0, 60, 100, 16, ground, 5);
    line(8, 63, 24, 63, light, 1); line(76, 67, 91, 67, light, 1);
  }
  const symbol = getPreviewMotif(index).symbol;
  switch (symbol) {
    case 'flower':
      flower(28, 48, 10); flower(48, 35, 13, 0xbc9be5); flower(71, 23, 15, gold); break;
    case 'apple':
      ellipse(50, 60, 36, 5, ground); ellipse(44, 39, 21, 28, pink); ellipse(55, 39, 21, 28, pink);
      line(50, 27, 53, 18); ellipse(59, 20, 13, 6, green); ellipse(42, 34, 6, 8, light); break;
    case 'log':
    case 'branch':
      box(17, 34, 65, 22, 0x996c49, 9); ellipse(76, 45, 19, 23, gold); ellipse(76, 45, 11, 15, dark);
      line(23, 40, 61, 40, light); if (symbol === 'branch') {
        line(41, 36, 54, 18, ground, 5); ellipse(59, 18, 19, 10, green);
        if (index === 35) { ellipse(33, 25, 8, 4, green); ellipse(73, 29, 9, 5, gold); line(29, 21, 33, 25, light, 1); }
        else { ellipse(45, 22, 16, 8, green); ellipse(69, 20, 13, 7, green); }
      } break;
    case 'nest':
    case 'basket':
      ellipse(50, 45, 55, 14, dark); ellipse(50, 48, 50, 12, gold);
      for (let i = 0; i < 3; i++) ellipse(39 + i * 11, 39 - i % 2 * 3, 9, 12, light);
      line(28, 49, 68, 53, dark, 1); line(32, 54, 62, 48, dark, 1); break;
    case 'mushrooms':
      mushroom(27, 49, 11); mushroom(48, 37, 17); mushroom(71, 46, 13); break;
    case 'mill':
    case 'tower':
    case 'pillar':
      box(38, 29, 24, 35, gold); tri(34, 31, 50, 16, 66, 31, dark); box(46, 49, 8, 15, dark);
      if (symbol === 'mill') { line(29, 16, 70, 47, light, 4); line(69, 14, 30, 48, light, 4); ellipse(50, 31, 8, 8, dark); }
      else { line(39, 38, 61, 38, dark, 1); line(39, 44, 61, 44, dark, 1); } break;
    case 'sand':
    case 'ash':
    case 'lava':
      for (let i = 0; i < 5; i++) {
        const x = 25 + i * 12;
        tri(x - 5, 56, x, 20 + i % 3 * 5, x + 6, 56, symbol === 'lava' ? pink : gold);
      } break;
    case 'oasis':
    case 'fountain':
    case 'bowl':
      ellipse(50, 55, 60, 13, blue); box(46, 34, 8, 19, dark); ellipse(50, 34, 24, 7, light);
      for (const dx of [-16, -9, 9, 16]) { line(50, 28, 50 + dx, 39, blue, 2); ellipse(50 + dx, 41, 3, 5, light); } break;
    case 'mirror':
      ellipse(50, 35, 32, 40, dark); ellipse(50, 34, 26, 34, blue);
      line(42, 36, 55, 22, light, 2); line(46, 40, 60, 26, light, 2); box(47, 53, 6, 10, gold); break;
    case 'bird':
      bird(50, 37); bird(69, 25, gold); break;
    case 'feather':
      tri(34, 49, 45, 28, 63, 23, gold); tri(34, 49, 63, 23, 55, 43, light);
      line(30, 55, 63, 23, dark, 2);
      for (let i = 0; i < 3; i++) line(38 + i * 6, 43 - i * 6, 49 + i * 5, 43 - i * 6, pink, 1);
      break;
    case 'dragonfly':
      ellipse(50, 37, 8, 26, gold); ellipse(39, 30, 23, 7, light); ellipse(62, 30, 23, 7, light);
      ellipse(38, 39, 20, 6, blue); ellipse(63, 39, 20, 6, blue); ellipse(50, 23, 8, 8, dark); break;
    case 'fan':
    case 'coral':
      line(50, 62, 50, 32, dark, 3);
      for (let i = -2; i <= 2; i++) {
        line(50, 55, 50 + i * 10, 25 + Math.abs(i) * 4, pink, 4);
        ellipse(50 + i * 10, 25 + Math.abs(i) * 4, 7, 7, light);
      } break;
    case 'shell':
    case 'pearl':
      ellipse(50, 50, 41, 18, gold);
      for (let i = -2; i <= 2; i++) line(50, 52, 50 + i * 8, 30 + Math.abs(i) * 3, pink, 3);
      if (symbol === 'pearl') ellipse(50, 40, 13, 13, light); break;
    case 'bubble':
      for (const [x, y, r] of [[35, 42, 18], [56, 27, 20], [67, 46, 13]]) {
        ring(x, y, r, r, light, 2); ellipse(x - r / 5, y - r / 5, 4, 4, light);
      } break;
    case 'harp':
    case 'ring':
    case 'orbit':
      ringAt(50, 36, 42, 32); if (symbol === 'harp') {
        for (let i = -2; i <= 2; i++) line(50 + i * 6, 26, 50 + i * 6, 47, light, 1);
      } else ellipse(69, 26, 7, 7, gold); break;
    case 'crab':
      ellipse(50, 41, 32, 18, pink);
      for (const side of [-1, 1]) {
        line(50 + side * 13, 39, 50 + side * 23, 30, gold, 3);
        line(50 + side * 23, 30, 50 + side * 27, 24, pink, 4);
        line(50 + side * 23, 30, 50 + side * 30, 34, pink, 4);
        ellipse(50 + side * 7, 34, 5, 6, light);
      } break;
    case 'squid':
      ellipse(50, 34, 27, 22, pink);
      for (let i = 0; i < 4; i++) line(39 + i * 7, 40, 36 + i * 9, 52, gold, 3);
      ellipse(45, 32, 5, 6, light); ellipse(55, 32, 5, 6, light); break;
    case 'horn':
    case 'bell':
      tri(50, 21, 32, 49, 68, 49, gold); ellipse(50, 49, 40, 7, dark);
      ellipse(50, 53, 9, 7, light); ring(50, 20, 8, 8, light); break;
    case 'ice':
      for (let i = 0; i < 3; i++) {
        const y = 31 + i * 9;
        line(27, y + 3, 43, y, blue, 3); line(43, y, 65 - i * 3, y + 2, light, 2);
      } break;
    case 'iceberg':
      for (const [x, y, w] of [[28, 42, 18], [50, 29, 24], [72, 39, 19]]) {
        tri(x - w / 2, 55, x - 3, y, x + w / 2, 55, blue);
        tri(x - 3, y, x + 3, y + 9, x + w / 2, 55, light);
      } break;
    case 'crystal':
      for (const [x, y, w] of [[32, 35, 15], [51, 20, 21], [71, 38, 14]]) {
        tri(x, y, x - w / 2, 48, x, 60, blue); tri(x, y, x + w / 2, 48, x, 60, light);
      } break;
    case 'icicle':
      for (let i = 0; i < 4; i++) tri(25 + i * 14, 20, 38 + i * 14, 20, 32 + i * 14, 39 + i % 2 * 13, light);
      break;
    case 'key':
      ringAt(38, 31, 17, 17); line(44, 37, 64, 53, gold, 4); line(57, 48, 63, 42, gold, 3); break;
    case 'chain':
      for (let i = 0; i < 4; i++) ring(37 + i * 9, 25 + i * 10, 12, 17, i % 2 ? gold : dark, 3);
      break;
    case 'echo':
      box(65, 20, 8, 40, blue);
      for (let i = 0; i < 3; i++) {
        line(61 - i * 10, 28 + i * 3, 57 - i * 10, 37, light, 3);
        line(57 - i * 10, 37, 61 - i * 10, 46 - i * 3, light, 3);
      } break;
    case 'smoke':
    case 'steam':
    case 'aurora':
      for (let i = 0; i < 3; i++) {
        const y = 26 + i * 10;
        line(27, y + 5, 40, y, light, 3); line(40, y, 56, y + 4, light, 3); line(56, y + 4, 72, y - 3, light, 3);
      } break;
    case 'kite':
      tri(50, 16, 32, 33, 50, 37, pink); tri(50, 16, 68, 33, 50, 37, gold);
      tri(32, 33, 50, 37, 50, 49, blue); tri(68, 33, 50, 37, 50, 49, light);
      line(50, 49, 60, 60); ellipse(57, 56, 8, 4, pink); break;
    case 'cloud':
    case 'buoy':
      ellipse(36, 39, 25, 16, light); ellipse(51, 32, 29, 23, light); ellipse(68, 39, 23, 15, light);
      if (symbol === 'buoy') { box(45, 42, 11, 15, pink); ellipse(50, 42, 12, 5, gold); }
      else if (index === 29) { line(52, 23, 47, 34, dark, 2); line(47, 34, 55, 39, dark, 2); line(55, 39, 51, 49, dark, 2); ellipse(54, 56, 13, 4, blue); }
      else { ellipse(65, 50, 19, 5, blue); line(59, 52, 69, 52, light, 1); } break;
    case 'acorn':
      ellipse(50, 41, 24, 32, gold);
      ellipse(50, 29, 28, 11, dark); line(50, 26, 54, 18, green, 3);
      ellipse(45, 38, 5, 9, light); break;
    case 'coconut':
      ellipse(50, 53, 56, 9, blue); ellipse(50, 37, 27, 28, 0x996c49);
      line(44, 27, 40, 42, gold, 1); line(50, 25, 53, 45, gold, 1);
      ellipse(46, 32, 3, 3, dark); ellipse(53, 31, 3, 3, dark); ring(50, 53, 66, 12, light, 1); break;
    case 'egg':
      ellipse(50, 39, 25, 36, light); ellipse(44, 34, 5, 9, 0xffffff);
      for (let i = 0; i < 4; i++) ellipse(45 + i * 4, 43 + i % 2 * 4, 3, 3, gold);
      ellipse(50, 57, 43, 9, gold); break;
    case 'firefly':
    case 'stars':
    case 'nova':
      star(35, 30, 8); star(59, 24, 11); star(69, 44, 7); star(43, 48, 7);
      if (symbol === 'stars') { line(35, 30, 59, 24, light, 1); line(59, 24, 69, 44, light, 1); } break;
    case 'pennant':
      line(24, 21, 24, 63, gold, 3); line(24, 23, 76, 29, light, 2);
      for (let i = 0; i < 3; i++) tri(29 + i * 15, 24 + i * 2, 41 + i * 15, 25 + i * 2, 34 + i * 15, 38 + i * 2, pink);
      break;
    case 'awning':
    case 'banner':
      line(26, 22, 26, 63); line(74, 22, 74, 63);
      for (let i = 0; i < 6; i++) tri(26 + i * 8, 23, 34 + i * 8, 23, 31 + i * 8, 38, i % 2 ? light : pink);
      line(26, 22, 74, 22, gold); break;
    case 'drain':
    case 'gate':
    case 'window':
    case 'vault':
      box(30, 24, 40, 40, dark, 8); box(35, 29, 30, 35, blue, 5);
      for (let i = 0; i < 3; i++) line(41 + i * 9, 30, 41 + i * 9, 62, light, 2);
      if (symbol === 'gate') { ellipse(71, 21, 13, 13, light); line(33, 38, 67, 38, gold, 3); }
      if (symbol === 'vault') { tri(23, 29, 50, 15, 77, 29, gold); line(24, 29, 76, 29, light, 2); }
      break;
    case 'cart':
      box(29, 34, 42, 17, gold); ellipse(37, 55, 10, 10, dark); ellipse(63, 55, 10, 10, dark);
      line(33, 39, 66, 39, light, 2); break;
    case 'raft':
      for (let i = 0; i < 4; i++) box(25 + i * 13, 36 + i * 2, 14, 18, i % 2 ? gold : dark);
      line(30, 43, 74, 49, light, 2); line(29, 50, 73, 56, pink, 2); break;
    case 'parcel':
    case 'press':
    case 'piston':
    case 'station':
      box(33, 30, 34, 30, gold); line(50, 31, 50, 59, pink, 4); line(34, 40, 66, 40, dark, 1);
      if (symbol !== 'parcel') box(28, 20, 44, 8, blue);
      if (symbol === 'piston') { box(43, 13, 14, 8, dark); line(29, 56, 71, 56, blue, 3); }
      if (symbol === 'press') { box(29, 55, 42, 7, dark); line(37, 25, 37, 32, pink); line(63, 25, 63, 32, pink); } break;
    case 'robot':
      box(35, 29, 30, 25, blue); box(41, 22, 18, 8, gold);
      ellipse(43, 39, 5, 6, light); ellipse(57, 39, 5, 6, light);
      ellipse(38, 56, 13, 8, dark); ellipse(62, 56, 13, 8, dark); break;
    case 'ufo':
      ellipse(50, 39, 43, 15, gold); ellipse(50, 31, 23, 16, blue);
      for (let i = -1; i <= 1; i++) ellipse(50 + i * 11, 40, 5, 4, light); break;
    case 'vent':
    case 'rock':
    case 'ridge':
    case 'crack':
    case 'band':
      tri(22, 60, 40, 24, 57, 60, dark); tri(40, 24, 62, 30, 57, 60, gold);
      tri(57, 60, 62, 30, 79, 60, dark); line(48, 36, 52, 46, light, 2);
      if (symbol === 'vent') { ellipse(53, 30, 19, 6, dark); line(49, 25, 45, 18, pink, 3); line(58, 24, 64, 15, gold, 3); }
      if (symbol === 'ridge') { tri(17, 58, 27, 38, 36, 58, gold); }
      if (symbol === 'band') { line(31, 51, 72, 42, light, 4); }
      if (symbol === 'crack') { line(54, 27, 47, 39, pink, 3); line(47, 39, 56, 47, pink, 3); } break;
    case 'eye':
      ellipse(50, 37, 47, 21, dark); ellipse(50, 37, 40, 16, gold);
      ellipse(50, 37, 14, 14, blue); ellipse(50, 37, 6, 10, dark); break;
    case 'clock':
      ellipse(50, 37, 38, 38, dark); ellipse(50, 37, 32, 32, light);
      line(50, 37, 50, 25); line(50, 37, 60, 42); ellipse(50, 37, 5, 5, gold); break;
    case 'shoes':
      ellipse(40, 34, 11, 21, light); ellipse(58, 43, 11, 21, light);
      ellipse(38, 48, 8, 6, gold); ellipse(57, 57, 8, 6, gold); break;
    case 'mask':
    case 'shield':
      tri(31, 24, 69, 24, 50, 60, gold); ellipse(41, 33, 8, 5, dark); ellipse(59, 33, 8, 5, dark);
      star(50, 45, 5, light); break;
    case 'fossil':
      line(24, 47, 74, 30, light, 3);
      for (let i = 0; i < 5; i++) { const x = 30 + i * 9, y = 45 - i * 3; line(x, y, x - 3, y - 10, gold, 2); } break;
    case 'drum':
      box(34, 30, 32, 24, gold); ellipse(50, 30, 33, 9, light); ellipse(50, 54, 33, 8, dark);
      for (let i = 0; i < 3; i++) { const x = 35 + i * 10; line(x, 34, x + 5, 51, pink); line(x + 5, 51, x + 10, 34, pink); } break;
    case 'pyramid':
      tri(22, 60, 51, 18, 78, 60, gold); tri(51, 18, 58, 60, 78, 60, dark);
      for (let i = 0; i < 3; i++) line(37 - i * 5, 38 + i * 8, 56 + i * 2, 38 + i * 8, light, 1); break;
    case 'dish':
      tri(30, 25, 57, 48, 42, 47, blue); line(30, 25, 57, 48, light, 3);
      line(47, 46, 47, 60, gold, 4); star(60, 25, 5); break;
  }
}
