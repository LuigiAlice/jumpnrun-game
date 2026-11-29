export const EARLY_SCENE_IDS: ReadonlySet<number> = new Set([3, 4, 5, 6, 8, 9, 12, 14, 19, 24, 25, 26, 28, 66]);
export const CLOUD_HOP = { launchX: 310, launchTop: 580, landingTop: 545 };
export const PIPE_SEQUENCE = [
  { x: 2600, y: 456 }, { x: 2950, y: 456 }, { x: 3300, y: 456 },
] as const;
export const PIPE_BRICK = { x: 1950, y: 420 };
export const SECRET_LEDGE = { x: 3450, y: 405 };

export const TERRACES = [
  { name: 'Wiesenweg', x: 480, y: 602, left: 0, right: 900, top: 535, bottom: 640 },
  { name: 'Steininseln', x: 1130, y: 565, left: 900, right: 1550, top: 320, bottom: 580 },
  { name: 'Mittlere Terrassen', x: 2695, y: 477, left: 1550, right: 3650, top: 320, bottom: 640 },
  { name: 'Grubenumgang', x: 4120, y: 736, left: 3650, right: 4590, top: 540, bottom: 800 },
  { name: 'Letzter Aufstieg', x: 4900, y: 595, left: 4590, right: 6000, top: 460, bottom: 620 },
  { name: 'Zielplateau', x: 6080, y: 358, left: 6000, right: 6480, top: 270, bottom: 390 },
] as const;

export const OASIS_FLIGHTS = [
  { x: 658, y: 247, tx: 917, ty: 397 },
  { x: 1047, y: 394, tx: 1271, ty: 551 },
  { x: 1420, y: 552, tx: 1638, ty: 723 },
  { x: 1760, y: 724, tx: 2040, ty: 888 },
  { x: 2120, y: 889, tx: 2460, ty: 1016 },
] as const;

export const SUN_MIRRORS = [
  { x: 2500, y: 1030, tx: 2200, ty: 910 },
  { x: 595, y: 490, tx: 825, ty: 552 },
] as const;
