import type { LevelData } from '../index';
import { rewriteNatureLevel } from './nature';
import { rewriteChallengeLevel } from './challenge';
import { rewriteVerticalLevel } from './vertical';
import { rewriteInteriorLevel } from './interiors';
import { rewriteTempleLevel } from './temples';
import { rewriteFortressLevel } from './fortress';

/** The identity is carried by authored main-route geometry, not by optional overlays. */
export const LEVEL_IDENTITIES: Readonly<Record<number, { shape: string; idea: string }>> = {
  8: { shape: 'valley', idea: 'In die Wüstenkluft hinab und zur Oase hinauf' },
  9: { shape: 'pyramid-interior', idea: 'Durch innere Pyramidenetagen zur Sonnenterrasse' },
  14: { shape: 'grotto', idea: 'Zwischen Korallenbecken und Luftgalerien wechseln' },
  20: { shape: 'ice-fields', idea: 'Auf Eis anlaufen und auf Schnee präzise landen' },
  28: { shape: 'tower', idea: 'Im Zickzack durch den Wolkenturm aufsteigen' },
  32: { shape: 'branching-canopy', idea: 'Waldweg und Baumkronen verbinden' },
  33: { shape: 'root-chambers', idea: 'Unter Wurzeldächern durch Kammern und Lichtungen' },
  38: { shape: 'rooftops', idea: 'Über Dächer steigen und in Höfe springen' },
  44: { shape: 'coves', idea: 'Sandbuchten und höher gelegene Stege erkunden' },
  50: { shape: 'machine-shaft', idea: 'Über Maschinenetagen die Richtung wechseln' },
  58: { shape: 'crater', idea: 'In den Krater hinab und über den Rand hinaus' },
  62: { shape: 'rooms', idea: 'In verbundenen Spuksälen die Blickrichtung nutzen' },
  68: { shape: 'temple-courts', idea: 'Steinarkaden und offene Tempelhöfe verbinden' },
  70: { shape: 'sunken-excavation', idea: 'In die Grabung hinab und auf der Stufenpyramide hinaus' },
  74: { shape: 'rock-bands', idea: 'Zwischen langen Felsbändern und Auffangwegen wählen' },
  80: { shape: 'orbit', idea: 'In großen Bögen über breite Orbitinseln springen' },
  86: { shape: 'drawbridge', idea: 'Über die Zugbrücke oder durch den Burggraben' },
  87: { shape: 'dungeon-courtyards', idea: 'Durch Kerkerkammern und helle Innenhöfe zurück zum Ausgang' },
};

export function applyLevelIdentity(level: LevelData): LevelData {
  if (!LEVEL_IDENTITIES[level.id]) return level;
  const firstWave = rewriteVerticalLevel(rewriteChallengeLevel(rewriteNatureLevel(level)));
  const rewritten = rewriteFortressLevel(rewriteTempleLevel(rewriteInteriorLevel(firstWave)));
  return { ...rewritten, cameraMode: 'bidirectional' };
}
