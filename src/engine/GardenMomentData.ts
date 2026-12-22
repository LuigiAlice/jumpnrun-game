/** Short optional scenes. The action and illustration are authored per campaign level. */
export type MomentAction = 'land' | 'trace' | 'turn' | 'hold' | 'jump' | 'follow' |
  'push' | 'echo' | 'timing' | 'choose' | 'shoot' | 'collect' | 'bloom' | 'race' | 'knock' | 'feed' | 'melody';
export type MomentArt = 'flower' | 'fruit' | 'wood' | 'bird' | 'earth' | 'wind' |
  'plant' | 'spring' | 'temple' | 'sun' | 'beetle' | 'lantern' | 'fish' | 'bubble' |
  'shell' | 'octopus' | 'wave' | 'ice' | 'snowman' | 'crystal' | 'rainbow' | 'kite' |
  'organ' | 'bee' | 'cloud' | 'acorn' | 'tree' | 'ant' | 'fern' | 'squirrel' |
  'cart' | 'bread' | 'wheel' | 'chimney' | 'goose' | 'tower' | 'boat' | 'crab' |
  'light' | 'toy' | 'piston' | 'crane' | 'robot' | 'dragon' | 'lava' | 'geyser' |
  'ghost' | 'clock' | 'mirror' | 'music' | 'window' | 'choir' | 'arch' | 'bone' |
  'time' | 'drum' | 'statue' | 'ruin' | 'cliff' | 'eagle' | 'egg' | 'bridge' |
  'comet' | 'planet' | 'station' | 'antenna' | 'ufo' | 'gate' | 'shield' |
  'lever' | 'castle' | 'crown';
export interface GardenMomentSpec {
  name: string;
  action: MomentAction;
  art: MomentArt;
}

type Row = readonly [string, MomentAction, MomentArt];
const rows: readonly Row[] = [
  ['Riesenblume', 'bloom', 'flower'], ['Apfelbaum', 'race', 'fruit'],
  ['Klopfstamm', 'knock', 'wood'], ['Vogelnest', 'feed', 'bird'],
  ['Maulwurfshügel', 'follow', 'earth'], ['Windmühle', 'timing', 'wind'],
  ['Schattenpalme', 'follow', 'plant'], ['Quellstein', 'trace', 'spring'],
  ['Sandtempel', 'turn', 'temple'], ['Sonnenuhr', 'choose', 'sun'],
  ['Kugelkäfer', 'push', 'beetle'], ['Glaslaterne', 'timing', 'lantern'],
  ['Schwarm', 'trace', 'fish'], ['Blasendüse', 'jump', 'bubble'],
  ['Springfisch', 'jump', 'fish'], ['Perlmuschel', 'land', 'shell'],
  ['Malende Krake', 'follow', 'octopus'], ['Wasserbogen', 'jump', 'wave'],
  ['Eisbahn', 'turn', 'ice'], ['Schneerampe', 'follow', 'ice'],
  ['Eisglocke', 'hold', 'crystal'], ['Kristallstern', 'trace', 'crystal'],
  ['Schneemann', 'follow', 'snowman'], ['Schneekiefer', 'timing', 'plant'],
  ['Regenbogen', 'turn', 'rainbow'], ['Drachen', 'jump', 'kite'],
  ['Wolkenorgel', 'land', 'organ'], ['Schwebebeet', 'collect', 'bee'],
  ['Blitzfänger', 'timing', 'cloud'], ['Regenwolke', 'land', 'cloud'],
  ['Eichelbahn', 'push', 'acorn'], ['Baumhaus', 'choose', 'tree'],
  ['Ameisenfähre', 'follow', 'ant'], ['Spiralfarn', 'turn', 'fern'],
  ['Eichhörnchen', 'push', 'squirrel'], ['Farbbirke', 'timing', 'tree'],
  ['Marktwagen', 'follow', 'cart'], ['Backstube', 'hold', 'bread'],
  ['Wasserrad', 'turn', 'wheel'], ['Pfeifenhaus', 'jump', 'chimney'],
  ['Gänsefamilie', 'collect', 'goose'], ['Glockenturm', 'hold', 'tower'],
  ['Seerosenteich', 'jump', 'flower'], ['Gezeitenhöhle', 'timing', 'shell'],
  ['Kokospalme', 'push', 'plant'], ['Segelboot', 'follow', 'boat'],
  ['Eimerkrabbe', 'turn', 'crab'], ['Leuchtfeuer', 'choose', 'light'],
  ['Stoffhase', 'follow', 'toy'], ['Zugweiche', 'turn', 'cart'],
  ['Dampfpfeifen', 'melody', 'organ'], ['Greifkran', 'hold', 'crane'],
  ['Schraubroboter', 'turn', 'robot'], ['Spielzeuglok', 'trace', 'toy'],
  ['Glühsteine', 'land', 'lava'], ['Basaltbrücke', 'timing', 'bridge'],
  ['Dampfschlot', 'jump', 'geyser'], ['Steinxylophon', 'land', 'organ'],
  ['Niesdrache', 'follow', 'dragon'], ['Geysir', 'choose', 'geyser'],
  ['Standuhr', 'land', 'clock'], ['Zauberspiegel', 'turn', 'mirror'],
  ['Spieluhr', 'echo', 'music'], ['Mondfenster', 'jump', 'window'],
  ['Geisterchor', 'land', 'choir'], ['Kerzenbogen', 'timing', 'lantern'],
  ['Knochenharfe', 'jump', 'bone'], ['Zeitbogen', 'echo', 'time'],
  ['Steintrommel', 'timing', 'drum'], ['Spiegelbecken', 'turn', 'mirror'],
  ['Tempelwächter', 'timing', 'statue'], ['Stufentempel', 'trace', 'ruin'],
  ['Echofelsen', 'echo', 'cliff'], ['Rolltunnel', 'push', 'cliff'],
  ['Windbogen', 'follow', 'eagle'], ['Hängekorb', 'turn', 'wood'],
  ['Felsennest', 'timing', 'egg'], ['Adlerbrücke', 'jump', 'bridge'],
  ['Komet', 'jump', 'comet'], ['Kleinplanet', 'turn', 'planet'],
  ['Mondstation', 'trace', 'station'], ['Funkantenne', 'collect', 'antenna'],
  ['Mini-UFO', 'follow', 'ufo'], ['Mondmobile', 'trace', 'planet'],
  ['Burgtor', 'turn', 'gate'], ['Wappen', 'choose', 'shield'],
  ['Doppelhebel', 'echo', 'lever'], ['Drehturm', 'timing', 'tower'],
  ['Kronenhof', 'jump', 'crown'], ['Königslaterne', 'shoot', 'lantern'],
];

export const GARDEN_MOMENTS: readonly GardenMomentSpec[] = rows.map(([name, action, art]) => ({ name, action, art }));

export const MOMENT_PALETTES = [
  [0x79b760, 0xffdb79, 0xf19caa], [0xd39b59, 0xffe6a3, 0x78bcb0],
  [0x5ebbc5, 0xc3f3e8, 0xf0a09b], [0x82b9d9, 0xe7faff, 0xa39ce2],
  [0x93b6e2, 0xffe6ad, 0xeaa4c6], [0x65a969, 0xf0d18a, 0x93caaa],
  [0xd69b62, 0xffd88a, 0x85beb9], [0x67bcb9, 0xffdb8a, 0xea9c86],
  [0xa1adba, 0xffca79, 0x6bbbc7], [0xdf8056, 0xffce73, 0x83c1bf],
  [0xa998d4, 0xffdc9b, 0x91cfbd], [0xc1aa83, 0xffdc91, 0x79c4bb],
  [0xb89176, 0xffdc99, 0x8bc4ce], [0x829edb, 0xffdc98, 0xd8a0df],
  [0xb88a6e, 0xffd27d, 0x9caee0],
] as const;
