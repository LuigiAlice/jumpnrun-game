import { GARDEN_MOMENTS } from '../engine/GardenMomentData';
import { CAMPAIGN_WORLDS, LEVELS_PER_WORLD, levelNumber, type CampaignProgress } from './campaignProgress';

// Each slot is anchored to a level number, even when the campaign is played out of order.
const hints: Record<string, string> = {
  '1-1': 'Kronenfenster · Knospe berühren → auf den drei Blüten landen',
  '1-2': 'Obstkorb · Landen → wenden → landen',
  '1-3': 'Blattnische · Ziegel von unten treffen → die Blattnische erreichen',
  '1-4': 'Vogelnest · Landen → berühren',
  '1-5': 'Äußere Pilzrunde · auf 4 Absätzen nacheinander landen',
  '1-6': 'Pusteblumensichel · auf 3 Absätzen nacheinander landen',
  '2-1': 'Sandvorhang · auf 2 Absätzen nacheinander landen → wenden → landen',
  '2-2': 'Palmeninsel · auf 3 Absätzen nacheinander landen',
  '2-3': 'Spiegelsims · auf 3 Absätzen nacheinander landen',
  '2-4': 'Libellenacht · Landen → wenden → landen',
  '2-5': 'Staubfenster · Landen → kurz stehen → landen',
  '2-6': 'Pfeilerrücken · auf 3 Absätzen nacheinander landen',
  '3-1': 'Blasenring · Schwimmend aufsteigen → berühren → landen',
  '3-2': 'Luftglockendach · Landen → schwimmend aufsteigen × 2',
  '3-3': 'Korallenspalt · Schwimmend aufsteigen → berühren → landen',
  '3-4': 'Harfenbogen · Schwimmend aufsteigen → auf 2 Absätzen nacheinander landen',
  '3-5': 'Tiefe Sammelrunde · Landen → wenden → landen',
  '3-6': 'Hohe Muschelbucht · auf 2 Absätzen nacheinander landen → kurz stehen',
  '4-1': 'Roter Umkehrring · Landen → wenden → landen',
  '4-2': 'Schneeinseln unten · auf 3 Absätzen nacheinander landen',
  '4-3': 'Eisspaltenschlüssel · Schlüssel holen → auf 2 Absätzen nacheinander landen',
  '4-4': 'Rückwärtsecho · auf 2 Absätzen nacheinander landen → wenden → landen',
  '4-5': 'Schlafende Mulde · auf 2 Absätzen nacheinander landen → kurz stehen',
  '4-6': 'Hoher Eissims · auf 2 Absätzen nacheinander landen → kurz stehen',
  '5-1': 'Tiefe Wolkenbank · Springen → landen → wenden → landen',
  '5-2': 'Drachenschwanz · auf 4 Absätzen nacheinander landen',
  '5-3': 'Schlüsselring · Schlüssel holen → auf 2 Absätzen nacheinander landen',
  '5-4': 'Wetterfahne · auf 5 Absätzen nacheinander landen → kurz stehen',
  '5-5': 'Untere Wolkenreihe · auf 3 Absätzen nacheinander landen',
  '5-6': 'Münztrichter · auf 2 Absätzen nacheinander landen → im Fall landen',
  '6-1': 'Eichel und Astgabel · Landen → am Ende abspringen',
  '6-2': 'Blättervorhang · Landen → am Ende kurz stehen',
  '6-3': 'Glühwürmchenspalte · Landen → am Ende abspringen',
  '6-4': 'Flügelsamen · Landen → am Ende wenden',
  '6-5': 'Hohler Stamm · Landen → am Ende kurz stehen',
  '6-6': 'Laubpause · Landen → am Ende kurz stehen',
  '7-1': 'Brunnenbogen · Landen → am Ende kurz stehen',
  '7-2': 'Markisenhof · Auf drei Stellen landen → am Ende abspringen',
  '7-3': 'Schauglas und Deckel · Landen → am Ende wenden',
  '7-4': 'Schornsteinringe · Landen → am Ende abspringen',
  '7-5': 'Marktkarren · Landen → am Ende wenden',
  '7-6': 'Wäscheleine im Wind · Landen → am Ende kurz stehen',
  '8-1': 'Perle unter dem Steg · Drei Punkte am Steg nacheinander berühren',
  '8-2': 'Muschelfolge in beiden Buchten · Fünf Muscheln nacheinander berühren',
  '8-3': 'Schwimmende Kokosnuss · Landen → am Ende abspringen',
  '8-4': 'Vogelnischen · Landen → am Ende kurz stehen',
  '8-5': 'Krabbenzange · Landen → am Ende abspringen',
  '8-6': 'Steigende Bojen · Landen → am Ende kurz stehen',
  '9-1': 'Paketetikett · Landen → den letzten Punkt berühren',
  '9-2': 'Kolbenfolge · Landen → zweimal auf dem bewegten Träger landen → am Ende abspringen',
  '9-3': 'Dampfpfeifen · Landen → am Ende wenden',
  '9-4': 'Korb und Gegengewicht · Landen → am Ende kurz stehen',
  '9-5': 'Drehbühne · Landen → am Ende wenden',
  '9-6': 'Pressenpause · Landen → am Ende kurz stehen',
  '10-1': 'Erkaltete Platte · Landen → landen → am Ende kurz stehen',
  '10-2': 'Floßwechsel · Auf dem bewegten Träger landen → den letzten Punkt berühren',
  '10-3': 'Obsidianmündungen · Landen → am Ende kurz stehen',
  '10-4': 'Kraterringe · Auf vier Stellen landen → am Ende kurz stehen',
  '10-5': 'Asche und Felspfeiler · Landen → am Ende abspringen',
  '10-6': 'Leuchtende Kraterfugen · Landen → am Ende kurz stehen',
  '11-1': 'Uhr · Beide Luftmarken im Sprung berühren',
  '11-2': 'Spiegel · Erste Marke, zweite Marke, zurück zur ersten',
  '11-3': 'Tanzschuhe · Auf drei Marken springen und landen',
  '11-4': 'Schlüssel · Beide Luftmarken im Sprung berühren',
  '11-5': 'Chormaske · Auf drei Marken springen und landen',
  '11-6': 'Gewölbe · Beide Bodenmarken innerhalb von 2,3 Sekunden erreichen',
  '12-1': 'Fossil · Auf drei Marken springen und landen',
  '12-2': 'Sonnenrad · Das wandernde Licht und die zweite Luftmarke berühren',
  '12-3': 'Trommel · Beide Bodenmarken innerhalb von 2,3 Sekunden erreichen',
  '12-4': 'Sandschale · Auf der ersten Marke 0,6 Sekunden stehen, dann zur zweiten gehen',
  '12-5': 'Wächterauge · Beide Bodenmarken innerhalb von 2,3 Sekunden erreichen',
  '12-6': 'Riss · Auf drei Marken springen und landen',
  '13-1': 'Eisflocke · Erste Marke, zweite Marke, zurück zur ersten',
  '13-2': 'Echo · Beide Luftmarken im Sprung berühren',
  '13-3': 'Feder · Beide Bodenmarken innerhalb von 2,3 Sekunden erreichen',
  '13-4': 'Kristall · Auf drei Marken springen und landen',
  '13-5': 'Flügel · Das wandernde Licht und die zweite Luftmarke berühren',
  '13-6': 'Fels · Beide Bodenmarken innerhalb von 2,3 Sekunden erreichen',
  '14-1': 'Umlaufbahn · Beide Luftmarken im Sprung berühren',
  '14-2': 'Sterne · Auf drei Marken springen und landen',
  '14-3': 'Schaltkreis · Beide Luftmarken im Sprung berühren',
  '14-4': 'Antenne · Das wandernde Licht und die zweite Luftmarke berühren',
  '14-5': 'Flugformation · Erste Marke, zweite Marke, zurück zur ersten',
  '14-6': 'Nova · Beide Bodenmarken innerhalb von 2,3 Sekunden erreichen',
  '15-1': 'Wimpel · Auf drei Marken springen und landen',
  '15-2': 'Kette · Auf der ersten Marke 0,6 Sekunden stehen, dann zur zweiten gehen',
  '15-3': 'Fenster · Erste Marke, zweite Marke, zurück zur ersten',
  '15-4': 'Glocke · Das wandernde Licht und die zweite Luftmarke berühren',
  '15-5': 'Banner · Beide Luftmarken im Sprung berühren',
  '15-6': 'Blüte nach dem Boss · Nach dem Sieg im Blütenkreis stehen bleiben und die Melodie hören',
};

export const gardenScenes = [
  'Die Mühle pustet Blütenstaub zur Riesenblume. Sie niest den Vögeln die Frisur zurecht.',
  'Der Käfer schiebt die Miniatursonne über den Tempel und die Oase blüht.',
  'Eine Blasenkette trägt die schlafende Krake bis zur Oberfläche.',
  'Der Schneemann setzt die Eiskristalle als Brille auf und rutscht rückwärts in den Schnee.',
  'Die Orgel spielt, ein Blitz dirigiert und die Wolke regnet bunte Tropfen.',
  'Eine Eichel rollt durch die Wurzeln und wird vom Eichhörnchen im viel zu kleinen Häuschen versteckt.',
  'Der Marktwagen holpert durch die Gassen und wirft Pfannkuchen auf die Teller.',
  'Die Flut hebt das Boot an. Die Krabbe greift nach dem Anker und fährt mit.',
  'Ein Spielzeugzug bringt der Maschine ihre vergessene Schraube zurück.',
  'Ein Drache niest, der Geysir löscht die Flamme und im Dampf erscheint ein Regenbogen.',
  'Der Chor singt der Standuhr ein Schlaflied. Beim letzten Schlag erschrickt er selbst.',
  'Aus losen Steinen entsteht für einen Augenblick die alte Stadt.',
  'Ein Vogel fliegt durch den Windbogen und bringt seinem Jungen eine Feder.',
  'Die kleinen Monde ordnen sich zum Sternbild eines Pilzes.',
  'Der Dachs legt die Krone ab und zündet mit Milli die Gartenlaternen an.',
];

export function gardenPiece(index: number) {
  const id = levelNumber(index);
  return { id, index, name: GARDEN_MOMENTS[index].name, hint: hints[id] };
}

/** A read-only view. A replay, a bonus or a visit to the album never grants another piece. */
export function gardenState(progress: CampaignProgress) {
  const earned = new Set(progress.completed);
  const worlds = Array.from({ length: CAMPAIGN_WORLDS }, (_, world) => {
    const pieces = Array.from({ length: LEVELS_PER_WORLD }, (_, slot) => {
      const index = world * LEVELS_PER_WORLD + slot;
      return { ...gardenPiece(index), earned: earned.has(index) };
    });
    const count = pieces.filter(piece => piece.earned).length;
    return { world, pieces, count, complete: count === LEVELS_PER_WORLD };
  });
  const complete = worlds.filter(world => world.complete).length;
  return {
    worlds, complete, count: worlds.reduce((n, world) => n + world.count, 0),
    pond: complete >= 5, waterfall: complete >= 10, festival: complete === CAMPAIGN_WORLDS,
  };
}
