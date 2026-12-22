import type { LevelData, Platform } from '../data/levels';

export type TemporaryForm = 'bee' | 'glider' | 'mini' | 'frog' | 'ghost' | 'roll' | 'bubble' | 'giant';

export interface FormDefinition {
  form: TemporaryForm;
  name: string;
  hint: string;
}

/** Campaign IDs are one-based, like LevelData.id. */
export const FORM_LEVELS: Readonly<Record<number, FormDefinition>> = {
  28: { form: 'bee', name: 'Bienen-Milli', hint: 'Sprung mehrfach drücken und die Blüten erreichen' },
  32: { form: 'glider', name: 'Flughörnchen', hint: 'Beim Fallen Sprung halten und zur Landung gleiten' },
  33: { form: 'mini', name: 'Mini-Milli', hint: 'Durch die niedrige Wurzel und zum Ameisenblatt laufen' },
  43: { form: 'frog', name: 'Frosch-Milli', hint: 'Springen oder im Wasser mit Sprung kräftiger schwimmen' },
  64: { form: 'ghost', name: 'Geister-Milli', hint: 'Durch das leuchtende Fenster gehen' },
  74: { form: 'roll', name: 'Igel-Milli', hint: 'Gerollt unter dem Felsen hindurchlaufen' },
  82: { form: 'bubble', name: 'Seifenblasen-Milli', hint: 'Sprung halten und in der Blase aufsteigen' },
  89: { form: 'giant', name: 'Riesen-Milli', hint: 'Die Pappwand von der Seite durchbrechen' },
};

export interface FormPocket {
  x: number;
  floor: number;
  width: number;
}

const POCKET_WIDTH = 300;
const POCKET_HEIGHT = 260;
const ordinaryFloor = (p: Platform) =>
  !['lava', 'water', 'hidden', 'pipe', 'pipe_top', 'brick', 'brick_secret', 'brick_multi',
    'platform_easy', 'platform_medium', 'platform_hard', 'bubble'].includes(p.type) &&
  !p.crumble && p.conveyor === undefined;

/**
 * Fit a returnable side room above a clear, static surface. Its fixtures exist
 * only while inside; they never change the normal platform graph.
 */
export function findFormPocket(level: LevelData): FormPocket | undefined {
  const candidates: FormPocket[] = [];
  for (const p of level.platforms) {
    if (!ordinaryFloor(p) || p.w < POCKET_WIDTH + 48) continue;
    const floor = p.y - p.h / 2;
    if (floor < 220) continue;
    const left = Math.max(32, p.x - p.w / 2 + 24);
    const right = Math.min(level.width - POCKET_WIDTH - 32, p.x + p.w / 2 - POCKET_WIDTH - 24);
    for (let x = left; x <= right; x += 32) {
      if (x < level.playerStart.x + 20) continue;
      const intersects = (cx: number, cy: number, w: number, h: number, pad = 0) =>
        cx + w / 2 > x - pad && cx - w / 2 < x + POCKET_WIDTH + pad &&
        cy + h / 2 > floor - POCKET_HEIGHT && cy - h / 2 < floor - 8;
      if (level.platforms.some(other => other !== p && intersects(other.x, other.y, other.w, other.h))) continue;
      if ((level.movingPlatforms ?? []).some(m =>
        intersects(m.x, m.y, m.w + (m.moveType === 'vertical' ? 0 : m.range * 2),
          m.h + (m.moveType === 'horizontal' ? 0 : m.range * 2)))) continue;
      if (level.enemies.some(e => intersects(e.x, e.y, 70, 90, 60)) ||
          level.questionBlocks.some(b => intersects(b.x, b.y, 36, 36)) ||
          (level.spikes ?? []).some(s => intersects(s.x, s.y, 36, 30, 20)) ||
          (level.springs ?? []).some(s => intersects(s.x, s.y, 36, 30, 20)) ||
          (level.doors ?? []).some(d => intersects(d.x + d.w / 2, d.y + d.h / 2, d.w, d.h))) continue;
      candidates.push({ x, floor, width: POCKET_WIDTH });
    }
  }
  // Favor the first clear stretch in the main route, after the starting area.
  return candidates.sort((a, b) => a.x - b.x)[0];
}

export interface FormMotionInput {
  form: TemporaryForm;
  jumpDown: boolean;
  wasJumpDown: boolean;
  grounded: boolean;
  jumped: boolean;
  swimming: boolean;
  velocityY: number;
  flaps: number;
}
export interface FormMotion {
  velocityY: number;
  flaps: number;
}

/** Additional vertical control after the normal jump and water step. */
export function stepFormMotion(input: FormMotionInput): FormMotion {
  const { form, jumpDown, wasJumpDown, grounded, jumped, swimming } = input;
  let { velocityY, flaps } = input;
  if (grounded) flaps = 0;
  if (form === 'bee' && jumpDown && !wasJumpDown && !grounded && flaps < 4) {
    velocityY = -520;
    flaps++;
  } else if (form === 'glider' && jumpDown && velocityY > 115) {
    velocityY = 115;
  } else if (form === 'frog' && (jumped || (swimming && jumpDown))) {
    velocityY = swimming ? -420 : -1250;
  } else if (form === 'bubble' && jumpDown) {
    velocityY = Math.max(-240, Math.min(velocityY, -160));
  }
  return { velocityY, flaps };
}

export function formScale(form: TemporaryForm): { x: number; y: number } {
  if (form === 'mini') return { x: 0.6, y: 0.6 };
  if (form === 'roll') return { x: 0.8, y: 0.55 };
  if (form === 'giant') return { x: 1.45, y: 1.35 };
  return { x: 1, y: 1 };
}
