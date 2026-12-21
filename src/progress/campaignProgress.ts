export const LEVELS_PER_WORLD = 6;
export const CAMPAIGN_WORLDS = 15;
export const CAMPAIGN_LEVELS = LEVELS_PER_WORLD * CAMPAIGN_WORLDS;
export const CAMPAIGN_STORAGE_KEY = 'milli.campaign.v1';
export type AlbumVariant = 'seen' | 'upper' | 'lower';

export interface CampaignProgress {
  version: 1;
  completed: number[];
  /** Optional paths actually taken on successful runs. */
  variants: Record<number, AlbumVariant[]>;
  resumeIndex: number | null;
  lastCompletedIndex: number | null;
}

type ProgressStorage = Pick<Storage, 'getItem' | 'setItem'>;

function validLevel(index: unknown): index is number {
  return typeof index === 'number' && Number.isInteger(index) && index >= 0 && index < CAMPAIGN_LEVELS;
}

function validVariant(value: unknown): value is AlbumVariant {
  return value === 'seen' || value === 'upper' || value === 'lower';
}

export function emptyCampaignProgress(): CampaignProgress {
  return { version: 1, completed: [], variants: {}, resumeIndex: 0, lastCompletedIndex: null };
}

export function parseCampaignProgress(raw: string | null): CampaignProgress {
  if (!raw) return emptyCampaignProgress();
  try {
    const data = JSON.parse(raw);
    if (!data || data.version !== 1 || !Array.isArray(data.completed)) return emptyCampaignProgress();
    const completed = [...new Set<number>(data.completed.filter(validLevel))].sort((a, b) => a - b);
    const variants: Record<number, AlbumVariant[]> = {};
    for (const index of completed) {
      const entries: unknown = data.variants?.[index];
      if (Array.isArray(entries)) {
        const paths = [...new Set<AlbumVariant>(entries.filter(validVariant))];
        if (paths.length) variants[index] = paths;
      }
    }
    const resumeIndex = validLevel(data.resumeIndex) && !completed.includes(data.resumeIndex)
      ? data.resumeIndex : completed.length === CAMPAIGN_LEVELS ? null
        : Array.from({ length: CAMPAIGN_LEVELS }, (_, i) => i).find(i => !completed.includes(i))!;
    return {
      version: 1, completed, variants, resumeIndex,
      lastCompletedIndex: validLevel(data.lastCompletedIndex) && completed.includes(data.lastCompletedIndex)
        ? data.lastCompletedIndex : null,
    };
  } catch {
    return emptyCampaignProgress();
  }
}

/** Recording a replay never moves the continuation point backwards. */
export function withLevelCompletion(progress: CampaignProgress, index: number, variant?: AlbumVariant): CampaignProgress {
  if (!validLevel(index)) return progress;
  const replay = progress.completed.includes(index);
  const completed = [...new Set([...progress.completed, index])].sort((a, b) => a - b);
  const variants = { ...progress.variants };
  if (validVariant(variant)) {
    variants[index] = [...new Set([...(variants[index] ?? []), variant])];
  }
  let resumeIndex = progress.resumeIndex;
  if (completed.length === CAMPAIGN_LEVELS) {
    resumeIndex = null;
  } else if (!replay && (resumeIndex === null || index >= resumeIndex)) {
    const remaining = Array.from({ length: CAMPAIGN_LEVELS }, (_, i) => i).filter(i => !completed.includes(i));
    resumeIndex = remaining.find(i => i > index) ?? remaining[0];
  }
  return { version: 1, completed, variants, resumeIndex, lastCompletedIndex: index };
}

let sessionProgress = emptyCampaignProgress();
let storageUnavailable = false;

function browserStorage(): ProgressStorage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

export function readCampaignProgress(): CampaignProgress {
  if (storageUnavailable) return sessionProgress;
  const storage = browserStorage();
  if (!storage) { storageUnavailable = true; return sessionProgress; }
  try {
    sessionProgress = parseCampaignProgress(storage.getItem(CAMPAIGN_STORAGE_KEY));
    return sessionProgress;
  } catch {
    storageUnavailable = true;
    return sessionProgress;
  }
}

export function recordLevelCompletion(levelIndex: number, variant?: AlbumVariant): CampaignProgress {
  sessionProgress = withLevelCompletion(readCampaignProgress(), levelIndex, variant);
  const storage = browserStorage();
  if (!storage) { storageUnavailable = true; return sessionProgress; }
  try {
    storage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(sessionProgress));
  } catch {
    storageUnavailable = true;
  }
  return sessionProgress;
}

export function levelNumber(index: number): string {
  return `${Math.floor(index / LEVELS_PER_WORLD) + 1}-${index % LEVELS_PER_WORLD + 1}`;
}
