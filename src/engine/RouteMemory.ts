export type RouteVariant = 'upper' | 'lower';

export interface RouteObservation {
  x: number;
  feet: number;
  grounded: boolean;
}

interface RouteProbe {
  left: number;
  right: number;
  top: number;
  variant: RouteVariant;
  surface: 'stable' | 'crumble';
}

// Each interval lies inside an authored platform. The height is its collision
// top. Only separated paths are listed, and the shared approach and exit do
// not identify a route. The last confirmed landing in the fork wins.
export const ROUTE_PROBES: Readonly<Record<number, readonly RouteProbe[]>> = {
  // 5-6: the upper cloud crust and the lower fixed cloud banks.
  30: [
    { left: 1700, right: 1800, top: 408, variant: 'upper', surface: 'crumble' },
    { left: 2000, right: 2100, top: 348, variant: 'upper', surface: 'crumble' },
    { left: 2300, right: 2400, top: 288, variant: 'upper', surface: 'crumble' },
    { left: 1760, right: 1910, top: 590, variant: 'lower', surface: 'stable' },
    { left: 2040, right: 2250, top: 650, variant: 'lower', surface: 'stable' },
  ],
  // 6-2: the forest floor and the separate canopy ledges.
  32: [
    { left: 1080, right: 1410, top: 430, variant: 'upper', surface: 'stable' },
    { left: 1580, right: 1850, top: 480, variant: 'upper', surface: 'stable' },
    { left: 2100, right: 2260, top: 400, variant: 'upper', surface: 'stable' },
    { left: 800, right: 1020, top: 800, variant: 'lower', surface: 'stable' },
    { left: 1860, right: 2000, top: 850, variant: 'lower', surface: 'stable' },
    { left: 2130, right: 2450, top: 790, variant: 'lower', surface: 'stable' },
  ],
  // 15-2: the bridge above the moat and the deep maintenance route.
  86: [
    { left: 1280, right: 1510, top: 420, variant: 'upper', surface: 'stable' },
    { left: 2140, right: 2400, top: 400, variant: 'upper', surface: 'stable' },
    { left: 1200, right: 1390, top: 800, variant: 'lower', surface: 'stable' },
    { left: 1850, right: 2850, top: 1080, variant: 'lower', surface: 'stable' },
    { left: 3030, right: 3210, top: 960, variant: 'lower', surface: 'stable' },
  ],
};

/** Snapshot of the confirmed route, carried across a checkpoint restart. */
export interface RouteCheckpoint {
  levelId: number;
  variant?: RouteVariant;
}

/** Records only actual grounded contact, leaving unobserved routes unknown. */
export class RouteMemory {
  private levelId = 0;
  private lastVariant?: RouteVariant;

  constructor(levelId = 0) {
    this.reset(levelId);
  }

  checkpoint(): RouteCheckpoint {
    return { levelId: this.levelId, variant: this.lastVariant };
  }

  reset(levelId: number, checkpoint?: RouteCheckpoint): void {
    this.levelId = levelId;
    this.lastVariant = checkpoint?.levelId === levelId ? checkpoint.variant : undefined;
  }

  observe({ x, feet, grounded }: RouteObservation): void {
    if (!grounded) return;
    const probe = ROUTE_PROBES[this.levelId]?.find(p =>
      x >= p.left && x <= p.right && Math.abs(feet - p.top) < 3);
    if (probe) this.lastVariant = probe.variant;
  }

  get variant(): RouteVariant | undefined {
    return this.lastVariant;
  }
}
