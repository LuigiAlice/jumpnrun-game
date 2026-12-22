/** Optional rewards are kept independently of campaign progress. */
export const GARDEN_REWARDS_KEY = 'milli.garden.rewards.v1';
export type EncounterKind = 'mole' | 'snowman' | 'crab' | 'robot' | 'ghost';
export type GardenMedal = 'apple' | 'ice';
export interface GardenRewards {
  version: 1;
  crystals: number[];
  geeseRescued: boolean;
  featherCap: boolean;
  featherEquipped: boolean;
  secretExit: boolean;
  medals: GardenMedal[];
  encounters: EncounterKind[];
}
export type EarnedGardenRewards = Partial<Omit<GardenRewards, 'version' | 'featherEquipped'>>;

const ENCOUNTERS: readonly EncounterKind[] = ['mole', 'snowman', 'crab', 'robot', 'ghost'];
const MEDALS: readonly GardenMedal[] = ['apple', 'ice'];
export const emptyGardenRewards = (): GardenRewards => ({
  version: 1, crystals: [], geeseRescued: false, featherCap: false, featherEquipped: false,
  secretExit: false, medals: [], encounters: [],
});

export function parseGardenRewards(raw: string | null): GardenRewards {
  if (!raw) return emptyGardenRewards();
  try {
    const data = JSON.parse(raw);
    if (!data || data.version !== 1) return emptyGardenRewards();
    const geeseRescued = data.geeseRescued === true;
    const featherCap = geeseRescued && data.featherCap === true;
    return {
      version: 1,
      crystals: Array.isArray(data.crystals)
        ? [...new Set<number>(data.crystals.filter((n: unknown) => Number.isInteger(n) && Number(n) >= 0 && Number(n) < 3))].sort() : [],
      geeseRescued, featherCap, featherEquipped: featherCap && data.featherEquipped === true,
      secretExit: data.secretExit === true,
      medals: Array.isArray(data.medals) ? MEDALS.filter(m => data.medals.includes(m)) : [],
      encounters: Array.isArray(data.encounters) ? ENCOUNTERS.filter(e => data.encounters.includes(e)) : [],
    };
  } catch { return emptyGardenRewards(); }
}

export function mergeGardenRewards(previous: GardenRewards, earned: EarnedGardenRewards): GardenRewards {
  const geeseRescued = previous.geeseRescued || earned.geeseRescued === true;
  const featherCap = previous.featherCap || (geeseRescued && earned.featherCap === true);
  return {
    version: 1,
    crystals: [...new Set([...previous.crystals, ...(earned.crystals ?? [])])]
      .filter(n => Number.isInteger(n) && n >= 0 && n < 3).sort((a, b) => a - b),
    geeseRescued, featherCap,
    featherEquipped: featherCap && (previous.featherEquipped || !previous.featherCap),
    secretExit: previous.secretExit || earned.secretExit === true,
    medals: MEDALS.filter(m => previous.medals.includes(m) || earned.medals?.includes(m)),
    encounters: ENCOUNTERS.filter(e => previous.encounters.includes(e) || earned.encounters?.includes(e)),
  };
}

let sessionRewards = emptyGardenRewards();
let storageUnavailable = false;
function storage(): Storage | undefined {
  try { return typeof window === 'undefined' ? undefined : window.localStorage; }
  catch { return undefined; }
}
export function getGardenRewards(): GardenRewards {
  if (storageUnavailable) return sessionRewards;
  const store = storage();
  if (!store) { storageUnavailable = true; return sessionRewards; }
  try {
    sessionRewards = parseGardenRewards(store.getItem(GARDEN_REWARDS_KEY));
  } catch { storageUnavailable = true; }
  return sessionRewards;
}
function save(rewards: GardenRewards): GardenRewards {
  sessionRewards = rewards;
  if (storageUnavailable) return rewards;
  try {
    const store = storage();
    if (!store) { storageUnavailable = true; return rewards; }
    store.setItem(GARDEN_REWARDS_KEY, JSON.stringify(rewards));
  } catch { storageUnavailable = true; }
  return rewards;
}
/** Call on a legitimate level finish. Replaying a level cannot duplicate rewards. */
export function recordGardenRewards(earned: EarnedGardenRewards): GardenRewards {
  return save(mergeGardenRewards(getGardenRewards(), earned));
}
export function setFeatherCapEquipped(equipped: boolean): GardenRewards {
  const previous = getGardenRewards();
  return save({ ...previous, featherEquipped: previous.featherCap && equipped });
}

/** Index is the zero-based campaign index. */
export function gardenRewardLabel(index: number): string {
  const labels: Record<number, string> = {
    1: 'Apfelmedaille', 2: 'Drei Blattkristalle', 4: 'Maulwurfsbegegnung',
    19: 'Eismedaille', 22: 'Schneemannbegegnung', 40: 'Gänse retten · Federkappe',
    43: 'Geheimausgang · Perlenkammer', 46: 'Krabbenbegegnung',
    52: 'Roboterbegegnung', 61: 'Spiegelgeistbegegnung',
  };
  return labels[index] ?? '';
}
