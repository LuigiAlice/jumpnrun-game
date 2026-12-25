import { gardenPiece } from './garden';
import type Phaser from 'phaser';

// Small painted cutouts. A shared 80-unit frame keeps the same silhouettes at map and plot scale.
const gold = '#ffcb54', pink = '#fb7570', leaf = '#74bf69', mint = '#a8e8d4';
const blue = '#68c5ea', wood = '#c18157', ivory = '#fff4d7', lilac = '#baa2ed', ink = '#324d59';
const path = (d: string, fill = 'none') => `<path d="${d}" fill="${fill}"/>`;
const dot = (x: number, y: number, r: number, fill = ivory) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const box = (x: number, y: number, w: number, h: number, fill = wood) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fill}"/>`;
const repeat = (n: number, paint: (i: number) => string) => Array.from({ length: n }, (_, i) => paint(i)).join('');
const spin = (n: number, shape: string) => repeat(n, i => `<g transform="rotate(${i * 360 / n} 40 36)">${shape}</g>`);
const face = (color: string) => dot(40, 36, 16, color) + dot(34, 34, 1, ink) + dot(46, 34, 1, ink) + path('M36 41q4 5 8 0');
const tree = box(35, 38, 10, 30) + path('M23 51C-8 43 14 12 27 19Q42 -6 58 20C85 20 73 60 49 51Q36 61 23 51Z', leaf);
const palm = path('M26 68Q47 52 38 21L46 21Q59 54 37 68Z', wood)
  + path('M40 23Q12 1 4 40L38 28Q12 33 21 51L42 30Q51 44 66 44L51 25L75 31Q68 5 46 21Q43 8 27 6Z', leaf);
const flower = path('M40 68V42M40 65Q13 63 17 51Q35 49 40 65Q52 42 65 54Q61 67 40 65', leaf)
  + spin(7, dot(40, 16, 10, pink)) + face(gold);
const house = box(19, 30, 42, 37, ivory) + box(34, 48, 12, 19) + path('M9 34L40 9L71 34Z', pink);
const bridge = (color: string) => path('M7 64V41Q40 -12 73 41V64H57Q40 15 23 64Z', color) + path('M30 22L33 39M50 22L47 39');
const pool = path('M4 54Q9 35 40 39Q75 37 76 54Q73 70 40 68Q3 69 4 54Z', blue) + path('M14 54q6 5 12 0t12 0M51 58h9');
const bird = dot(39, 39, 18, gold) + dot(44, 34, 2, ink) + path('M55 36L69 41L55 45Z', pink)
  + path('M35 41Q17 32 13 44Q21 60 35 41Z', ivory);
const nest = bird + path('M8 50Q39 56 72 50L60 66H20Z', wood) + path('M26 56l10 8M35 56l10 8M44 56l10 8');
const fish = path('M19 36L5 22V54L19 42Q42 72 71 38Q46 6 19 36Z', pink) + dot(54, 35, 3, ink) + path('M27 37L43 31L39 45Z', gold);
const sun = spin(8, path('M40 6V12')) + face(gold);
const moon = path('M53 8C8 8 12 73 58 58Q23 50 53 8Z', gold) + dot(58, 25, 4);
const wheel = dot(40, 36, 28, wood) + dot(40, 36, 23, mint) + spin(8, path('M40 12V36')) + dot(40, 36, 6, gold);
const bell = dot(40, 60, 6, pink) + path('M12 57C30 48 11 15 40 15S52 48 68 57Z', gold) + dot(40, 12, 4) + path('M30 28l-3 13');
const tower = box(24, 23, 32, 45, ivory) + path('M16 23L40 4L64 23Z', pink) + box(34, 30, 12, 14, blue);
const lantern = box(32, 5, 16, 62) + box(19, 14, 42, 44, gold) + path('M29 14V58M51 14V58') + dot(40, 35, 7);
const lanternNight = lantern + spin(4, path('M8 36H12'));
const crown = path('M11 23L28 36L40 13L52 36L69 23L61 59H19Z', gold) + dot(40, 42, 6, pink) + path('M19 52H61');
const cloud = path('M21 45C-5 47 5 20 20 24C20 4 54 4 56 24C77 13 82 48 60 45Z', ivory);
const rainbow = path('M6 57A34 34 0 0 1 74 57Z', pink) + path('M14 57A26 26 0 0 1 66 57Z', gold)
  + path('M22 57A18 18 0 0 1 58 57Z', mint) + dot(13, 57, 8) + dot(67, 57, 8);
const snow = spin(6, path('M40 6V36M32 13L40 20L48 13')) + dot(40, 36, 6, blue);
const track = path('M5 22Q20 65 48 45L70 30V42Q27 91 5 34Z', wood);
const pipes = repeat(5, i => box(10 + 12 * i, 9 + Math.abs(2 - i) * 10, 11, 55 - Math.abs(2 - i) * 10, [pink,gold,mint,blue,lilac][i]));
const wheels = dot(24, 60, 9, ink) + dot(56, 60, 9, ink);
const train = wheels + box(14, 33, 54, 21, pink) + box(14, 12, 26, 34, gold) + box(20, 17, 14, 14, blue) + box(52, 18, 10, 14);
const rock = path('M6 65L14 38L34 16L52 18L74 65Z', '#99a6ba') + path('M34 16L43 38L23 65M43 38L58 42');
const bubbles = dot(30, 35, 9, mint) + dot(53, 20, 11, blue) + dot(23, 11, 4);
const boat = path('M6 46H74L60 64H20Z', wood) + path('M37 7L13 40H37ZM44 11L66 40H44Z', ivory);
const ghost = (color: string) => path('M19 63V31C19 1 61 1 61 31V63L50 54L39 63L29 54Z', color)
  + dot(32, 33, 2, ink) + dot(48, 33, 2, ink) + dot(40, 42, 4, ink);
const small = (shape: string, x: number, y: number, k = .5) => `<g transform="translate(${x} ${y}) scale(${k})">${shape}</g>`;
const temple = box(13, 56, 54, 9, wood) + repeat(3, i => box(18 + 17 * i, 26, 10, 30, ivory)) + path('M7 27L40 8L73 27Z', gold);
const spiral = path('M10 60Q59 70 61 34C66 -4 5 11 24 41Q47 57 47 32Q39 18 34 32', leaf);
const planet = dot(40, 36, 24, lilac) + dot(32, 27, 6, pink) + path('M16 33C-37 90 116 5 63 26', gold);
const art: Record<string, string> = {
  Riesenblume: flower,
  Apfelbaum: tree + dot(26, 30, 6, pink) + dot(47, 21, 6, pink) + dot(54, 41, 6, pink),
  Klopfstamm: box(21, 12, 38, 55) + dot(40, 34, 12, ink) + small(bird, 25, 19, .45) + path('M30 49V58M51 17V22'),
  Vogelnest: nest,
  Maulwurfshügel: face(wood) + path('M6 64Q31 26 74 64Z', wood) + dot(40, 40, 5, pink),
  Windmühle: tower + spin(4, path('M40 36L30 9L40 4Z', gold)) + dot(40, 36, 5, pink),
  Schattenpalme: palm,
  Quellstein: rock + path('M19 63Q44 57 39 36Q43 51 59 63Z', blue),
  Sandtempel: temple,
  Sonnenuhr: pool + path('M30 56L39 25L45 56Z', ivory) + small(sun, 38, 1, .48),
  Kugelkäfer: spin(6, path('M40 11V26')) + dot(40, 40, 19, blue) + path('M40 25V59') + dot(40, 18, 9, ink),
  Glaslaterne: lantern,
  Schwarm: small(fish, 2, 0, .6) + small(fish, 34, 12, .55) + small(fish, 5, 31, .55),
  Blasendüse: box(26, 49, 28, 17) + bubbles,
  Springfisch: small(pool, 0, 3, .97) + `<g transform="rotate(-35 40 36)">${fish}</g>`,
  Perlmuschel: path('M31 63Q-8 33 16 26Q22 9 32 19Q42 4 51 19Q79 13 70 37L50 63Z', pink) + dot(40, 45, 15),
  'Malende Krake': path('M10 56Q24 62 25 36L55 36Q56 62 70 56M29 59L36 42M51 59L44 42') + face(lilac) + dot(61, 19, 5, pink),
  Wasserbogen: bridge(blue) + small(bubbles, 20, 35, .55),
  Eisbahn: track + small(snow, 26, 0, .58),
  Schneerampe: path('M7 64H72V14Q56 55 7 52Z', ivory) + dot(24, 31, 11, mint),
  Eisglocke: bell + small(snow, 21, 18, .48),
  Kristallstern: snow,
  Schneemann: dot(40, 48, 20) + dot(40, 22, 14) + dot(35, 20, 1, ink) + path('M40 24L60 27L40 30Z', pink) + box(22, 33, 36, 8, pink),
  Schneekiefer: path('M12 63L25 44H16L29 28H23L40 5L57 28H51L64 44H55L68 63Z', leaf) + path('M23 28L40 5L57 28L40 23Z', ivory),
  Regenbogen: rainbow,
  Drachen: path('M40 5L63 21L40 50L17 21Z', pink) + path('M17 21H63M40 6V51Q42 60 25 65'),
  Wolkenorgel: pipes + small(cloud, 9, 35, .78),
  Schwebebeet: cloud + small(flower, 19, 1, .55) + path('M27 55V62M53 55V62'),
  Blitzfänger: path('M38 6L17 40H35L27 66L62 27H43L56 6Z', gold),
  Regenwolke: cloud + repeat(4, i => dot(19 + 14 * i, 57 + i % 2 * 5, 4, blue)),
  Eichelbahn: track + dot(34, 30, 13, wood) + box(19, 14, 30, 10, leaf),
  Baumhaus: tree + small(house, 17, 3, .6),
  Ameisenfähre: small(boat, 0, 0, 1) + repeat(3, i => dot(19 + i * 7, 42, 3, ink)),
  Spiralfarn: spiral,
  Eichhörnchen: small(spiral, 21, 4, .8) + dot(30, 50, 15, wood) + small(face(wood), 3, 5, .62),
  Farbbirke: tree + box(35, 46, 10, 22, ivory) + dot(32, 18, 11, gold) + dot(50, 30, 12, pink),
  Marktwagen: wheels + box(11, 37, 58, 16) + path('M7 28L17 9H63L73 28Z', pink) + path('M18 29V36M62 29V36'),
  Backstube: house + box(25, 26, 30, 12, gold) + path('M33 26l3 5M43 26l3 5'),
  Wasserrad: wheel,
  Pfeifenhaus: small(pipes, 40, 1, .5) + house,
  Gänsefamilie: bird + small(bird, 43, 31, .53) + small(bird, 1, 36, .44),
  Glockenturm: tower + small(bell, 21, 21, .5),
  Seerosenteich: pool + small(flower, 13, 4, .69),
  Gezeitenhöhle: bridge('#99a6ba') + small(pool, 6, 6, .86),
  Kokospalme: palm + dot(35, 30, 7, wood) + dot(48, 32, 7, wood),
  Segelboot: boat,
  Eimerkrabbe: path('M11 24V45H69V24M17 62L29 46M63 62L51 46') + face(pink) + box(28, 8, 24, 15, blue) + dot(11, 24, 8, pink) + dot(69, 24, 8, pink),
  Leuchtfeuer: tower + path('M16 41L4 48V29ZM64 41L76 48V29Z', gold),
  Stoffhase: box(23, 4, 12, 25, ivory) + box(45, 4, 12, 25, ivory) + face(ivory) + dot(40, 38, 3, pink),
  Zugweiche: path('M8 61L65 12M36 63L73 32M45 42L19 15M17 44L40 66M39 21L63 44') + dot(19, 15, 8, pink),
  Dampfpfeifen: pipes,
  Greifkran: path('M8 65H32L24 9H16ZM11 10H70V19H11Z', gold) + path('M59 20V42M48 54L59 42L70 54') + box(50, 52, 18, 14, pink),
  Schraubroboter: box(17, 21, 46, 36, blue) + dot(30, 36, 6) + dot(50, 36, 6) + path('M40 21V10M33 48H47M25 57V66M55 57V66') + dot(40, 9, 5, pink),
  Spielzeuglok: train,
  Glühsteine: rock + dot(29, 34, 6, pink) + dot(51, 52, 8, gold),
  Basaltbrücke: bridge('#927d94'),
  Dampfschlot: small(rock, 2, 17, .81) + small(cloud, 14, 1, .66),
  Steinxylophon: `<g transform="rotate(90 40 36)">${pipes}</g>`,
  Niesdrache: path('M19 13L42 26L66 12L55 50H25Z', leaf) + face(leaf) + dot(65, 40, 5, pink) + dot(72, 32, 3, gold),
  Geysir: pool + path('M36 53Q36 20 17 26Q37 3 40 36Q46 2 65 21Q45 21 44 53Z', mint),
  Standuhr: tower + dot(40, 32, 15) + path('M40 21V32L49 37') + dot(40, 57, 5, gold),
  Zauberspiegel: box(35, 42, 10, 25) + dot(40, 28, 23, gold) + dot(40, 28, 18, blue) + path('M30 33L44 19M40 33L47 26'),
  Spieluhr: box(11, 41, 58, 22, lilac) + path('M33 34V14L56 8V30') + dot(27, 34, 6, gold) + dot(50, 30, 6, pink),
  Mondfenster: box(14, 5, 52, 61, lilac) + small(moon, 7, 6, .81),
  Geisterchor: small(ghost(lilac), -7, 23, .62) + small(ghost(lilac), 37, 23, .62) + small(ghost(ivory), 10, 1, .75),
  Kerzenbogen: bridge(gold) + box(35, 40, 10, 26, ivory) + dot(40, 35, 5, pink),
  Knochenharfe: path('M12 15L33 62H47L68 15Z', ivory) + path('M25 17L35 56M35 17L39 56M45 17L43 56M55 17L47 56') + dot(12, 15, 6) + dot(68, 15, 6),
  Zeitbogen: bridge(gold) + dot(40, 22, 14) + path('M40 13V22H49'),
  Steintrommel: box(12, 29, 56, 33, pink) + path('M13 31L27 56L40 31L53 56L67 31M16 8L35 28M64 8L45 28') + dot(16, 8, 4, gold) + dot(64, 8, 4, gold),
  Spiegelbecken: pool + small(moon, 17, 1, .65),
  Tempelwächter: box(20, 15, 40, 48, wood) + face(leaf) + box(13, 8, 54, 10, gold),
  Stufentempel: repeat(4, i => box(6 + i * 8, 54 - i * 14, 68 - i * 16, 14, gold)),
  Echofelsen: rock + path('M8 19Q19 22 17 28M12 8Q28 10 26 21'),
  Rolltunnel: bridge(wood) + dot(40, 51, 13, ivory),
  Windbogen: bridge(ivory) + path('M8 49H44Q53 49 45 43M27 56H63'),
  Hängekorb: path('M14 37L40 6L66 37') + path('M9 37H71L60 63H20Z', wood) + path('M33 37V63M47 37V63M16 50H64'),
  Felsennest: small(rock, 4, 10, .91) + small(nest, 18, 0, .6),
  Adlerbrücke: bridge(wood) + small(bird, 17, 0, .55),
  Komet: path('M26 31L70 6L51 26L73 18L36 55Z', gold) + dot(25, 45, 17, pink) + dot(21, 40, 5),
  Kleinplanet: planet,
  Mondstation: small(rock, 0, 12, .86) + small(house, 19, 3, .6) + dot(62, 16, 7, gold),
  Funkantenne: path('M25 65L40 30L55 65ZM17 14Q6 58 59 40Z', blue) + path('M40 30L54 11') + dot(54, 11, 5, pink),
  'Mini-UFO': dot(40, 34, 20, mint) + box(6, 34, 68, 17, lilac) + repeat(4, i => dot(16 + i * 16, 42, 3, gold)),
  Mondmobile: path('M11 8H69M18 8V28M40 8V49M62 8V36') + dot(18, 34, 9) + dot(40, 56, 10, gold) + dot(62, 41, 11, blue),
  Burgtor: bridge(wood) + box(5, 9, 18, 57, ivory) + box(57, 9, 18, 57, ivory),
  Wappen: path('M12 12H68Q67 54 40 69Q13 54 12 12Z', pink) + small(crown, 17, 14, .57),
  Doppelhebel: path('M31 53L16 17M47 53L64 17') + dot(16, 17, 8, pink) + dot(64, 17, 8, gold) + box(11, 48, 58, 15),
  Drehturm: tower + path('M15 38Q-9 58 16 54L10 48M65 54Q87 34 65 38L70 44'),
  Kronenhof: crown,
  Königslaterne: lanternNight + small(crown, 22, 0, .45),
};

export function illustration(content: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="74" viewBox="0 0 80 74" aria-hidden="true" fill="none" stroke="${ink}" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
}

export function pieceArt(index: number) {
  return illustration(art[gardenPiece(index).name]);
}

/** A data URL for DOM previews that uses the exact garden illustration. */
export function gardenPieceDataUrl(index: number) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(pieceArt(index))}`;
}

const pendingPieceTextures = new Set<string>();

/** Add a Phaser image after its shared SVG texture has loaded. */
export function addGardenPieceImage(
  scene: Phaser.Scene,
  index: number,
  x: number,
  y: number,
  width: number,
  height: number,
  ready?: (image: Phaser.GameObjects.Image) => void,
): void {
  const key = `garden-piece-${index}`;
  let active = true;
  const createImage = () => {
    if (!active) return;
    const image = scene.add.image(x, y, key).setDisplaySize(width, height);
    ready?.(image);
  };
  if (scene.textures.exists(key)) {
    createImage();
    return;
  }

  const loadedEvent = `addtexture-${key}`;
  const errorEvent = 'onerror';
  const onLoaded = () => {
    pendingPieceTextures.delete(key);
    scene.textures.off(errorEvent, onError);
    createImage();
  };
  const onError = (failedKey: string) => {
    if (failedKey !== key) return;
    pendingPieceTextures.delete(key);
    scene.textures.off(loadedEvent, onLoaded);
    scene.textures.off(errorEvent, onError);
  };
  scene.textures.once(loadedEvent, onLoaded);
  scene.textures.on(errorEvent, onError);
  scene.events.once('shutdown', () => {
    active = false;
    pendingPieceTextures.delete(key);
    scene.textures.off(loadedEvent, onLoaded);
    scene.textures.off(errorEvent, onError);
  });
  if (!pendingPieceTextures.has(key)) {
    pendingPieceTextures.add(key);
    scene.textures.addBase64(key, gardenPieceDataUrl(index));
  }
}

export const robin = illustration(bird);
export const festivalLantern = illustration(lanternNight);
export const apple = illustration(dot(40, 42, 21, pink) + path('M40 26Q18 7 38 10Q50 15 40 26L52 15', leaf));

// The miniature that travels through each landscape while its tune plays.
const acorn = dot(40, 43, 19, wood) + box(19, 17, 42, 15, leaf);
const spectacles = dot(28, 29, 11, mint) + dot(52, 29, 11, mint) + path('M17 29H8M63 29H72M39 29H41');
const feather = path('M18 61Q7 7 66 8Q62 55 18 61ZM12 68L51 25', ivory);
const screw = box(34, 20, 12, 39, mint) + box(26, 13, 28, 13, blue) + path('M34 38L46 32M34 46L46 40');
const note = path('M30 50V16L55 9V41') + dot(24, 50, 8, gold) + dot(49, 41, 8, pink);
const pancakes = repeat(3, i => box(16, 43 - 8 * i, 48, 9, gold)) + box(33, 22, 14, 7, ivory);
const mushroomStars = path('M9 35L22 15L40 10L58 15L71 35L49 39L52 61L28 61L31 39Z')
  + [[9,35],[22,15],[40,10],[58,15],[71,35],[49,39],[52,61],[28,61],[31,39]]
    .map(([x,y]) => dot(x,y,4,gold)).join('');
const badger = dot(24, 19, 9, ink) + dot(56, 19, 9, ink) + dot(40, 38, 26, ivory)
  + path('M23 20L34 40L30 51Q12 47 23 20ZM57 20L46 40L50 51Q68 47 57 20Z', ink) + dot(40, 48, 5, ink);

export const actors = [
  apple, illustration(sun), pieceArt(16), illustration(spectacles), pieceArt(28),
  illustration(acorn), pieceArt(36), pieceArt(46), pieceArt(53), illustration(rainbow), pieceArt(64),
  illustration(temple), robin, illustration(moon), illustration(badger),
];

// The second layer of each scene is independent of the player's saved discoveries.
export const companions = [
  illustration(spin(5, dot(40, 20, 5, gold))), pieceArt(10), illustration(bubbles), illustration(snow),
  illustration(repeat(4, i => dot(13 + i * 18, 19 + i % 2 * 23, 6, [gold, pink, lilac, mint][i]))),
  pieceArt(34), illustration(pancakes), illustration(boat), illustration(screw), pieceArt(59),
  illustration(note), pieceArt(71), illustration(feather), illustration(mushroomStars), festivalLantern,
];
