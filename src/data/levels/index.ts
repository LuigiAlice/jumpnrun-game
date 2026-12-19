// Milli und das Zauberkörbchen · 90 Level in 15 Biomen

// Re-export helpers from separate file to avoid circular imports
export { createPlat, createCoin, createQB, createEnemy, createDeco, createGoal, createMovingPlat, createSpring, createSpike, canBreakBrick, isBrickLoadBearing, createCrumblePlat, createConveyorPlat, createIcePlat, createCheckpoint, createWindZone, createWaterZone, createKey, createDoor, createCannon, staircase, plateauSection, pitFloor, twoTierSection, islandCluster, zigzagClimb, overhangSection, coinArc, coinDiamond, coinTrail, coinLadder, seg } from './helpers';

export type Biome = 
  | 'grasslands' | 'desert' | 'water' | 'ice-snow'
  | 'sky-clouds' | 'forest' | 'village' | 'beach-island'
  | 'factory' | 'volcano-lava' | 'haunted-mansion' | 'ruins'
  | 'canyon-base' | 'space-star' | 'castle-final';

export type PlatformType = 
  | 'grass' | 'sandstone' | 'sand' | 'ice' | 'snow'
  | 'stone' | 'brick' | 'brick_secret' | 'brick_multi' | 'cave' | 'castle' | 'metal'
  | 'pipe' | 'pipe_top' | 'cloud' | 'platform_easy' | 'platform_medium' | 'platform_hard'
  | 'lava' | 'wood' | 'ruins' | 'space' | 'water' | 'bubble' | 'hidden';

export type EnemyType = 
  | 'forest_imp' | 'snail' | 'woodpecker' | 'hedgehog' | 'wisp' | 'falling_stump'
  | 'owl' | 'dart_acorn' | 'fireball' | 'crab' | 'robot'
  | 'ghost' | 'squid' | 'ufo' | 'boss' | 'winged_snail' | 'crystal_beetle' | 'pinecone';

export type QuestionBlockContent = 'coin' | 'mushroom' | 'flower' | 'star' | 'oneup';

export type DecorationType = 
  | 'tree' | 'bush' | 'cloud' | 'pipe' | 'flag' | 'torch' | 'bat'
  | 'cactus' | 'bone' | 'rock' | 'pyramid' | 'skull'
  | 'seaweed' | 'bubble' | 'coral' | 'jellyfish' | 'shell'
  | 'snowflake' | 'icicle' | 'iceberg' | 'penguin'
  | 'balloon' | 'bird' | 'sun' | 'rainbow' | 'star'
  | 'mushroom' | 'log' | 'flower' | 'firefly' | 'vine'
  | 'house' | 'fence' | 'well' | 'cart' | 'barrel'
  | 'shell' | 'palm' | 'seagull' | 'crab' | 'sea'
  | 'gear' | 'crane' | 'smoke' | 'pipe' | 'conveyor'
  | 'fire' | 'ember' | 'rock' | 'lava-rock'
  | 'ghost' | 'ghost_decor' | 'coffin' | 'cobweb' | 'tombstone' | 'web'
  | 'pillar' | 'statue' | 'vine' | 'moss'
  | 'canyon-rock' | 'formation' | 'eagle'
  | 'planet' | 'rocket' | 'asteroid' | 'satellite'
  | 'banner' | 'chain' | 'switch' | 'lever' | 'boss-flag';

export interface Platform {
    x: number;
    y: number;
    w: number;
    h: number;
    type: PlatformType;
    /** Crumbles 800ms after being stood on, respawns after 3s (solver-agnostic bonus route). */
    crumble?: boolean;
    /** Conveyor belt force in px/s (positive = right, negative = left). */
    conveyor?: number;
}

export interface MovingPlatform {
    x: number;
    y: number;
    w: number;
    h: number;
    type: PlatformType;
    moveType: 'horizontal' | 'vertical' | 'circular';
    range: number;
    speed: number;
    /** Land from above while allowing jumps through the sides and underside. */
    oneWay?: boolean;
}

export interface Rect {
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface WindZone extends Rect {
    strength: number;
    intervalMs?: number;
}

export interface Goal {
    x: number;
    y: number;
    points: number;
}

export interface PipeWarp {
    pipeX: number;
    pipeY: number;
    targetLevelIndex: number;
}

/** Optional climbable vine: y is the foot resting on a platform. */
export interface Vine { x: number; y: number; height: number }
export interface FireBar { x: number; y: number; length: number; angularSpeed?: number; phase?: number }
export interface BloomTrailData {
    bud: { x: number; y: number };
    /** Flower centres in traversal order; y is the one-way landing surface. */
    flowers: { x: number; y: number }[];
}
export interface RedCoinChallenge {
    x: number;
    y: number;
    coins: { x: number; y: number }[];
    durationMs?: number;
    reward?: 'oneup' | 'score';
}

/** A contact-triggered stage change that moves new, collidable platforms into place. */
export interface StageEvent {
    trigger: Rect;
    targets: { x: number; y: number; w: number; h: number; type: PlatformType }[];
    action: 'raise' | 'shift' | 'drop';
    distance: number;
}

export interface LevelData {
    id: number;
    name: string;
    width: number;
    height: number;
    biome: Biome;
    /** Room/tower routes may turn back; classic levels retain forward-only framing. */
    cameraMode?: 'bidirectional';
    bloomTrail?: BloomTrailData;
    platforms: Platform[];
    movingPlatforms?: MovingPlatform[];
    coins: { x: number; y: number }[];
    questionBlocks: { x: number; y: number; contents: QuestionBlockContent }[];
    enemies: { x: number; y: number; type: EnemyType }[];
    decorations: { x: number; y: number; type: DecorationType }[];
    playerStart: { x: number; y: number };
    goal: { x: number; y: number };
    goals?: Goal[];
    pipeWarps?: PipeWarp[];
    springs?: { x: number; y: number }[];
    spikes?: { x: number; y: number }[];
    coinGoal?: number;
    /** Respawn points; touching one moves the respawn after death (never required for solvability). */
    checkpoints?: { x: number; y: number }[];
    /** Rectangular wind areas: periodic sideways push while the player is inside. */
    windZones?: WindZone[];
    /** Rectangular water areas: enables swim physics inside (bonus route). */
    waterZones?: Rect[];
    /** Collect every key to open all doors (doors must never block the critical path). */
    keys?: { x: number; y: number }[];
    doors?: Rect[];
    /** Stationary cannons that fire deadly projectiles in dir (1 = right, -1 = left). */
    cannons?: { x: number; y: number; dir: 1 | -1; intervalMs?: number; speed?: number }[];
    /** Zeit-Tor: goal stays locked until this many seconds of the level have elapsed. */
    timeGate?: number;
    /** Rising flood/lava finale: spawns a level-wide floor that chases the player (keeps ~560px distance). */
    rising?: { kind: 'lava' | 'water'; speed?: number };
    /** Falling hazard finale: timed falling fireballs spawn near the player. */
    fallingHazards?: { intervalMs?: number };
    /** Optional climbing detours; the ordinary route must remain solvable. */
    vines?: Vine[];
    /** Rotating fireball arms; length is the number of 16px-spaced orbs. */
    fireBars?: FireBar[];
    /** Touch a ring to reveal a timed set of red coins; never gates the goal. */
    redCoinChallenges?: RedCoinChallenge[];
    /** Optional one-shot stage interactions. Targets are bonus route platforms. */
    stageEvents?: StageEvent[];
    timeBonus: number;
}

// Export all levels
import { GRASSLANDS_LEVELS } from './grasslands';
import { DESERT_LEVELS, directDesert } from './desert';
import { WATER_LEVELS } from './water';
import { ICE_SNOW_LEVELS } from './ice-snow';
import { SKY_CLOUDS_LEVELS } from './sky-clouds';
import { FOREST_LEVELS } from './forest';
import { VILLAGE_LEVELS } from './village';
import { BEACH_ISLAND_LEVELS } from './beach-island';
import { FACTORY_LEVELS } from './factory';
import { VOLCANO_LAVA_LEVELS } from './volcano-lava';
import { HAUNTED_MANSION_LEVELS } from './haunted-mansion';
import { RUINS_LEVELS } from './ruins';
import { CANYON_BASE_LEVELS } from './canyon-base';
import { SPACE_STAR_LEVELS } from './space-star';
import { CASTLE_FINAL_LEVELS } from './castle-final';
import { Physics } from '../../engine/Physics';
import { getBiomeGravity } from '../../config';
import { expandClassicLevel } from './classicExpansion';
import { applyLevelIdentity } from './variety';
import { directMiddleRoutes } from './middleRoutes';
import { directLateRoutes1112 } from './lateRoutes1112';
import { directCanyonSpaceRoutes } from './lateRoutes1314';
import { directLateRoute15 } from './lateRoutes15';
import { addPearlDiveRoute } from './pearlDiveRoute';
import { directParcelRoute } from './parcelRouteData';
import { addWonderStageEvent } from './wonderStageEvents';

export const ALL_LEVELS = [
    ...GRASSLANDS_LEVELS,
    ...DESERT_LEVELS,
    ...WATER_LEVELS,
    ...ICE_SNOW_LEVELS,
    ...SKY_CLOUDS_LEVELS,
    ...FOREST_LEVELS,
    ...VILLAGE_LEVELS,
    ...BEACH_ISLAND_LEVELS,
    ...FACTORY_LEVELS,
    ...VOLCANO_LAVA_LEVELS,
    ...HAUNTED_MANSION_LEVELS,
    ...RUINS_LEVELS,
    ...CANYON_BASE_LEVELS,
    ...SPACE_STAR_LEVELS,
    ...CASTLE_FINAL_LEVELS,
].map(expandClassicLevel).map(applyLevelIdentity).map(directDesert).map(directMiddleRoutes)
  .map(directLateRoutes1112).map(directCanyonSpaceRoutes).map(directLateRoute15)
  .map(addPearlDiveRoute).map(directParcelRoute).map(addWonderStageEvent);

const NON_SOLID = new Set(['lava', 'pipe']);

export function ensureSolvable(level: LevelData): LevelData {
    const gravity = getBiomeGravity(level.biome);

    let iteration = 0;
    const maxIterations = 500;
    let platforms = [...level.platforms];
    let lastTraversable = false;

    while (iteration < maxIterations) {
        iteration++;
        const physics = new Physics(platforms, level.width, level.height, level.movingPlatforms || [], gravity);
        const result = physics.isFullyTraversableToGoal(level.playerStart.x, level.playerStart.y, level.goal.x);
        lastTraversable = result.traversable;
        if (result.traversable) break;

        const target = result.unreachablePlatforms.find(p => !NON_SOLID.has(p.type));
        if (!target) break;

        const reachable = physics.getReachablePlatforms(level.playerStart.x, level.playerStart.y);
        let bestFrom: typeof target | null = null;
        let bestGap = Infinity;

        for (const from of reachable) {
            const fromRight = from.x + from.w / 2;
            const toLeft = target.x - target.w / 2;
            const gap = toLeft - fromRight;
            if (gap > 0 && gap < bestGap) {
                const vDiff = (target.y - target.h / 2) - (from.y - from.h / 2);
                if (vDiff <= 1000 && vDiff >= -350) {
                    bestGap = gap;
                    bestFrom = from;
                }
            }
        }

        if (!bestFrom || bestGap >= 2000) break;

        const fromRight = bestFrom.x + bestFrom.w / 2;
        const fromTop = bestFrom.y - bestFrom.h / 2;
        const toTop = target.y - target.h / 2;

        const maxJump = (physics as unknown as { getMaxHorizontalJump(deltaY: number): number }).getMaxHorizontalJump(0);

        const gapFromReach = Math.min(maxJump * 0.85, bestGap * 0.45);
        const platX = fromRight + gapFromReach;
        let platY = Math.min(fromTop, toTop) - 30;
        const platW = Math.max(50, Math.min(70, bestGap * 0.25));

        for (const qb of level.questionBlocks || []) {
            if (Math.abs(qb.x - platX) < (platW / 2 + 16)) {
                const minPlatY = qb.y - 16 - 56 - 12;
                if (platY > minPlatY && platY < qb.y + 16 + 12) {
                    platY = Math.min(platY, minPlatY);
                }
            }
        }

        const overlapping = platforms.some(p =>
            Math.abs(p.x - platX) < 35 && Math.abs(p.y - platY) < 25
        );
        if (overlapping) break;

        platforms.push({
            x: platX, y: platY, w: platW, h: 24,
            type: 'platform_easy' as PlatformType
        });
    }

    if (!lastTraversable) {
        console.warn(`[ensureSolvable] Level ${level.id} (${level.name}) could not be fully fixed automatically`);
    }

    return { ...level, platforms };
}

export function getLevel(index: number): LevelData {
    const safeIndex = Math.max(0, Math.min(index, ALL_LEVELS.length - 1));
    return ensureSolvable(ALL_LEVELS[safeIndex]);
}

export function getLevelCount(): number {
    return ALL_LEVELS.length;
}

export function getBiome(levelIndex: number): Biome {
    return getLevel(levelIndex).biome;
}
