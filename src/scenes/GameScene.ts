import { hasWalkerSupport, isWalkerSurface, walkerSpawn, type GroundSpan } from '../engine/EnemyGround';
import { basketTexture, goldenFind } from '../art/forestFinds';
import { EXIT_VELOCITY, swimSurface, WaterExit } from '../engine/WaterExit';
import { mobileHeight } from '../input/fullscreen';
import { isTouchDevice, TouchControls } from '../input/touchControls';
import { returnFromEscapeRoom, routeEscape, type EscapeRoom } from '../input/escapeRouting';
import { SprintKeyboard } from '../input/SprintKeyboard';
import { SprintTrail } from '../rendering/SprintTrail';
import Phaser from 'phaser';
import { standsOnMovingPlatform } from '../engine/MoverSupport';
import { constrainCameraX } from '../engine/CameraRules';
import { BloomTrail } from '../engine/BloomTrail';
import { RouteMemory, type RouteCheckpoint } from '../engine/RouteMemory';
import { EarlyMainMoments } from '../engine/EarlyMainMoments';
import { playGoalFanfare } from '../audio/goalFanfare';
import { playBloomNote, playImpact } from '../audio/bloomChime';
import { ClassicElements } from '../engine/ClassicElements';
import { EARLY_SCENE_IDS } from '../data/levels/earlyScenes';
import { IceDirection } from '../engine/IceDirection';
import { DesertDirection } from '../engine/DesertDirection';
import { SeaDirection } from '../engine/SeaDirection';
import { EarlyScenes } from '../engine/EarlyScenes';
import { WorldScenes0105 } from '../engine/WorldScenes0105';
import { WorldScenes0610 } from '../engine/WorldScenes0610';
import { WorldScenes1115 } from '../engine/WorldScenes1115';
import { MirrorBasin } from '../engine/MirrorBasin';
import { ClockCornice } from '../engine/ClockCornice';
import { AntennaSweep } from '../engine/AntennaSweep';
import { MiddleWorldScenes } from '../engine/MiddleWorldScenes';
import { MiddleDirection, MIDDLE_DIRECTION_IDS } from '../engine/MiddleDirection';
import { RisingBuoys } from '../engine/RisingBuoys';
import { MiddleMovingLandmarks } from '../engine/MiddleMovingLandmarks';
import { PearlDiveRoute } from '../engine/PearlDiveRoute';
import { ParcelRoute } from '../engine/ParcelRoute';
import { SandstoneDrum } from '../engine/SandstoneDrum';
import { LateWonderScenes } from '../engine/LateWonderScenes';
import { LateDirection1112 } from '../engine/LateDirection1112';
import { LateDirection1314, CANYON_SPACE_DIRECTION_IDS } from '../engine/LateDirection1314';
import { LateDirection15 } from '../engine/LateDirection15';
import { CanopyFork } from '../engine/CanopyFork';
import { PistonHall } from '../engine/PistonHall';
import { OrchardApple } from '../engine/OrchardApple';
import { StageEvents } from '../engine/StageEvents';
import { TemporaryForms } from '../engine/TemporaryForms';
import { GardenMoments } from '../engine/GardenMoments';
import { GardenEncounters } from '../engine/GardenEncounters';
import { GardenMiddleSetpieces } from '../engine/GardenMiddleSetpieces';
import { GardenEarlySetpieces, EARLY_SETPIECES } from '../engine/GardenEarlySetpieces';
import { GardenLateSetpieces } from '../engine/GardenLateSetpieces';
import { GardenCostume } from '../rendering/GardenCostume';
import { HillJumpGuide } from '../engine/HillJumpGuide';
import { readCampaignProgress } from '../progress/campaignProgress';
import { advanceBombFuse, BOMB_FUSE_MS, BOMB_BLAST_RADIUS, fireHitEffect, isInBombBlast, wingedSnailOffset } from '../engine/ClassicEnemyRules';
import { BellGarden } from '../rendering/BellGarden';
import { MAX_TERRAIN_TEXTURE_SIZE, terrainCornerRadii, TerrainTextures, type TerrainCorners } from '../rendering/terrain';
import { isRoundedTerrain, terrainCorners } from '../rendering/terrainCorners';
import { drawHudCards, drawLevelCard, hudTextX, timerColor } from '../rendering/hud';
import { showGoalPreview } from '../rendering/GoalPreviewCard';
import { recordLevelCompletion } from '../progress/campaignProgress';
import { goalConditionsMet, goalRequirementHint, nextCampaignLevel } from '../engine/GoalRules';
import { loadLevel, getLevelName, getLevelCount } from '../generator/LevelLoader';
import type { LevelData, Biome, Rect } from '../data/levels/index';
import { GAME_HEIGHT, GAME_WIDTH, BIOME_GRAVITY, SPRING_VELOCITY } from '../config';
import { goToTitle } from '../sceneNav';
import { canBreakBrick, isBrickLoadBearing } from '../data/levels/helpers';
import { BIOME_MUSIC } from '../audio/biomeMusic';
import type { BiomeSong } from '../audio/biomeMusic';
import { MusicPlayer } from '../audio/musicPlayer';
import { createJumpState, stepJump, stepHorizontalVelocity } from '../engine/PlayerMovement';
import { advanceProtection, enemyContact, pipeEntryAligned, powerUpMotion, stepWoodpecker } from '../engine/EnemyRules';

const MIN_ENEMY_SPAWN_DISTANCE = 500;

const SOLID_TYPES = ['grass', 'stone', 'brick', 'brick_secret', 'brick_multi', 'cave', 'castle', 'metal', 'wood', 'sand', 'snow', 'ruins', 'space', 'sandstone', 'ground', 'cloud', 'water', 'hidden'];

const BIOME_ENEMY_SPEED: Record<string, number> = {
  'factory': 100,
  'volcano-lava': 100,
  'ruins': 110,
  'canyon-base': 120,
  'space-star': 100,
  'castle-final': 130,
};

const DEFAULT_ENEMY_SPEED = 80;

const BIOME_PARTICLE_CONFIG: Record<string, { key: string; color: number; frequency: number; lifespan: number } | null> = {
  'volcano-lava': { key: 'particle', color: 0xff4400, frequency: 300, lifespan: 2000 },
  'ice-snow': { key: 'particle', color: 0xffffff, frequency: 400, lifespan: 3000 },
  'space-star': { key: 'particle', color: 0x88ccff, frequency: 500, lifespan: 2500 },
  'sky-clouds': { key: 'particle', color: 0xeeeeff, frequency: 600, lifespan: 4000 },
  'haunted-mansion': { key: 'particle', color: 0x9966cc, frequency: 500, lifespan: 2000 },
};

const STAGE_SURFACES: Record<string, string> = {
  grass: 'ground_grass', brick: 'brick', castle: 'ground_castle', wood: 'ground_cave',
  cave: 'ground_cave', metal: 'ground_metal', sand: 'ground_sand', snow: 'ground_snow',
  ice: 'ground_ice', space: 'ground_space', sandstone: 'ground_ruins', ruins: 'ground_ruins',
  cloud: 'cloud_block', water: 'ground_water',
};

export class GameScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private readonly routeMemory = new RouteMemory();
  private earlyMainMoments?: EarlyMainMoments;
  private earlyMainRewarded = false;
  private bellGarden?: BellGarden;
  private terrainTextures!: TerrainTextures;
  private terrainMasks: { mask: Phaser.Display.Masks.GeometryMask; graphics: Phaser.GameObjects.Graphics }[] = [];
  private classicElements?: ClassicElements;
  private stageEvents?: StageEvents;
  private orchardApple?: OrchardApple;
  private earlyScenes?: EarlyScenes;
  private worldScenes0105?: WorldScenes0105;
  private worldScenes0610?: WorldScenes0610;
  private worldScenes1115?: WorldScenes1115;
  private mirrorBasin?: MirrorBasin;
  private clockCornice?: ClockCornice;
  private antennaSweep?: AntennaSweep;
  private iceDirection?: IceDirection;
  private desertDirection?: DesertDirection;
  private seaDirection?: SeaDirection;
  private middleWorldScenes?: MiddleWorldScenes;
  private middleDirection?: MiddleDirection;
  private risingBuoys?: RisingBuoys;
  private middleMovingLandmarks?: MiddleMovingLandmarks;
  private pearlDiveRoute?: ReturnType<typeof PearlDiveRoute.create>;
  private parcelRoute?: ReturnType<typeof ParcelRoute.create>;
  private sandstoneDrum?: SandstoneDrum;
  private lateWonderScenes?: ReturnType<typeof LateWonderScenes.create>;
  private lateDirection1112?: ReturnType<typeof LateDirection1112.create>;
  private lateDirection1314?: LateDirection1314;
  private lateDirection15?: ReturnType<typeof LateDirection15.create>;
  private canopyFork?: CanopyFork;
  private pistonHall?: PistonHall;
  private bloomTrail?: BloomTrail;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private solidPlatforms!: Phaser.Physics.Arcade.StaticGroup;
  private movingPlatforms!: Phaser.Physics.Arcade.Group;
  private enemies!: Phaser.Physics.Arcade.Group;
  private walkSurfaces: (Phaser.GameObjects.GameObject & {
    body: Phaser.Physics.Arcade.Body | Phaser.Physics.Arcade.StaticBody;
    platformType?: string;
    visible: boolean;
  })[] = [];
  private coins!: Phaser.Physics.Arcade.StaticGroup;
  private questionBlocks!: Phaser.Physics.Arcade.StaticGroup;
  private powerUps!: Phaser.Physics.Arcade.Group;
  private fireballs!: Phaser.Physics.Arcade.Group;
  private goal!: Phaser.Physics.Arcade.Sprite;
  private touchPad?: TouchControls;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private shootKey!: Phaser.Input.Keyboard.Key;
  private spaceShoot!: Phaser.Input.Keyboard.Key;
  private jumpKey!: Phaser.Input.Keyboard.Key;
  private runKey!: Phaser.Input.Keyboard.Key;
  private sprintKeyboard?: SprintKeyboard;
  private sprintTrail?: SprintTrail;
  private restartKey!: Phaser.Input.Keyboard.Key;
  private nextKey!: Phaser.Input.Keyboard.Key;
  
  private score: number = 0;
  private coinCount: number = 0;
  private entryCoins = 0;
  private localTerraceGoal = false;
  private hillGuide?: HillJumpGuide;
  private displayedCoinCount: number = 0;
  private lives: number = 3;
  private levelIndex: number = 0;
  private levelId: number = 0;
  private timeLeft: number = 300;
  private timerEvent!: Phaser.Time.TimerEvent;
  
  private isPlayerBig: boolean = false;
  private isPlayerFire: boolean = false;
  private isInvincible: boolean = false;
  private starProtectionMs = 0;
  private hitProtectionMs = 0;
  private isDead: boolean = false;
  private isTransitioning: boolean = false;
  private isQuitting: boolean = false;
  private forms?: TemporaryForms;
  private gardenMoments?: GardenMoments;
  private gardenEncounters?: GardenEncounters;
  private gardenCostume?: GardenCostume;
  private earlySetpieces?: GardenEarlySetpieces;
  private middleSetpieces?: GardenMiddleSetpieces;
  private lateSetpieces?: GardenLateSetpieces;
  private waterExit = new WaterExit();
  private jumpState = createJumpState();
  private externalLaunchPending = false;
  private lastBeltX: number = 0;
  private lastCameraX: number = 0;
  private animFrame: number = 0;
  private animTime: number = 0;
  private readonly ANIM_SPEED: number = 120;
  private storedItemType: string | null = null;
  private storedItemIcon: Phaser.GameObjects.Image | null = null;
  private lastFired: number = 0;
  private starKillChain: number = 0;
  private goldCollected = false;
  private basket!: Phaser.GameObjects.Image;
  private findFrame = -1;

  private scoreText!: Phaser.GameObjects.Text;
  private coinText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private worldText!: Phaser.GameObjects.Text;
  private scoreValText!: Phaser.GameObjects.Text;
  private coinValText!: Phaser.GameObjects.Text;
  private livesValText!: Phaser.GameObjects.Text;
  private timerValText!: Phaser.GameObjects.Text;
  private worldValText!: Phaser.GameObjects.Text;

  private audioContext?: AudioContext;
  private audioMaster?: GainNode;
  private audioDelay?: DelayNode;
  private audioDelayFeedback?: GainNode;
  private isMusicPlaying: boolean = false;
  private musicPlayer?: MusicPlayer;

  private currentLevelData?: LevelData;
  private bgTiles: Phaser.GameObjects.TileSprite[] = [];
  private currentBiome: string = '';
  private movingPlatformData: Map<Phaser.GameObjects.Sprite, { startX: number; startY: number; moveType: string; range: number; speed: number; angle?: number }> = new Map();
  private moveAccum: number = 0;
  
  // Phase 3: Special mechanics
  private bossProjectiles!: Phaser.Physics.Arcade.Group;
  private bossHp: number = 0;
  private bossHpBar?: Phaser.GameObjects.Graphics;
  private lastBossShot: number = 0;
  private fallingHazards!: Phaser.Physics.Arcade.Group;
  private lastHazardSpawn: number = 0;
  private hazardCount: number = 0;
  private springs!: Phaser.Physics.Arcade.StaticGroup;
  private spikes!: Phaser.Physics.Arcade.StaticGroup;
  private levelTitle!: Phaser.GameObjects.Text;
  private levelCard!: Phaser.GameObjects.Graphics;
  private lastGoalLabel?: string;
  private coinGateText?: Phaser.GameObjects.Text;
  private coinGateOpen: boolean = false;
  private goalRequirementText?: Phaser.GameObjects.Text;
  private lastLockedGoalNotice = -1500;

  // Phase 9: data-driven elements
  private checkpointGroup!: Phaser.Physics.Arcade.StaticGroup;
  private keyGroup!: Phaser.Physics.Arcade.StaticGroup;
  private doorSprites: Phaser.GameObjects.Sprite[] = [];
  private extraGoals: Phaser.Physics.Arcade.Sprite[] = [];
  private respawnPoint?: { x: number; y: number; route: RouteCheckpoint };
  /** Play-probe hook: notified with the amount of every discovery payout. */
  discoveryAwardListener?: (amount: number) => void;
  private keysCollected: number = 0;
  private totalKeys: number = 0;
  private totalTime: number = 300;
  private levelElapsed: number = 0;
  private timeGateText?: Phaser.GameObjects.Text;
  private windZoneTimers: Map<object, { last: number; gusts: number }> = new Map();

  constructor() { super({ key: 'Game' }); }

  init(data: any) {
    this.classicElements = undefined;
    this.levelIndex = data.levelIndex || 0;
    this.routeMemory.reset(this.levelIndex + 1, data.respawn?.route);
    this.earlyMainRewarded = false;
    this.score = data.score || 0;
    this.lives = data.lives !== undefined ? data.lives : 3;
    this.coinCount = data.coinCount || 0;
    this.entryCoins = data.entryCoins ?? this.coinCount;
    this.isPlayerBig = data.isPlayerBig || false;
    this.isPlayerFire = data.isPlayerFire || false;
    this.levelId = data.levelId || 0;
    this.isQuitting = false;
    this.isDead = false;
    this.isTransitioning = false;
    this.isInvincible = false;
    this.bossHp = 0;
    this.bossHpBar = undefined;
    this.starProtectionMs = 0;
    this.hitProtectionMs = 0;
    this.waterExit = new WaterExit();
    this.jumpState = createJumpState();
    this.externalLaunchPending = false;
    this.lastCameraX = 0;
    this.goalRequirementText = undefined;
    this.coinGateText = undefined;
    this.lastGoalLabel = undefined;
    this.lastLockedGoalNotice = -1500;
    this.animFrame = 0;
    this.animTime = 0;
    this.starKillChain = 0;
    this.goldCollected = !!data.goldCollected;
    this.displayedCoinCount = this.coinCount;
    this.findFrame = -1;
    this.isMusicPlaying = false;
    this.stopMusic();
    this.storedItemType = null;
    if (this.storedItemIcon) { this.storedItemIcon.destroy(); this.storedItemIcon = null; }
    this.lastFired = 0;
    this.respawnPoint = data.respawn || undefined;
    this.keysCollected = 0;
    this.levelElapsed = 0;
    this.windZoneTimers = new Map();
    this.lastBeltX = 0;
    this.moveAccum = 0;
    this.lastHazardSpawn = 0;
    this.hazardCount = 0;
    this.doorSprites = [];
    this.extraGoals = [];
  }

  private fitPhone = () => {
    this.scale.getParentBounds();
    const height = mobileHeight(this.scale.parentSize.width, this.scale.parentSize.height);
    if (this.scale.height !== height) this.scale.setGameSize(GAME_WIDTH, height);
    else this.scale.refresh();
    for (const tile of this.bgTiles) tile.y = tile.getData('originalY') * height / GAME_HEIGHT;
  };

  create() {
    this.currentLevelData = loadLevel(this.levelIndex);
    const level = this.currentLevelData;
    this.levelId = level.id;
    const options = new URLSearchParams(window.location.search);
    this.localTerraceGoal = level.id === 5 && options.get('terrassen') === 'lokal';
    
    this.isDead = false;
    this.isTransitioning = false;
    this.isQuitting = false;
    this.totalTime = 300 + (level.timeBonus || 0);
    this.timeLeft = this.totalTime;

    this.terrainTextures = new TerrainTextures(this);
    this.setupWorld(level);
    if (isTouchDevice()) {
      this.fitPhone();
      window.addEventListener('resize', this.fitPhone);
      document.addEventListener('fullscreenchange', this.fitPhone);
    }
    this.createGroups();
    this.spawnEntities(level);
    this.bellGarden = new BellGarden(this, level);
    this.setupPlayer(level);
    if (level.id === 1 && options.get('sprunghilfe') !== 'aus') {
      this.hillGuide = HillJumpGuide.create(this, this.coins);
    }
    this.gardenCostume = GardenCostume.create(this, this.player);
    this.gardenEncounters = GardenEncounters.create(this, this.player, level,
      text => this.showScorePopup(text, this.player.x, this.player.y - 52));
    if ([28, 32, 33, 43, 64, 74, 82, 89].includes(level.id)) {
      this.forms = new TemporaryForms(this, this.player, level,
        () => this.isPlayerBig || this.isPlayerFire, (x, y) => {
          this.grantSceneBonus();
          this.playPowerUpSound();
        });
    }
    if (level.id === 2) this.orchardApple = new OrchardApple(this, this.player);
    const playSceneNote = (step: number) => {
      if (this.audioContext && this.audioMaster) playBloomNote(this.audioContext, this.audioMaster, step);
    };
    this.gardenMoments = new GardenMoments(this, this.player, level, playSceneNote);
    if (EARLY_SETPIECES[level.id]) this.earlySetpieces = new GardenEarlySetpieces(this, this.player, level,
      () => this.grantSceneBonus());
    this.middleSetpieces = GardenMiddleSetpieces.create(this, this.player, level, playSceneNote,
      () => this.grantSceneBonus());
    this.lateSetpieces = GardenLateSetpieces.create(this, this.player, level,
      text => this.showScorePopup(text, this.player.x, this.player.y - 52));
    const sceneReward = () => this.grantSceneBonus();
    const discoveryReward = () => this.awardDiscovery();
    const sceneCallbacks = { note: playSceneNote, reward: sceneReward, discoveryReward };
    if (level.id >= 1 && level.id <= 30) {
      this.earlyMainMoments = new EarlyMainMoments(this, this.player, level);
      this.worldScenes0105 = new WorldScenes0105(this, this.player, level, this.coins, this.enemies, sceneCallbacks);
    }
    this.worldScenes0610 = WorldScenes0610.create(this, this.player, level, sceneCallbacks);
    this.worldScenes1115 = WorldScenes1115.create(this, level, this.player, sceneCallbacks, this.enemies);
    this.mirrorBasin = MirrorBasin.create(this, this.player, level.id, playSceneNote, sceneReward);
    this.clockCornice = ClockCornice.create(this, this.player, level.id, playSceneNote, sceneReward);
    this.antennaSweep = AntennaSweep.create(this, this.player, level, playSceneNote, sceneReward);
    const strike = (material: 'wood' | 'metal') => (step: number) => {
      if (this.audioContext && this.audioMaster) playImpact(this.audioContext, this.audioMaster, step, material);
    };
    if (level.id === 32) this.canopyFork = new CanopyFork(this, this.player, strike('wood'));
    if (level.id === 50) this.pistonHall = new PistonHall(this, this.player, strike('metal'));
    if (level.id >= 19 && level.id <= 24) this.iceDirection = new IceDirection(this, this.player, level, this.coins, playSceneNote, () => this.playerHit());
    if (level.id >= 7 && level.id <= 12) this.desertDirection = new DesertDirection(this, this.player, level, this.coins, playSceneNote, this.enemies);
    if (level.id >= 13 && level.id <= 18) this.seaDirection = new SeaDirection(this, this.player, level, this.coins, playSceneNote, this.enemies, this.movingPlatforms);
    if (EARLY_SCENE_IDS.has(level.id)) this.earlyScenes = new EarlyScenes(this, this.player, level, this.coins, playSceneNote);
    if ([38, 44, 55, 58].includes(level.id)) {
      this.middleWorldScenes = new MiddleWorldScenes(this, this.player, level.id, playSceneNote, () => {
        this.score += 500;
        this.showScorePopup('+500', this.player.x, this.player.y - 40);
      });
    }
    if ((MIDDLE_DIRECTION_IDS as readonly number[]).includes(level.id) && level.stageEvents?.length) {
      this.middleDirection = new MiddleDirection(this, this.player, level, this.enemies, playSceneNote,
        () => this.playerHit(), () => {
          this.score += 500;
          this.showScorePopup('+500', this.player.x, this.player.y - 40);
        });
    }
    if (level.id === 48) {
      const water = this.platforms.getChildren().find(p => p.getData('risingLava')) as Phaser.Physics.Arcade.Image | undefined;
      this.risingBuoys = new RisingBuoys(this, this.player, () => water?.body?.y, playSceneNote);
    }
    this.middleMovingLandmarks = MiddleMovingLandmarks.create(this, level.id, this.player, playSceneNote);
    this.pearlDiveRoute = PearlDiveRoute.create(this, this.player, level, playSceneNote, () => {
      if (!this.isDead && !this.isTransitioning) this.addCoin();
    });
    this.parcelRoute = ParcelRoute.create(this, this.player, level, playSceneNote, () => {
      if (this.isDead || this.isTransitioning) return;
      this.score += 500;
      this.showScorePopup('+500', this.player.x, this.player.y - 40);
    });
    this.sandstoneDrum = SandstoneDrum.create(this, level.id, this.player, playSceneNote);
    this.lateWonderScenes = LateWonderScenes.create(this, level, this.player, this.enemies);
    this.lateDirection1112 = LateDirection1112.create(this, level, this.player, this.enemies, playSceneNote,
      () => this.playerHit(), () => {
        this.score += 500;
        this.showScorePopup('+500', this.player.x, this.player.y - 40);
      });
    if ((CANYON_SPACE_DIRECTION_IDS as readonly number[]).includes(level.id)) {
      this.lateDirection1314 = new LateDirection1314(this, this.player, level, this.enemies, playSceneNote);
    }
    this.lateDirection15 = LateDirection15.create(this, level, this.player, this.enemies, playSceneNote, () => this.coinCount);
    this.stageEvents = new StageEvents(this, this.player, level, (type, height, width) => {
      const texture = STAGE_SURFACES[type] ?? 'ground_stone';
      return this.terrainTextures.roundedSurface(texture, width, height,
        { topLeft: true, topRight: true, bottomLeft: true, bottomRight: true });
    }, (x, y) => {
      if (this.isDead || this.isTransitioning) return;
      this.score += 200;
      this.showScorePopup('+200', x, y - 32);
      playSceneNote(3);
    });
    this.spawnPhase9Entities(level);
    this.createUI();
    this.setupCollisions();
    this.classicElements = new ClassicElements(this, this.player, level, {
      hit: () => this.playerHit(),
      coin: () => { if (!this.isDead && !this.isTransitioning) this.addCoin(); },
      reward: (kind, x, y) => {
        if (this.isDead || this.isTransitioning) return;
        if (kind === 'oneup') this.lives++;
        else this.score += 1000;
        this.showScorePopup(kind === 'oneup' ? '+1 Leben!' : '+1000', x, y - 36);
        this.playPowerUpSound();
      },
    });
    if (level.bloomTrail) {
      this.bloomTrail = new BloomTrail(this, this.player, level.bloomTrail, discoveryReward, step => {
        this.worldScenes0105?.bloomLanded(step);
        if (this.audioContext && this.audioMaster) playBloomNote(this.audioContext, this.audioMaster, step);
      });
    }
    this.updateCoinGate();
    this.refreshLevelCard();
    this.setupTimer();
    
    this.shootKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.X);
    this.spaceShoot = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.jumpKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
    this.runKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.sprintKeyboard = new SprintKeyboard(this.game.canvas);
    this.sprintTrail = new SprintTrail(this, this.player);
    this.restartKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    this.nextKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.N);
    this.restartKey.on('down', this.onRestartKey, this);
    this.nextKey.on('down', this.onNextKey, this);
    
    if (isTouchDevice()) {
      this.touchPad = new TouchControls({
        audio: () => { if (!this.isDead && !this.isTransitioning) this.startBgm(); },
        pause: paused => {
          if (paused) {
            this.game.scene.pause(this);
            void this.audioContext?.suspend();
          } else {
            this.game.scene.resume(this);
            void this.audioContext?.resume();
          }
        },
        restart: this.onRestartKey,
        menu: () => this.quitToTitle(),
        roomBack: () => { this.returnFromRoom(); },
      });
    }
    // Start music on first input (click or key)
    this.input.once('pointerdown', () => this.startBgm());
    this.input.keyboard!.once('keydown', () => this.startBgm());

    // Phaser ruft scene.shutdown() nie selbst auf — nur den SHUTDOWN-Event
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this);

    if (this.game.canvas) {
      this.game.canvas.setAttribute('tabindex', '0');
      this.game.canvas.focus();
    }
  }

  private setupWorld(level: LevelData) {
    this.physics.world.gravity.y = BIOME_GRAVITY[level.biome] ?? 2000;
    const worldHeight = Math.max(GAME_HEIGHT, level.height);
    this.physics.world.setBounds(0, 0, level.width, worldHeight);
    this.cameras.main.setBounds(0, 0, level.width, worldHeight);
    this.currentBiome = level.biome;
    this.bgTiles = [];
    
    const biomePrefix: Record<string, string> = {
      'grasslands': 'bg_grasslands',
      'desert': 'bg_desert',
      'water': 'bg_water',
      'ice-snow': 'bg_ice',
      'sky-clouds': 'bg_sky',
      'forest': 'bg_forest',
      'village': 'bg_village',
      'beach-island': 'bg_beach',
      'factory': 'bg_factory',
      'volcano-lava': 'bg_volcano',
      'haunted-mansion': 'bg_haunted',
      'ruins': 'bg_ruins',
      'canyon-base': 'bg_canyon',
      'space-star': 'bg_space',
      'castle-final': 'bg_castle',
    };
    
    const prefix = biomePrefix[level.biome] || 'bg_grasslands';
    
    const scrollFactors = [0, 0.02, 0.05, 0.1, 0.2, 0.3, 0.4];
    const depths = [-100, -95, -90, -85, -80, -75, -70];
    const widths = [1200, 1400, 1600, 1600, 1600, 1200, 1200];
    const heights = [800, 400, 450, 500, 550, 600, 650];
    const yPositions = [GAME_HEIGHT / 2, 320, 360, 400, 440, 480, 520];

    for (let i = 0; i < 7; i++) {
      const tile = this.add.tileSprite(GAME_WIDTH / 2, yPositions[i], widths[i], heights[i], `${prefix}_${i}`)
        .setScrollFactor(0, 0)
        .setDepth(depths[i]);
      tile.setData('originalY', yPositions[i]);
      tile.setData('parallax', scrollFactors[i]);
      this.bgTiles.push(tile);
    }
  }

  private createGroups() {
    this.platforms = this.physics.add.staticGroup();
    this.solidPlatforms = this.physics.add.staticGroup();
    this.movingPlatforms = this.physics.add.group();
    this.enemies = this.physics.add.group();
    this.coins = this.physics.add.staticGroup();
    this.questionBlocks = this.physics.add.staticGroup();
    this.powerUps = this.physics.add.group();
    this.fireballs = this.physics.add.group();
    this.bossProjectiles = this.physics.add.group();
    this.fallingHazards = this.physics.add.group();
    this.springs = this.physics.add.staticGroup();
    this.spikes = this.physics.add.staticGroup();
    this.checkpointGroup = this.physics.add.staticGroup();
    this.keyGroup = this.physics.add.staticGroup();
  }

  /** Very wide floors use the repeating texture and one world-space mask. */
  private maskLargeTerrain(platform: Phaser.GameObjects.TileSprite, x: number, y: number,
    width: number, height: number, corners: TerrainCorners): void {
    const r = terrainCornerRadii(width, height, corners);
    const graphics = this.make.graphics({ x, y }, false);
    graphics.fillStyle(0xffffff).fillRoundedRect(0, 0, width, height,
      { tl: r.topLeft, tr: r.topRight, bl: r.bottomLeft, br: r.bottomRight });
    const mask = graphics.createGeometryMask();
    platform.setMask(mask);
    this.terrainMasks.push({ mask, graphics });
  }

  private spawnEntities(level: LevelData) {
    // Render decorations in background
    if (level.decorations) {
      level.decorations.forEach((d, di) => {
        const dec = this.add.image(d.x, d.y, d.type === 'flower' ? 'wildflower' : d.type === 'mushroom' ? 'toadstool' : d.type);
        dec.setScrollFactor(1, 1).setDepth(-85);
        // Animate certain decoration types (deterministic index-based timing)
        if (d.type === 'fire' || d.type === 'ember') {
          this.tweens.add({
            targets: dec,
            scaleX: { from: 1, to: 0.8 },
            scaleY: { from: 1, to: 1.2 },
            alpha: { from: 0.8, to: 1 },
            duration: 400 + (di % 5) * 60,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
            delay: (di * 97) % 500,
          });
        } else if (d.type === 'bubble' || d.type === 'seaweed') {
          this.tweens.add({
            targets: dec,
            y: d.y - 6,
            duration: 1500 + (di % 5) * 200,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
            delay: (di * 53) % 1000,
          });
        } else if (d.type === 'ghost' || d.type === 'cobweb') {
          this.tweens.add({
            targets: dec,
            alpha: { from: 0.5, to: 1 },
            duration: 2000 + (di % 5) * 200,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
        }
      });
    }

    // Ambient particle effects per biome
    const particleCfg = BIOME_PARTICLE_CONFIG[level.biome];
    if (particleCfg) {
      const particles = this.add.particles(0, 0, particleCfg.key, {
        x: { min: 0, max: level.width },
        y: -10,
        speedY: { min: 20, max: 60 },
        speedX: { min: -10, max: 10 },
        angle: { min: 80, max: 100 },
        scale: { start: 1, end: 0 },
        lifespan: particleCfg.lifespan,
        frequency: particleCfg.frequency,
        quantity: 1,
        tint: particleCfg.color,
        alpha: { start: 0.6, end: 0 },
      });
      particles.setDepth(-60);
    }
    // Visible neighbours keep shared edges straight, even when their materials differ.
    const terrainNeighbours = level.platforms.filter(p => !['hidden', 'lava', 'water', 'pipe', 'pipe_top'].includes(p.type));
    level.platforms.forEach(p => {
      let tex = 'ground_grass';
      const platType = p.type as string;
      if (platType === 'brick' || platType === 'brick_secret' || platType === 'brick_multi') tex = 'brick';
      else if (platType === 'cave') tex = 'ground_cave';
      else if (platType === 'castle') tex = 'ground_castle';
      else if (platType === 'pipe') tex = 'pipe';
      else if (platType === 'platform_easy') tex = 'platform_easy';
      else if (platType === 'platform_medium') tex = 'platform_medium';
      else if (platType === 'platform_hard') tex = 'platform_hard';
      else if (platType === 'metal') tex = 'ground_metal';
      else if (platType === 'wood') tex = 'ground_cave';
      else if (platType === 'sand') tex = 'ground_sand';
      else if (platType === 'snow') tex = 'ground_snow';
      else if (platType === 'ice') tex = 'ground_ice';
      else if (platType === 'lava') tex = 'ground_lava';
      else if (platType === 'space') tex = 'ground_space';
      else if (platType === 'sandstone') tex = 'ground_ruins';
      else if (platType === 'cloud') tex = 'cloud_block';
      else if (platType === 'water') tex = 'ground_water';
      else if (platType === 'ruins') tex = 'ground_ruins';
      else if (platType === 'stone') tex = 'ground_stone';
      else if (platType === 'bubble') tex = 'cloud_block';
      else if (platType === 'ground') tex = 'ground_grass';
      else if (platType === 'pipe_top') tex = 'pipe_top';
      
      if (p.conveyor !== undefined) tex = 'conveyor';
      const isSolid = SOLID_TYPES.includes(p.type);
      const targetGroup = isSolid ? this.solidPlatforms : this.platforms;
      
      // Special blocks and hazards keep their authored silhouettes.
      let platform: any;
      if (platType === 'pipe' || platType === 'pipe_top') {
        platform = targetGroup.create(p.x, p.y, tex);
        platform.setDisplaySize(p.w, p.h).refreshBody();
      } else {
        const corners = isRoundedTerrain(platType) && p.conveyor === undefined
          ? terrainCorners(p, terrainNeighbours) : undefined;
        const exposed = corners && Object.values(corners).some(Boolean);
        if (corners && exposed && p.w <= MAX_TERRAIN_TEXTURE_SIZE && p.h <= MAX_TERRAIN_TEXTURE_SIZE) {
          const texture = this.terrainTextures.roundedSurface(tex, p.w, p.h, corners);
          platform = this.add.image(p.x, p.y, texture).setDisplaySize(p.w, p.h);
        } else {
          platform = this.add.tileSprite(p.x, p.y, p.w, p.h, this.terrainTextures.surface(tex, p.h));
          if (corners && exposed) this.maskLargeTerrain(platform, p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, corners);
        }
        targetGroup.add(platform); // StaticGroup attaches the exact-size Arcade body.
      }
      (platform as any).platformType = p.type;
      platform.setData('sourcePlatformType', p.type);
      platform.setData('sourcePlatformX', p.x).setData('sourcePlatformY', p.y);
      if (!isSolid && p.type.startsWith('platform_')) {
        (platform.body as Phaser.Physics.Arcade.StaticBody).checkCollision.down = false;
        (platform.body as Phaser.Physics.Arcade.StaticBody).checkCollision.left = false;
        (platform.body as Phaser.Physics.Arcade.StaticBody).checkCollision.right = false;
      }
      if (platType === 'pipe' || platType === 'pipe_top') {
        platform.setDepth(5);
      }
      if (platType === 'hidden') {
        platform.setVisible(false);
      }
      if (p.crumble) {
        platform.setData('crumble', true);
      }
      if (p.conveyor !== undefined) {
        platform.setData('conveyor', p.conveyor);
      }
    });
    
    if (level.movingPlatforms) {
      level.movingPlatforms.forEach(mp => {
        let tex = 'platform_easy';
        if (mp.type === 'platform_medium') tex = 'platform_medium';
        else if (mp.type === 'platform_hard') tex = 'platform_hard';
        
        const mplat = this.movingPlatforms.create(mp.x, mp.y, this.terrainTextures.roundedSurface(tex, mp.w, mp.h,
          { topLeft: true, topRight: true, bottomLeft: true, bottomRight: true }));
        mplat.setDisplaySize(mp.w, mp.h).refreshBody();
        mplat.body.setAllowGravity(false);
        // The scene moves the sprite and syncs its body explicitly.
        mplat.body.moves = false;
        mplat.setImmovable(true);
        if (mp.oneWay) {
          const collision = (mplat.body as Phaser.Physics.Arcade.Body).checkCollision;
          collision.down = collision.left = collision.right = false;
        }
        
        this.movingPlatformData.set(mplat, {
          startX: mp.x,
          startY: mp.y,
          moveType: mp.moveType,
          range: mp.range,
          speed: mp.speed
        });
      });
    }
    
    const gold = this.goldCollected ? undefined : goldenFind(level.coins, level.width);
    level.coins.forEach(c => {
      const golden = c === gold;
      this.coins.create(c.x, c.y, `find_${golden ? 'golden' : level.biome}0`).setData('golden', golden);
    });
    level.questionBlocks.forEach(q => {
      const b = this.questionBlocks.create(q.x, q.y, 'question');
      (b as any).contents = q.contents;
    });
    level.enemies.forEach(e => {
      // Skip enemies too close to player start (Bosse ausgenommen)
      if (e.type !== 'boss' && e.x < level.playerStart.x + MIN_ENEMY_SPAWN_DISTANCE) return;

      const needsGround = ['forest_imp', 'snail', 'hedgehog', 'robot', 'crab', 'crystal_beetle', 'pinecone'].includes(e.type);
      const biomeSpeed = BIOME_ENEMY_SPEED[level.biome] ?? DEFAULT_ENEMY_SPEED;
      const enemy = this.enemies.create(e.x, e.y, e.type) as Phaser.Physics.Arcade.Sprite & { body: Phaser.Physics.Arcade.Body };
      if (needsGround) {
        const body = enemy.body as Phaser.Physics.Arcade.Body;
        const spawn = walkerSpawn(e, body.width, body.height, level.platforms);
        // An unsupported placement must never create invisible ground or fall through the world.
        if (!spawn) { enemy.destroy(); return; }
        body.reset(spawn.x, spawn.y);
      }
      enemy.setData('type', e.type);
      // Ground enemies - have edge detection (won't fall off platforms)
      if (e.type === 'forest_imp' || e.type === 'hedgehog' || e.type === 'snail' || e.type === 'robot' || e.type === 'crab' || e.type === 'crystal_beetle' || e.type === 'pinecone') {
        enemy.setVelocityX(-biomeSpeed).setCollideWorldBounds(true).setBounce(0);
        enemy.setDragX(0);
      } else if (e.type === 'winged_snail') {
        enemy.body.setAllowGravity(false);
        enemy.setData('noEdgeDetection', true);
        enemy.setData('flightBaseY', e.y);
        enemy.setData('flightPhaseMs', e.x % 2400);
        enemy.setVelocity(0, 0);
      } else if (e.type === 'wisp' || e.type === 'fireball') {
        // Floating enemies - no gravity, no edge detection
        enemy.body.setAllowGravity(false);
        enemy.setCollideWorldBounds(true).setBounce(0);
        enemy.setData('noEdgeDetection', true);
        if (e.type === 'wisp') {
          enemy.setData('speed', biomeSpeed + 60);
        } else {
          enemy.setVelocityX(-biomeSpeed - 20);
        }
      } else if (e.type === 'ghost') {
        enemy.body.setAllowGravity(false);
        enemy.setCollideWorldBounds(true).setBounce(0);
        enemy.setData('noEdgeDetection', true);
      } else if (e.type === 'ufo') {
        enemy.body.setAllowGravity(false);
        enemy.setCollideWorldBounds(true).setBounce(0);
        enemy.setData('noEdgeDetection', true);
      } else if (e.type === 'squid') {
        enemy.body.setAllowGravity(false);
        enemy.setCollideWorldBounds(true).setBounce(0);
        enemy.setData('noEdgeDetection', true);
      } else if (e.type === 'woodpecker') {
        enemy.body.setAllowGravity(false);
        enemy.setImmovable(true);
        enemy.setData('noEdgeDetection', true);
        enemy.setDepth(-5);

        let pipeCenterX = e.x;
        let pipeTopY = e.y;
        let hasPipe = false;

        for (const platform of level.platforms) {
          const typeStr = platform.type as string;
          if ((typeStr === 'pipe' || typeStr === 'pipe_top') &&
              Math.abs(e.x - platform.x) < platform.w / 2 + 10 &&
              Math.abs(e.y - platform.y) < 200) {
            pipeCenterX = platform.x;
            pipeTopY = platform.y - platform.h / 2;
            hasPipe = true;
            break;
          }
        }

        if (hasPipe) {
          enemy.setX(pipeCenterX);
          const hiddenY = pipeTopY + 35;
          const peekY = pipeTopY - 50;
          enemy.setY(hiddenY);
          enemy.setData('hiddenY', hiddenY);
          enemy.setData('peekY', peekY);
          enemy.setData('woodpeckerState', { phase: 'hidden', elapsedMs: e.x % 1400 });
          enemy.body.checkCollision.none = true;
        } else {
          enemy.destroy();
        }
      } else if (e.type === 'falling_stump') {
        enemy.body.setAllowGravity(false);
        enemy.setImmovable(true);
        enemy.setData('noEdgeDetection', true);
        enemy.setData('origX', e.x);
        enemy.setData('origY', e.y);
      } else if (e.type === 'owl') {
        enemy.body.setAllowGravity(false);
        enemy.setCollideWorldBounds(true).setBounce(0);
        enemy.setData('noEdgeDetection', true);
        enemy.setData('lastEggTime', 0);
      } else if (e.type === 'dart_acorn') {
        enemy.body.setAllowGravity(false);
        enemy.setVelocityX(-Math.round(biomeSpeed * 4)).setCollideWorldBounds(true);
        enemy.setData('noEdgeDetection', true);
      } else if (e.type === 'boss') {
        enemy.setVelocityX(-Math.round(biomeSpeed * 0.5)).setCollideWorldBounds(true).setBounce(0);
        enemy.setData('noEdgeDetection', true);
      } else {
        enemy.setVelocityX(-biomeSpeed).setCollideWorldBounds(true);
      }
    });
    
    if (level.springs) {
      level.springs.forEach(s => {
        const spring = this.springs.create(s.x, s.y + 10, 'spring');
        spring.refreshBody();
        const springBody = spring.body as Phaser.Physics.Arcade.StaticBody;
        springBody.setSize(28, 12);
        springBody.setOffset(2, -6);
      });
    }

    if (level.spikes) {
      level.spikes.forEach(sp => {
        const spike = this.spikes.create(sp.x, sp.y, 'spike');
        spike.refreshBody();
        (spike.body as Phaser.Physics.Arcade.StaticBody).setSize(24, 16, true);
      });
    }

    // Keep references to actual collision bodies, including moving platforms.
    this.walkSurfaces = [
      ...this.solidPlatforms.getChildren(), ...this.platforms.getChildren(), ...this.movingPlatforms.getChildren(),
    ] as typeof this.walkSurfaces;
    for (const platform of this.movingPlatforms.getChildren()) (platform as any).platformType = 'moving';

    // Rising lava/water: data-driven via level.rising (Phase 9)
    if (level.rising) {
      const isWater = level.rising.kind === 'water';
      const floor = this.platforms.create(level.width / 2, level.height + (isWater ? 200 : 150), isWater ? 'ground_water' : 'ground_lava');
      floor.setDisplaySize(level.width, isWater ? 400 : 300).refreshBody();
      // Flut hebt: solide, nicht tödlich (Spieler kann reiten). Lava tötet bei Kontakt.
      (floor as any).platformType = isWater ? 'water' : 'lava';
      floor.setData('risingLava', true);
      floor.setData('risingSpeed', level.rising.speed ?? 0.4);
    }
    
    // Level 90: Boss HP tracking + arena walls
    if (level.id === 90) {
      this.enemies.getChildren().forEach((e: any) => {
        const eType = e.getData('type') || e.texture?.key;
        if (eType === 'boss') { e.setData('hp', 3); this.bossHp += 3; }
      });
      // Arena walls (left, right, ceiling) to keep boss fight contained
      const wallThick = 32;
      const arenaH = 700;
      const walls: { x: number; y: number; w: number; h: number }[] = [
        { x: -wallThick / 2, y: arenaH / 2, w: wallThick, h: arenaH },
        { x: level.width + wallThick / 2, y: arenaH / 2, w: wallThick, h: arenaH },
        { x: level.width / 2, y: -wallThick / 2, w: level.width, h: wallThick },
      ];
      walls.forEach(w => {
        const wall = this.solidPlatforms.create(w.x, w.y, 'ground_castle');
        wall.setDisplaySize(w.w, w.h).refreshBody();
        (wall.body as Phaser.Physics.Arcade.StaticBody).checkCollision.down = false;
      });
    }
    
    // Correctly store and setup the goal
    this.goal = this.physics.add.sprite(level.goal.x, level.goal.y, 'flag').setImmovable(true);
    (this.goal.body as Phaser.Physics.Arcade.Body).allowGravity = false;
    this.coinGateOpen = false;
    if (level.coinGoal || level.timeGate || level.id === 90) {
      this.goal.setAlpha(0.4);
      // Keep overlap detection alive so a locked flag can explain its requirement.
    }
  }

  // Phase 9: checkpoints, keys/doors, cannons, multi-goal, zones (thin orchestrator)
  private spawnPhase9Entities(level: LevelData) {
    this.spawnCheckpoints(level);
    this.spawnKeysAndDoors(level);
    this.spawnCannons(level);
    this.spawnExtraGoals(level);
    this.spawnZoneMarkers(level);
  }

  private spawnCheckpoints(level: LevelData) {
    (level.checkpoints || []).forEach(cp => {
      const sprite = this.checkpointGroup.create(cp.x, cp.y, 'rest_lantern');
      sprite.setScale(0.6);
      sprite.setData('active', false);
    });
  }

  private spawnKeysAndDoors(level: LevelData) {
    this.totalKeys = (level.keys || []).length;
    (level.keys || []).forEach(k => {
      const key = this.keyGroup.create(k.x, k.y, 'grove_key');
      key.setScale(0.8);
    });

    (level.doors || []).forEach(d => {
      const door = this.solidPlatforms.create(d.x, d.y, this.terrainTextures.panel('ground_metal', d.w, d.h));
      door.setDisplaySize(d.w, d.h).refreshBody();
      door.setData('door', true);
      door.setTint(0x99bbff);
      this.doorSprites.push(door);
    });
    if (this.totalKeys === 0) this.openDoors();
  }

  private spawnCannons(level: LevelData) {
    (level.cannons || []).forEach(c => {
      const marker = this.add.rectangle(c.x, c.y, 26, 18, 0x444455).setStrokeStyle(2, 0x999999);
      marker.setDepth(4);
      this.time.addEvent({
        delay: c.intervalMs ?? 2500,
        loop: true,
        callback: () => {
          if (this.isDead || this.isTransitioning || this.isQuitting) return;
          // Spawn ahead of the muzzle and above the platform so the shot is not
          // destroyed by its own cannon's ground on the first physics step.
          const hazard = this.fallingHazards.create(c.x + c.dir * 30, c.y - 12, 'fireball');
          hazard.setVelocity(c.dir * (c.speed ?? 260), 0);
          hazard.setScale(0.7);
          (hazard.body as Phaser.Physics.Arcade.Body).setSize(11, 11, true);
          (hazard.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
          hazard.setData('type', 'cannon_shot');
        },
      });
    });
  }

  private spawnExtraGoals(level: LevelData) {
    (level.goals || []).forEach(g => {
      const extra = this.physics.add.sprite(g.x, g.y, 'flag').setImmovable(true);
      (extra.body as Phaser.Physics.Arcade.Body).allowGravity = false;
      extra.setTint(0xffd700);
      this.extraGoals.push(extra);
      this.physics.add.overlap(this.player, extra, () => this.reachGoal(g.points));
    });
  }

  private spawnZoneMarkers(level: LevelData) {
    // Wind zones: translucent markers so the area is readable
    (level.windZones || []).forEach(z => {
      this.add.rectangle(z.x + z.w / 2, z.y + z.h / 2, z.w, z.h, 0xffffff, 0.06).setDepth(-50);
    });
    // Water zones: translucent blue overlay
    (level.waterZones || []).forEach(z => {
      this.add.rectangle(z.x + z.w / 2, z.y + z.h / 2, z.w, z.h, 0x3388ff, 0.18).setDepth(-50);
    });
  }

  private openDoors() {
    this.doorSprites.forEach(door => {
      if (door.getData('open')) return;
      door.setData('open', true);
      this.tweens.add({ targets: door, alpha: 0.2, duration: 300 });
      this.time.delayedCall(300, () => { (door.body as Phaser.Physics.Arcade.StaticBody).enable = false; });
    });
  }

  private setupPlayer(level: LevelData) {
    let tex = 'player_idle';
    if (this.isPlayerFire) tex = 'player_fire_idle';
    else if (this.isPlayerBig) tex = 'player_big_idle';
    const start = this.respawnPoint ?? level.playerStart;
    const large = this.isPlayerBig || this.isPlayerFire;
    const bodyHeight = large ? 48 : 32;
    // Level and checkpoint coordinates use the small form's centre. Keep the
    // feet at the same height when carrying a larger form into a level.
    this.player = this.physics.add.sprite(start.x, start.y - (bodyHeight - 32) / 2, tex);
    this.player.setCollideWorldBounds(false);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(large ? 24 : 22, bodyHeight);
    body.updateFromGameObject();
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.centerOn(this.player.x, this.player.y);
  }

  private setupCollisions() {
    // Solid platforms: player walks on them + bricks break + hidden blocks reveal
    this.physics.add.collider(this.player, this.solidPlatforms, (p: any, b: any) => {
      const platType = (b as any).platformType || b.getData?.('platformType') || b.texture?.key;
      if (b.body?.touching?.down && p.body?.touching?.up) {
        this.earlyScenes?.hitBlock(b.x, b.y);
        this.worldScenes0105?.hitBlock(b.x, b.y);
        if (platType === 'hidden') {
          b.setTexture('question_used');
          b.platformType = 'question_used';
          b.setData('platformType', 'question_used');
          this.tweens.add({ targets: b, y: b.y - 10, duration: 100, yoyo: true });
          this.playBlockSound();
          this.addCoin();
          b.setVisible(true);
        }
        if ((platType === 'brick_secret' || platType === 'brick_multi') && b.body.blocked?.up === false) {
          if (platType === 'brick_secret') {
            b.platformType = 'brick';
            b.setData('platformType', 'brick');
            this.addCoin();
            this.tweens.add({ targets: b, y: b.y - 10, duration: 100, yoyo: true });
            this.playBlockSound();
          } else {
            const lastHit = b.getData('brickLastHit') || -Infinity;
            if (this.game.loop.time - lastHit > 300) {
              b.setData('brickLastHit', this.game.loop.time);
              this.addCoin();
              this.tweens.add({ targets: b, y: b.y - 10, duration: 100, yoyo: true });
              this.playBlockSound();
            }
          }
        }
        if (platType === 'brick' && b.body.blocked?.up === false) {
          const isBig = this.isPlayerBig || this.isPlayerFire;
          const loadBearing = this.currentLevelData ? isBrickLoadBearing(this.currentLevelData, { x: b.getData('sourcePlatformX') ?? b.x, y: b.getData('sourcePlatformY') ?? b.y, type: b.getData('sourcePlatformType') || platType }) : false;
          if (canBreakBrick(isBig, platType, loadBearing)) {
            b.destroy();
            for (let i = 0; i < 6; i++) {
              const debris = this.add.rectangle(b.x + Phaser.Math.Between(-10, 10), b.y, 4, 4, 0x8B4513);
              debris.setDepth(50);
              this.tweens.add({
                targets: debris,
                x: debris.x + Phaser.Math.Between(-60, 60),
                y: debris.y + Phaser.Math.Between(-80, -20),
                alpha: 0,
                angle: Phaser.Math.Between(-180, 180),
                duration: 300,
                onComplete: () => debris.destroy()
              });
            }
            this.score += 50;
            this.playBlockSound();
          } else {
            this.tweens.add({ targets: b, y: b.y - 6, duration: 120, yoyo: true, ease: 'Sine.easeInOut' });
            this.playBlockSound();
          }
        }
      }
    });
    // Floating platforms: player can land on top (lava kills)
    this.physics.add.collider(this.player, this.platforms, (p, plat) => { if ((plat as any).platformType === 'lava') this.die(); });
    
    // Enemies collide with ALL platforms and turn around
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.physics.add.collider(this.enemies, this.solidPlatforms, (e: any) => { 
        if (e.body?.blocked?.left || e.body?.blocked?.right) {
            e.setVelocityX(-e.body.velocity.x);
        }
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.physics.add.collider(this.enemies, this.platforms, (e: any) => {
        if (e.body?.blocked?.left || e.body?.blocked?.right) {
            e.setVelocityX(-e.body.velocity.x);
        }
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.physics.add.collider(this.enemies, this.movingPlatforms, (e: any) => {
        if (e.body?.blocked?.left || e.body?.blocked?.right) {
            e.setVelocityX(-e.body.velocity.x);
        }
    });
    
    // Floating platforms: player can land on top
    this.physics.add.collider(this.player, this.platforms);
    
    // Moving platforms: player can land on top
    this.physics.add.collider(this.player, this.movingPlatforms);
    const movePowerUp = (item: any) => {
      const type = item.getData('powerUpType');
      const motion = powerUpMotion(type);
      if (item.body.blocked.left || item.body.blocked.right) {
        const dir = -(item.getData('travelDir') || 1);
        item.setData('travelDir', dir);
        item.setVelocityX(dir * motion.vx);
      }
      if (type === 'star' && item.body.touching.down) item.setVelocityY(motion.launchY);
    };
    this.physics.add.collider(this.powerUps, this.solidPlatforms, movePowerUp as any);
    this.physics.add.collider(this.powerUps, this.platforms, movePowerUp as any);
    this.physics.add.collider(this.powerUps, this.movingPlatforms, movePowerUp as any);
    this.physics.add.collider(this.powerUps, this.questionBlocks, movePowerUp as any);
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.physics.add.collider(this.player, this.questionBlocks, (p: any, b: any) => { if (p.body?.touching?.up && b.body?.touching?.down) this.hitQuestionBlock(b); });
    this.physics.add.overlap(this.player, this.coins, (_p, c) => {
      const golden = !!(c as Phaser.GameObjects.Sprite).getData('golden');
      c.destroy();
      this.addCoin(golden);
    });
    
    // Enemy collision - use collider for proper physics response
    this.physics.add.collider(this.player, this.enemies, (p: any, e: any) => {
        const enemyType = e.getData('type') || e.texture?.key;
        const eState = e.getData('state') || 'walking';

        if (this.isDead || !e.body?.enable || e.getData('defeated')) return;
        const enemyTop = e.body.y;
        const fromAbove = p.body.velocity.y >= 0 && p.body.bottom <= enemyTop + 15
          && Math.abs(p.x - e.x) < e.displayWidth / 2 + 15;
        const contact = enemyContact(enemyType, eState, fromAbove, this.starProtectionMs > 0, this.isInvincible);
        if (contact === 'ignore') return;
        if (contact === 'star-kill') {
          this.starKillChain++;
          const starScore = 200 * Math.pow(2, Math.min(this.starKillChain, 4));
          this.score += starScore;
          this.killEnemy(e, starScore);
          return;
        }
        if (contact === 'damage') { this.playerHit(); return; }
        if (contact === 'dewing') {
          e.setData('type', 'snail').setData('noEdgeDetection', false).setData('state', 'walking');
          e.setTexture('snail_walk1');
          e.body.setAllowGravity(true);
          e.setVelocity(-DEFAULT_ENEMY_SPEED, 0);
          this.playStompSound();
          p.setVelocityY(-400);
          this.externalLaunchPending = true;
          this.score += 100;
          return;
        }
        if (contact === 'ignite') {
          this.igniteBomb(e);
          this.playStompSound();
          p.setVelocityY(-400);
          this.externalLaunchPending = true;
          this.score += 100;
          return;
        }
        if (contact === 'kick') {
          const kickDir = p.x < e.x ? 1 : -1;
          e.setVelocityX(kickDir * 400);
          e.setData('state', 'shell_moving');
          e.setData('noEdgeDetection', true);
          e.setBounce(1, 0);
          this.playStompSound();
          this.score += 500;
          if (fromAbove) {
            p.setVelocityY(-400);
            this.externalLaunchPending = true;
          }
          return;
        }
        if (enemyType === 'snail' || enemyType === 'crystal_beetle') {
          const feet = e.body.bottom;
          e.setData('state', 'shell_idle');
          e.setData('shellDir', e.body.velocity.x > 0 ? 1 : -1);
          e.setVelocity(0, 0).setBounce(0).setScale(1, 1).setTexture(enemyType === 'crystal_beetle' ? 'crystal_shell' : 'snail_shell');
          e.body.setSize(28, 16, false).setOffset(2, 18);
          // Reset the body at the new shell origin. Updating it in-place during
          // a collision also applies the offset again in Arcade's postUpdate.
          e.body.reset(e.x, feet - 17);
          e.setData('shellTimer', 4000);
          e.setData('noEdgeDetection', true);
        } else {
          this.killEnemy(e);
        }
        this.playStompSound();
        p.setVelocityY(-400);
        this.externalLaunchPending = true;
        this.score += contact === 'stop-shell' ? 100 : 500;
    }, () => !this.forms?.inForm && !this.earlySetpieces?.inRoom && !this.middleSetpieces?.inRoom && !this.lateSetpieces?.inRoom);
    
    this.physics.add.overlap(this.player, this.powerUps, (_p, pu) => this.collectPowerUp(pu as any));
    this.physics.add.overlap(this.player, this.goal, () => this.reachGoal()); // Use the goal variable

    // Phase 9: checkpoints and keys
    this.physics.add.overlap(this.player, this.checkpointGroup, (_p, cp: any) => {
      if (cp.getData('active')) return;
      cp.setData('active', true);
      cp.setTint(0xffff00);
      this.respawnPoint = { x: cp.x, y: cp.y - 40, route: this.routeMemory.checkpoint() };
      this.showScorePopup('Checkpoint!', cp.x, cp.y - 30);
    });
    this.physics.add.overlap(this.player, this.keyGroup, (_p, key: any) => {
      key.destroy();
      this.keysCollected++;
      this.playCoinSound();
      this.showScorePopup('Schlüssel!', key.x, key.y - 20);
      if (this.keysCollected >= this.totalKeys) {
        this.openDoors();
        if (this.audioContext) {
          this.time.delayedCall(100, () => this.playNote(587.33, 'triangle', 0.06, 0.15, 0));
          this.time.delayedCall(220, () => this.playNote(880, 'triangle', 0.08, 0.25, 0));
        }
      }
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.physics.add.overlap(this.fireballs, this.enemies, (f: any, e: any) => {
      const eType = e.getData('type') || e.texture?.key;
      if (e.getData('defeated') || !e.body?.enable) return;
      const effect = fireHitEffect(eType);
      if (effect === 'resist') { f.destroy(); this.playBlockSound(); return; }
      if (effect === 'ignite') { f.destroy(); this.igniteBomb(e); return; }
      if (eType === 'boss') {
        const hp = (e.getData('hp') || 3) - 1;
        e.setData('hp', hp);
        f.destroy();
        if (hp <= 0) this.killEnemy(e as any, 200);
        this.score += 200;
      } else {
        this.killEnemy(e as any); f.destroy(); this.score += 500;
      }
    });
    // Enemies pass through each other. Moving shells still defeat enemies on overlap.
    this.physics.add.overlap(this.enemies, this.enemies, (a: any, b: any) => {
      if (!a.body?.enable || !b.body?.enable || a.getData('defeated') || b.getData('defeated')) return;
      const sA = a.getData('state') || 'walking';
      const sB = b.getData('state') || 'walking';
      if (a.getData('type') === 'boss' || b.getData('type') === 'boss') return;
      if (sA === 'shell_moving' && sB !== 'shell_moving') { this.killEnemy(b); this.score += 500; }
      else if (sB === 'shell_moving' && sA !== 'shell_moving') { this.killEnemy(a); this.score += 500; }
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.physics.add.collider(this.fireballs, this.solidPlatforms, (f: any, _p: any) => { if (f.body?.blocked?.left || f.body?.blocked?.right) f.destroy(); });
    // Boss projectiles hit player and platforms
    this.physics.add.overlap(this.player, this.bossProjectiles, () => { if (!this.isDead && !this.isInvincible) this.playerHit(); });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.physics.add.collider(this.bossProjectiles, this.solidPlatforms, (f: any) => f.destroy());
    this.physics.add.collider(this.bossProjectiles, this.platforms, (f: any) => f.destroy());
    
    // Falling hazards hit player
    this.physics.add.overlap(this.player, this.fallingHazards, () => { if (!this.isDead && !this.isInvincible) this.playerHit(); });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.physics.add.collider(this.fallingHazards, this.solidPlatforms, (f: any) => f.destroy());
    this.physics.add.collider(this.fallingHazards, this.platforms, (f: any) => f.destroy());

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.physics.add.collider(this.player, this.springs, (p: any, s: any) => {
      if (p.body?.touching?.down && !this.isDead) {
        p.setVelocityY(SPRING_VELOCITY);
        this.externalLaunchPending = true;
        s.setScale(s.scaleX, 0.6);
        this.tweens.add({ targets: s, scaleY: 1, duration: 120, ease: 'Back.Out' });
        this.playJumpSound();
      }
    });

    this.physics.add.overlap(this.player, this.spikes, () => this.die());
  }

  private igniteBomb(enemy: Phaser.Physics.Arcade.Sprite): void {
    if (!enemy.active || enemy.getData('defeated') || enemy.getData('state') === 'fused') return;
    enemy.setData('state', 'fused').setData('fuseMs', BOMB_FUSE_MS).setData('noEdgeDetection', true);
    enemy.setVelocityX(0).setTexture('pinecone_lit');
    this.showScorePopup('!', enemy.x, enemy.y - 26);
  }

  private explodeBomb(enemy: Phaser.Physics.Arcade.Sprite): void {
    if (enemy.getData('defeated')) return;
    const x = enemy.x, y = enemy.y;
    enemy.setData('defeated', true);
    if (enemy.body) enemy.body.enable = false;
    const burst = this.add.circle(x, y, BOMB_BLAST_RADIUS, 0xffb84b, 0.35).setDepth(40);
    this.tweens.add({ targets: burst, alpha: 0, scale: 1.15, duration: 220, onComplete: () => burst.destroy() });
    if (isInBombBlast(x, y, this.player.x, this.player.y)) this.playerHit();
    for (const target of this.enemies.getChildren() as Phaser.Physics.Arcade.Sprite[]) {
      if (target === enemy || target.getData('defeated') || target.getData('type') === 'boss') continue;
      if (isInBombBlast(x, y, target.x, target.y)) {
        this.killEnemy(target);
        this.score += 500;
      }
    }
    this.playBlockSound();
    enemy.destroy();
  }

  private killEnemy(enemy: Phaser.GameObjects.Sprite, scoreAmount: number = 500) {
    if (enemy.getData('defeated')) return;
    enemy.setData('defeated', true);
    if (enemy.body) (enemy.body as Phaser.Physics.Arcade.Body).enable = false;
    const x = enemy.x;
    const y = enemy.y;
    
    this.tweens.add({
      targets: enemy,
      scaleX: 0,
      scaleY: 0,
      alpha: 0,
      angle: 180,
      duration: 200,
      ease: 'Power2',
      onComplete: () => { enemy.destroy(); }
    });
    
    const popup = this.add.text(x, y - 20, `+${scoreAmount}`, {
      fontSize: '20px',
      fontFamily: 'Fredoka, Trebuchet MS, sans-serif',
      color: '#38565a',
      stroke: '#fff9e9',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(100);
    
    this.tweens.add({
      targets: popup,
      y: y - 60,
      alpha: 0,
      duration: 800,
      ease: 'Power2',
      onComplete: () => { popup.destroy(); }
    });
  }

  private hitQuestionBlock(block: any) {
    if (block.isEmpty) return;
    block.isEmpty = true;
    block.setTexture('question_used');
    this.tweens.add({ targets: block, y: block.y - 10, duration: 100, yoyo: true });
    this.playBlockSound();
    const content = block.contents;
    if (content === 'coin') { this.addCoin(); }
    else if (content === 'oneup') {
      this.lives++;
      this.showScorePopup('+1 Leben', block.x, block.y - 30);
      if (this.audioContext) {
        this.time.delayedCall(80, () => this.playNote(659.25, 'square', 0.06, 0.15, 0));
        this.time.delayedCall(200, () => this.playNote(987.77, 'square', 0.08, 0.25, 0));
      }
    }
    else {
      const pu = this.powerUps.create(block.x, block.y - 8, content) as Phaser.Physics.Arcade.Sprite;
      pu.setData('powerUpType', content).setData('travelDir', 1);
      pu.body!.enable = false;
      pu.setDepth(3);
      const emergedY = block.y - 16 - pu.height / 2 - 2;
      this.tweens.add({ targets: pu, y: emergedY, duration: 260, ease: 'Sine.Out', onComplete: () => {
        if (!pu.active || !pu.body) return;
        const motion = powerUpMotion(content);
        const itemBody = pu.body as Phaser.Physics.Arcade.Body;
        itemBody.enable = true;
        itemBody.reset(pu.x, emergedY);
        itemBody.setAllowGravity(motion.gravity);
        pu.setVelocity(motion.vx, motion.launchY).setBounce(0);
      } });
      this.score += 200;
    }
  }

  private collectPowerUp(pu: any) {
    const type = pu.getData('powerUpType') || pu.type;
    pu.destroy();
    this.playPowerUpSound();
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (type === 'mushroom') {
      if (!this.isPlayerBig) { this.isPlayerBig = true; this.player.y -= 16; this.player.setTexture('player_big_idle'); body.setSize(24, 48); }
      else if (!this.storedItemType) { this.storedItemType = 'mushroom'; this.updateStoredItemHUD(); }
    } else if (type === 'flower') {
      const alreadyFire = this.isPlayerFire;
      if (!this.isPlayerBig) this.player.y -= 16; this.isPlayerBig = true; this.isPlayerFire = true; this.player.setTexture('player_fire_idle'); body.setSize(24, 48);
      if (alreadyFire && !this.storedItemType) { this.storedItemType = 'flower'; this.updateStoredItemHUD(); }
    } else if (type === 'star') { this.makeInvincible(5000, true); }
  }

  private updateStoredItemHUD() {
    if (this.storedItemIcon) this.storedItemIcon.destroy();
    if (this.storedItemType) {
      this.storedItemIcon = this.add.image(hudTextX('lives', isTouchDevice()) + 95, 51, this.storedItemType)
        .setDisplaySize(20, 20).setScrollFactor(0).setDepth(1000);
    }
  }

  private makeInvincible(duration: number, star = false) {
    if (star) { this.starProtectionMs = Math.max(this.starProtectionMs, duration); this.starKillChain = 0; }
    else this.hitProtectionMs = Math.max(this.hitProtectionMs, duration);
    this.isInvincible = true;
  }

  private updateProtection(delta: number) {
    const remaining = advanceProtection({ hitMs: this.hitProtectionMs, starMs: this.starProtectionMs }, delta);
    const starEnded = this.starProtectionMs > 0 && remaining.starMs === 0;
    this.hitProtectionMs = remaining.hitMs;
    this.starProtectionMs = remaining.starMs;
    this.isInvincible = remaining.hitMs > 0 || remaining.starMs > 0;
    this.player.setAlpha(remaining.hitMs > 0 && Math.floor(remaining.hitMs / 90) % 2 === 0 ? 0.45 : 1);
    if (remaining.starMs > 0) {
      const colors = [0xffdd55, 0x66ddff, 0xff88dd, 0x88ff88];
      this.player.setTint(colors[Math.floor(remaining.starMs / 100) % colors.length]);
    } else if (starEnded) this.player.clearTint();
  }

  private playerHit() {
    if (this.isInvincible || this.isDead || this.isTransitioning || this.forms?.inForm ||
        this.earlySetpieces?.inRoom || this.middleSetpieces?.inRoom || this.lateSetpieces?.inRoom) return;
    this.gardenEncounters?.markHit();
    this.forms?.leave(true);
    this.playHitSound();
    if (this.storedItemType) {
      const restoreType = this.storedItemType;
      this.storedItemType = null;
      if (this.storedItemIcon) { this.storedItemIcon.destroy(); this.storedItemIcon = null; }
      if (restoreType === 'mushroom' && !this.isPlayerBig) {
        this.isPlayerBig = true; this.player.y -= 16; this.player.setTexture('player_big_idle');
        (this.player.body as Phaser.Physics.Arcade.Body).setSize(24, 48);
        this.makeInvincible(2000); return;
      }
    }
    if (this.isPlayerFire) { this.isPlayerFire = false; this.player.setTexture('player_big_idle'); this.makeInvincible(2000); }
    else if (this.isPlayerBig) { this.isPlayerBig = false; this.player.setTexture('player_idle'); (this.player.body as Phaser.Physics.Arcade.Body).setSize(22, 32); this.makeInvincible(2000); }
    else this.die();
  }

  private die() {
    if (this.isDead || this.isTransitioning) return;
    this.gardenEncounters?.markHit();
    this.earlySetpieces?.leave(false);
    this.middleSetpieces?.leave();
    this.forms?.leave(false);
    this.isDead = true;
    this.isMusicPlaying = false;
    this.stopMusic();
    this.playDeathSound();
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.setAllowGravity(false);
    this.player.setTint(0xff0000);
    this.player.setScale(1, 0.8);
    this.player.setFlipY(true);
    this.cameras.main.stopFollow();
    body.checkCollision.none = true;
    this.physics.world.pause();
    this.tweens.add({
      targets: this.player,
      y: this.player.y - 150,
      alpha: 0,
      duration: 1200,
      ease: 'Power1',
      onComplete: () => {
        this.lives--;
        if (this.lives <= 0) this.scene.start('GameOver', { score: this.score, coins: this.coinCount, levelIndex: this.levelIndex });
        else this.restartLevel();
      },
    });
  }

  /** Single payout body for scene bonuses and discovery finds (+500 each). */
  private grantSceneBonus(countAsDiscovery = false) {
    if (this.isDead || this.isTransitioning) return;
    this.score += 500;
    this.showScorePopup('+500', this.player.x, this.player.y - 40);
    if (countAsDiscovery) this.discoveryAwardListener?.(500);
  }

  private awardDiscovery() {
    this.grantSceneBonus(true);
  }

  private setupTimer() { if (this.timerEvent) this.timerEvent.destroy(); this.timerEvent = this.time.addEvent({ delay: 1000, callback: () => { if (this.isDead) return; this.timeLeft--; if (this.timeLeft <= 0) this.die(); }, loop: true }); }

  private createUI() {
    const levelData = this.currentLevelData;
    const levelName = levelData?.name || `Level ${this.levelIndex + 1}`;

    const labelStyle = { resolution: 2, fontSize: '13px', fontFamily: 'Fredoka, Trebuchet MS, sans-serif', color: '#38565a', stroke: '#fff9e9', strokeThickness: 2 };
    const valueStyle = { resolution: 2, fontSize: '22px', fontFamily: 'Fredoka, Trebuchet MS, sans-serif', color: '#38565a', stroke: '#fff9e9', strokeThickness: 2 };
    const hudPanel = this.add.graphics().setScrollFactor(0).setDepth(999);
    const compact = isTouchDevice();
    drawHudCards(hudPanel, compact);
    const hudY = 20;
    const valY = hudY + 18;
    const scoreX = hudTextX('score', compact), coinX = hudTextX('coin', compact), worldX = hudTextX('world', compact);
    const timeX = hudTextX('time', compact), livesX = hudTextX('lives', compact);

    this.scoreText = this.add.text(scoreX, hudY, 'PUNKTE', labelStyle).setScrollFactor(0).setDepth(1000);
    this.coinText = this.add.text(coinX, hudY, 'PILZE', labelStyle).setScrollFactor(0).setDepth(1000);
    this.worldText = this.add.text(worldX, hudY, 'WELT', labelStyle).setScrollFactor(0).setDepth(1000);
    this.timerText = this.add.text(timeX, hudY, 'ZEIT', labelStyle).setScrollFactor(0).setDepth(1000);
    this.livesText = this.add.text(livesX, hudY, 'LEBEN', labelStyle).setScrollFactor(0).setDepth(1000);

    // Value texts that get updated
    this.scoreValText = this.add.text(scoreX, valY, '', valueStyle).setScrollFactor(0).setDepth(1000);
    this.basket = this.add.image(coinX + 95, 38, basketTexture(this.coinCount)).setScrollFactor(0).setDepth(1000);
    this.coinValText = this.add.text(coinX, valY, 'x' + String(this.coinCount).padStart(2, '0'), valueStyle).setScrollFactor(0).setDepth(1000);
    this.worldValText = this.add.text(worldX, valY, '', valueStyle).setScrollFactor(0).setDepth(1000);
    this.timerValText = this.add.text(timeX, valY, '', valueStyle).setScrollFactor(0).setDepth(1000);
    this.livesValText = this.add.text(livesX, valY, '', valueStyle).setScrollFactor(0).setDepth(1000);

    this.levelCard = this.add.graphics().setScrollFactor(0).setDepth(999);
    this.levelTitle = this.add.text(0, 0, levelName, {
      fontFamily: labelStyle.fontFamily, fontSize: '18px', color: '#264c50', resolution: 2,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(1000);

    if (!compact) {
      // ESC hint
      const controls = this.add.text(GAME_WIDTH - 20, GAME_HEIGHT - 14, '← → Laufen · Shift Sprint · ↑/Z Sprung · ↑/↓ Ranken, Z Absprung · X Zauber · Escape: Raum zurück / Menü', {
        fontSize: '12px',
        fontFamily: 'Fredoka, Trebuchet MS, sans-serif',
        color: '#38565a',
        stroke: '#fff9e9',
        strokeThickness: 1
      }).setOrigin(1, 1).setScrollFactor(0).setDepth(1000);
      hudPanel.fillStyle(0xfffcf0, 0.9).fillRoundedRect(GAME_WIDTH - 20 - controls.width - 10,
        GAME_HEIGHT - controls.height - 19, controls.width + 20, controls.height + 10, 8);
    }

    if (levelData?.coinGoal || levelData?.timeGate || levelData?.id === 90) {
      this.coinGateText = this.add.text(0, 0, '', {
        fontFamily: labelStyle.fontFamily, fontSize: compact ? '18px' : '16px', color: '#794211', resolution: 2,
      }).setOrigin(0.5).setScrollFactor(0).setDepth(1000);
      this.goalRequirementText = this.add.text(levelData.goal.x, levelData.goal.y - 90, '', {
        fontSize: '16px', fontFamily: 'Fredoka, Trebuchet MS, sans-serif', color: '#38565a',
        backgroundColor: '#fff4dc', padding: { x: 10, y: 7 }, align: 'center',
        wordWrap: { width: 260 },
      }).setOrigin(0.5, 1).setDepth(1000);
    }
  }

  /** Shared coin/time gate condition (updateCoinGate + reachGoal). */
  private goalUnlocked(): boolean {
    const level = this.currentLevelData;
    if (!level) return false;
    const bossHp = level.id === 90 ? this.remainingBossHp() : 0;
    const count = this.localTerraceGoal ? this.coinCount - this.entryCoins : this.coinCount;
    return goalConditionsMet(count, level.coinGoal, this.levelElapsed, level.timeGate, bossHp);
  }

  private remainingBossHp(): number {
    let hp = 0;
    for (const enemy of this.enemies.getChildren() as Phaser.Physics.Arcade.Sprite[]) {
      if (enemy.getData('type') === 'boss' && !enemy.getData('defeated')) hp += enemy.getData('hp') ?? 3;
    }
    return hp;
  }

  private updateCoinGate() {
    const level = this.currentLevelData;
    if (!level) return;
    const coinGoal = level.coinGoal;
    const timeGate = level.timeGate;
    if (!coinGoal && !timeGate && level.id !== 90) return;
    if (this.goalUnlocked()) {
      if (this.coinGateOpen) return;
      this.coinGateOpen = true;
      (this.goal.body as Phaser.Physics.Arcade.Body).enable = true;
      this.tweens.add({ targets: this.goal, alpha: 1, duration: 300 });
      this.tweens.add({ targets: this.goal, scaleX: 1.2, scaleY: 1.2, duration: 200, yoyo: true, ease: 'Sine.easeInOut' });
      const carried = level.id === 5 && !this.localTerraceGoal && this.entryCoins > 0;
      this.coinGateText?.setText(carried ? 'Haus offen! · Mitgebrachte Pilze zählen mit' : 'Haus offen!');
      this.goalRequirementText?.setText('Ziel frei!');
      this.goal.clearTint();
      if (this.audioContext) {
        this.playNote(523.25, 'triangle', 0.06, 0.15, 0);
        this.time.delayedCall(120, () => this.playNote(659.25, 'triangle', 0.06, 0.15, 0));
        this.time.delayedCall(240, () => this.playNote(783.99, 'triangle', 0.08, 0.25, 0));
      }
      return;
    }
    // A locked goal remains an overlap target; the completion guard owns the lock.
    (this.goal.body as Phaser.Physics.Arcade.Body).enable = true;
    this.goal.setAlpha(0.4);
    const hint = this.currentGoalHint();
    const terrace = level.id === 5 && coinGoal;
    const hud = terrace && this.localTerraceGoal
      ? `Auf den Terrassen ${this.coinCount - this.entryCoins} / ${coinGoal}`
      : terrace && this.entryCoins > 0
        ? `Im Korb ${this.coinCount} / ${coinGoal} · Mitgebrachte Pilze zählen mit`
        : hint;
    this.coinGateText?.setText(hud);
    this.goalRequirementText?.setText(hint);
  }

  private currentGoalHint(): string {
    const level = this.currentLevelData;
    if (!level) return '';
    const count = this.localTerraceGoal ? this.coinCount - this.entryCoins : this.coinCount;
    const hint = goalRequirementHint(count, level.coinGoal, this.levelElapsed, level.timeGate,
      level.id === 90 ? this.remainingBossHp() : 0);
    const terraceHint = this.earlyScenes?.hintAtFlag();
    return hint && terraceHint ? `${hint} · ${terraceHint}` : hint;
  }

  private showLockedGoalFeedback() {
    // Overlap callbacks run every physics step; use game time to avoid popup spam.
    if (this.moveAccum - this.lastLockedGoalNotice < 1500) return;
    this.lastLockedGoalNotice = this.moveAccum;
    const hint = this.currentGoalHint();
    this.showScorePopup(hint, this.player.x, this.player.y - 48);
  }

  private updateUI() {
    this.scoreValText.setText(this.score.toString().padStart(6, '0'));
    if (this.displayedCoinCount < this.coinCount) {
      this.displayedCoinCount++;
      this.coinValText.setText('x' + this.displayedCoinCount.toString().padStart(2, '0'));
    } else if (this.displayedCoinCount > this.coinCount) {
      this.displayedCoinCount = this.coinCount;
      this.coinValText.setText('x' + this.displayedCoinCount.toString().padStart(2, '0'));
    }
    const biomeIdx = Math.floor(this.levelIndex / 6);
    const levelInBiome = this.levelIndex % 6;
    this.worldValText.setText(`${biomeIdx + 1}-${levelInBiome + 1}`);
    const time = Math.max(0, this.timeLeft);
    this.timerValText.setText(time.toString().padStart(3, '0'));
    const color = timerColor(time);
    if (this.timerValText.style.color !== color) this.timerValText.setColor(color);
    this.livesValText.setText(String(this.lives));
    this.refreshLevelCard();
  }

  private refreshLevelCard() {
    const label = this.coinGateText?.text ?? '';
    if (this.lastGoalLabel === label) return;
    this.lastGoalLabel = label;
    drawLevelCard(this.levelCard, this.levelTitle, this.coinGateText, isTouchDevice(), this.coinGateOpen);
  }

  private showScorePopup(text: string, x: number, y: number) {
    const popup = this.add.text(x, y, text, {
      fontSize: '16px', fontFamily: 'Fredoka, Trebuchet MS, sans-serif', color: '#ffffff',
      stroke: '#000', strokeThickness: 3
    }).setOrigin(0.5).setDepth(1001);
    this.tweens.add({
      targets: popup,
      y: y - 40,
      alpha: 0,
      duration: 800,
      onComplete: () => popup.destroy(),
    });
  }

  private addCoin(golden = false) {
    this.coinCount++;
    this.score += 100;
    this.playCoinSound();
    this.updateCoinGate();
    this.basket.setTexture(basketTexture(this.coinCount)).setY(38);
    this.tweens.killTweensOf(this.basket);
    this.tweens.add({ targets: this.basket, y: 33, duration: 95, yoyo: true });
    const hero = this.player;
    const find = this.add.image(hero.x, hero.y - 30, `find_${golden ? 'golden' : this.currentBiome}0`)
      .setDepth(hero.depth + 1);
    this.tweens.add({
      targets: find, scale: 0.26, duration: 360, ease: 'Quad.easeIn',
      onUpdate: tween => {
        const t = tween.progress;
        const side = hero.flipX ? 1 : -1;
        find.x = hero.x + side * ((this.isPlayerBig ? 10 : 8.5) * t + 16 * Math.sin(Math.PI * t));
        find.y = hero.y - 30 + (this.isPlayerBig ? 39 : 42) * t * t;
      },
      onComplete: () => find.destroy(),
    });
    if (golden && !this.goldCollected) {
      this.goldCollected = true;
      this.lives++;
      this.showScorePopup('Goldpilz · +1 Leben', hero.x, hero.y - 40);
      this.playPowerUpSound();
    }
  }

  private findEntryPipe() {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const level = this.currentLevelData;
    return level?.pipeWarps?.find(w => {
      if (Math.abs(this.player.x - w.pipeX) > 24) return false;
      const lip = level.platforms.find(p => p.type === 'pipe_top' && Math.abs(p.x - w.pipeX) < 1 && Math.abs(p.y - w.pipeY) < 1);
      return !!lip && pipeEntryAligned(this.player.x, body.bottom, lip.x, lip.y - lip.h / 2, lip.w);
    });
  }

  private handlePipeEntry() {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const entryPipe = this.findEntryPipe();

    if (!entryPipe) return;

    this.isTransitioning = true;
    body.setVelocity(0, 0);
    body.setAllowGravity(false);

    this.tweens.add({
      targets: this.player,
      y: this.player.y + 40,
      alpha: 0,
      duration: 400,
      ease: 'Power2',
      onComplete: () => {
        body.setAllowGravity(true);
        this.cameras.main.fadeOut(300, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.restart({
            levelIndex: entryPipe.targetLevelIndex,
            score: this.score,
            lives: this.lives,
            coinCount: this.coinCount,
            isPlayerBig: this.isPlayerBig,
            isPlayerFire: this.isPlayerFire,
            levelId: 0,
          });
        });
      },
    });
  }

  private getGroundPlatform(): Phaser.GameObjects.GameObject | null {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (!body) return null;
    const feet = body.y + body.height;
    const left = body.x;
    const right = body.x + body.width;
    let found: any = null;
    const check = (p: any) => {
      if (found || !p.body || !p.body.enable) return;
      const pb = p.body;
      if (right > pb.x && left < pb.x + pb.width && Math.abs(feet - pb.y) <= 6) found = p;
    };
    this.solidPlatforms.getChildren().forEach(check);
    this.platforms.getChildren().forEach(check);
    return found;
  }

  private inRect(r: Rect, x: number, y: number): boolean {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  update(time: number, delta: number) {
    this.sprintTrail?.hide();
    const pad = this.touchPad;
    pad?.setRoomBackVisible(!!this.forms?.inForm || !!this.earlySetpieces?.inRoom ||
      !!this.middleSetpieces?.inRoom || !!this.gardenEncounters?.inChamber || !!this.lateSetpieces?.inRoom);
    // Read each short touch tap once and share it with every controller in this frame.
    const formTap = !!pad?.read('form');
    const jumpTap = !!pad?.read('jump');
    const down = this.cursors.down.isDown || formTap;
    const jumpInput = this.cursors.up.isDown || this.jumpKey.isDown || jumpTap;
    const roomInput = {
      left: this.cursors.left.isDown || !!pad?.down('left'),
      right: this.cursors.right.isDown || !!pad?.down('right'),
      jump: jumpInput,
    };
    if (this.lateSetpieces?.inRoom) {
      if (!this.lateSetpieces.interact(down)) this.lateSetpieces.update(delta, roomInput);
      return;
    }
    if (this.gardenEncounters?.inChamber) {
      this.gardenEncounters.update(delta, roomInput);
      return;
    }
    if (this.isDead || this.isTransitioning) return;
    this.updateProtection(delta);
    this.updateUI();
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const grounded = body.blocked.down || body.touching.down;
    // One ground lookup per frame (used by ice slip and conveyor belts below)
    const groundPlat = grounded ? this.getGroundPlatform() : null;
    const groundType = (groundPlat as any)?.platformType;

    // Remove last frame's conveyor offset before input handling (prevents compounding)
    if (this.lastBeltX) {
      body.velocity.x -= this.lastBeltX;
      this.lastBeltX = 0;
    }

    if (this.gardenEncounters?.update(delta, {
      ...roomInput,
    })) return;
    this.lateSetpieces?.update(delta, roomInput);
    if (this.lateSetpieces?.interact(down)) return;
    this.middleSetpieces?.update(delta, down);
    if (this.earlySetpieces?.interact(down)) return;
    if (this.forms?.interact(down)) return;
    const up = this.cursors.up.isDown || !!pad?.down('climbUp');
    const climbDown = this.cursors.down.isDown || !!pad?.down('climbDown');
    const jumpKey = this.jumpKey.isDown || jumpTap;
    const direction = this.cursors.left.isDown || pad?.down('left') ? -1
      : this.cursors.right.isDown || pad?.down('right') ? 1 : 0;
    if (direction !== 0) this.player.setFlipX(direction < 0);
    const surface = groundType === 'ice' ? 'ice' : 'normal';
    const sprinting = (this.sprintKeyboard?.isDown ?? this.runKey.isDown) || !!pad?.sprint;
    body.setVelocityX(stepHorizontalVelocity(
      body.velocity.x, direction, sprinting, grounded, surface, delta,
    ));
    this.sprintTrail?.update(this.player, body.velocity.x, sprinting && direction !== 0, time);

    const surfaceY = swimSurface(this.currentBiome === 'water', this.currentLevelData?.waterZones,
      body.center.x, body.center.y, body.halfHeight) ??
      this.forms?.waterSurface(body.center.x, body.center.y, body.halfHeight);
    const swimming = surfaceY !== undefined;
    const climb = this.classicElements?.handleClimbing({
      up, down: climbDown,
      jumpDown: jumpKey, horizontal: direction,
    }, swimming) ?? { climbing: false, launched: false };
    if (climb.launched) this.externalLaunchPending = true;
    const jumpDown = this.cursors.up.isDown || jumpKey;
    pad?.setContext(grounded && !!this.findEntryPipe(), !swimming && !!this.classicElements?.canUseVine(),
      !!(this.forms?.canInteract() || this.middleSetpieces?.canInteract() || this.earlySetpieces?.canInteract() || this.lateSetpieces?.canInteract()));
    // Pipe intent takes precedence over buffered jumping.
    const enteringPipe = grounded && (this.cursors.down.isDown || !!pad?.read('enter')) && !climb.climbing;
    if (enteringPipe) {
      this.handlePipeEntry();
      if (this.isTransitioning) return;
    }
    const surfacing = this.waterExit.step(surfaceY, body.center.y, body.velocity.y, jumpDown,
      grounded || body.blocked.up || body.touching.up || climb.climbing || this.externalLaunchPending, delta);
    if (surfacing) body.setVelocityY(Math.min(body.velocity.y, EXIT_VELOCITY));
    const jump = stepJump(this.jumpState, {
      grounded, jumpDown, velocityY: body.velocity.y, deltaMs: delta,
      suppressed: enteringPipe || swimming || climb.climbing, externalLaunch: this.externalLaunchPending || surfacing,
    });
    this.jumpState = jump.state;
    this.hillGuide?.update(body.center.x, body.bottom, grounded, jump.jumped, delta);
    this.externalLaunchPending = false;
    body.setVelocityY(jump.velocityY);
    if (jump.jumped || surfacing) this.playJumpSound();

    this.cameras.main.scrollX = constrainCameraX(
      this.cameras.main.scrollX, this.lastCameraX, this.currentLevelData?.cameraMode, this.currentLevelData?.coinGoal,
      !!(this.currentLevelData?.stageEvents?.length || this.currentLevelData?.keys?.length ||
        this.bloomTrail || this.middleWorldScenes || this.orchardApple ||
        this.worldScenes0105 || this.worldScenes0610 || this.worldScenes1115),
    );
    this.lastCameraX = this.cameras.main.scrollX;

    const playerSpeed = Math.abs(body.velocity.x);
    const prefix = this.isPlayerFire ? 'player_fire' : this.isPlayerBig ? 'player_big' : 'player';
    if (!grounded || jump.jumped) {
      this.player.setTexture(`${prefix}_${body.velocity.y > 80 ? 'fall' : 'jump'}`);
      this.player.setScale(1, 1);
    } else if (playerSpeed > 20) {
      this.animTime += delta;
      const strideTime = this.ANIM_SPEED * 300 / Math.max(150, playerSpeed);
      if (this.animTime >= strideTime) {
        this.animTime = 0;
        this.animFrame = (this.animFrame + 1) % 2;
      }
      this.player.setTexture(`${prefix}_walk${this.animFrame + 1}`);
      // Keep pixel silhouette and collision footprint stable through the stride.
      this.player.setScale(1, 1);
    } else {
      this.animFrame = 0;
      this.animTime = 0;
      this.player.setTexture(`${prefix}_idle`);
      this.player.setScale(1, 1);
    }

    // Conveyor belts (Phase 9): velocity offset — idle drift = belt speed, walking = run speed + belt
    const belt = groundPlat ? (groundPlat as any).getData?.('conveyor') : undefined;
    if (belt) {
      body.velocity.x += belt;
      this.lastBeltX = belt;
    }

    // Water retains its dedicated vertical controls.
    if (swimming) {
      body.setGravityY(-(this.physics.world.gravity.y - 600));
      if (jumpDown) body.setVelocityY(-250);
      if (Math.abs(body.velocity.x) > 0) body.setVelocityX(body.velocity.x * 0.95);
    } else {
      body.setGravityY(0);
    }
    this.forms?.motion(delta, jumpDown, grounded, jump.jumped, swimming);
    this.earlySetpieces?.update(delta, jumpDown, jump.jumped);
    if ((this.shootKey.isDown || this.spaceShoot.isDown || pad?.read('fire')) && this.isPlayerFire && time > this.lastFired) { this.shootFireball(); this.lastFired = time + 250; }
    
    // Keep every layer covering the viewport, even deep into the longest levels.
    // The texture scrolls inside a fixed rectangle rather than the rectangle leaving the screen.
    for (const tile of this.bgTiles) {
      const factor = tile.getData('parallax') as number;
      const ambient = (this.currentBiome === 'sky-clouds' || this.currentBiome === 'space-star')
        ? this.moveAccum * factor * 0.008 : 0;
      tile.tilePositionX = this.cameras.main.scrollX * factor + ambient;
      if (this.currentBiome === 'water' || this.currentBiome === 'beach-island') {
        tile.tilePositionY = this.moveAccum * factor * 0.016;
      }
    }

    // Rising lava / rising water (Phase 9: data-driven + chase clamp so it never traps the player)
    this.platforms.getChildren().forEach((p: any) => {
      if (p.getData?.('risingLava')) {
        const chaseFloor = this.player.y + 560;
        if (p.y > chaseFloor) {
          const speed = p.getData('risingSpeed') ?? 0.4;
          p.y -= Math.min(speed, p.y - chaseFloor);
          p.body.updateFromGameObject();
        }
      }
    });
    
    // Crumble platforms (Phase 9: data-driven for every level, was hardcoded to L72)
    const updateCrumble = (p: any) => {
      if (!p.getData?.('crumble') || p.getData('crumbled')) return;
      const onIt = p.body?.enable && p.body?.touching?.up && this.player.body?.blocked?.down;
      if (onIt) {
        const startTime = p.getData('crumbleStart') || 0;
        if (startTime === 0) p.setData('crumbleStart', time);
        if (time - startTime > 800) {
          p.setData('crumbled', true);
          this.tweens.add({ targets: p, alpha: 0, scaleY: 0, duration: 300, ease: 'Power2',
            onComplete: () => { p.body.enable = false; this.time.delayedCall(3000, () => {
              p.setAlpha(1); p.setScale(1); p.body.enable = true; p.setData('crumbleStart', 0); p.setData('crumbled', false);
            }); }
          });
        }
      } else {
        p.setData('crumbleStart', 0);
      }
    };
    this.platforms.getChildren().forEach(updateCrumble);
    this.solidPlatforms.getChildren().forEach(updateCrumble);
    
    this.earlyScenes?.update(delta);
    if (this.worldScenes0105) {
      const fountain = this.levelId === 18
        ? this.movingPlatforms.getChildren().find(p => Math.abs((p as Phaser.GameObjects.Sprite).x - 4470) < 1)
        : undefined;
      this.worldScenes0105.update(delta, this.keysCollected, (fountain?.body as Phaser.Physics.Arcade.Body | undefined)?.top);
    }
    this.worldScenes0610?.update(delta);
    this.worldScenes1115?.update(delta);
    this.mirrorBasin?.update(delta);
    this.clockCornice?.update(delta);
    this.antennaSweep?.update(delta);
    this.iceDirection?.update(delta);
    this.desertDirection?.update(delta);

    // Wind zones (Phase 9): deterministic alternating gust while inside the zone
    (this.currentLevelData?.windZones || []).forEach((z) => {
      if (!this.inRect(z, this.player.x, this.player.y)) return;
      if (this.earlyScenes && (this.levelId === 6 || this.levelId === 26)) {
        body.setVelocityX(body.velocity.x + this.earlyScenes.windVelocity(z));
        return;
      }
      let state = this.windZoneTimers.get(z);
      if (!state) {
        state = { last: 0, gusts: 0 };
        this.windZoneTimers.set(z, state);
      }
      if (time - state.last >= (z.intervalMs ?? 3000)) {
        state.last = time;
        const dir = state.gusts % 2 === 0 ? 1 : -1;
        state.gusts++;
        body.setVelocityX(body.velocity.x + dir * z.strength);
      }
    });

    // Zeit-Tor + Münz-Tor: keep goal locks in sync every frame
    this.levelElapsed = Math.max(0, this.totalTime - this.timeLeft);
    this.updateCoinGate();
    
    // Update moving platforms
    // Mover motion runs on accumulated game time (delta), NOT the wall-clock
    // `time` argument: TimeStep caps `delta` while its panic cooldown is active,
    // so physics runs in slow motion while wall time keeps advancing. Using
    // `time` here made platforms outrun physics on slow frames (frame-rate
    // dependent carries, unreachable landings). At a steady 60fps both bases are
    // identical, so tuned feel is unchanged.
    this.moveAccum += delta;
    const mt = this.moveAccum;
    this.bellGarden?.update(this.player.x, this.player.y, mt, delta);
    this.gardenMoments?.update(delta, this.fireballs.getChildren());
    this.gardenCostume?.update(this.isPlayerBig || this.isPlayerFire, !!this.forms?.inForm);
    const frame = Math.floor(mt / 160) % 4;
    if (frame !== this.findFrame) {
      this.findFrame = frame;
      this.coins.getChildren().forEach(child => {
        const find = child as Phaser.GameObjects.Sprite;
        find.setTexture(`find_${find.getData('golden') ? 'golden' : this.currentBiome}${frame}`);
      });
    }
    this.powerUps.getChildren().forEach((item: any) => {
      if (item.y > (this.currentLevelData?.height ?? GAME_HEIGHT) + 100) item.destroy();
    });
    let playerCarried = false;
    this.movingPlatforms.getChildren().forEach((mplat: any) => {
      const data = this.movingPlatformData.get(mplat);
      if (!data) return;

      const prevX = mplat.x;
      const prevY = mplat.y;
      const ridesPlatform = !playerCarried && !groundPlat &&
        standsOnMovingPlatform(body, mplat.body, grounded, body.velocity.y);

      if (data.moveType === 'horizontal') {
        mplat.x = data.startX + Math.sin(mt * 0.00002 * data.speed) * data.range;
      } else if (data.moveType === 'vertical') {
        mplat.y = data.startY + Math.sin(mt * 0.00002 * data.speed) * data.range;
      } else if (data.moveType === 'circular') {
        if (!data.angle) data.angle = 0;
        data.angle += data.speed * 0.0002 * (delta / 16.6667);
        mplat.x = data.startX + Math.cos(data.angle) * data.range;
        mplat.y = data.startY + Math.sin(data.angle) * data.range;
      }
      mplat.body.updateFromGameObject();

      const dx = mplat.x - prevX;
      const dy = mplat.y - prevY;

      if (ridesPlatform && (dx !== 0 || dy !== 0)) {
        playerCarried = true;
        // Position-based carry only. Never touch body.velocity here: overwriting it
        // stomps jump/walk input (player glued to movers) and dx*60 is frame-rate
        // dependent garbage. Bugfix: "figur bleibt auf der plattform kleben".
        this.player.setX(this.player.x + dx);
        this.player.setY(this.player.y + dy);
      }
    });
    
    // Probe live collider tops before the leading foot crosses an edge.
    const spans: GroundSpan[] = [];
    for (const surface of this.walkSurfaces) {
      const body = surface.body;
      if (!surface.visible || !surface.active || !body?.enable || body.checkCollision.none ||
          !body.checkCollision.up || !isWalkerSurface(surface.platformType)) continue;
      spans.push({ left: body.left, right: body.right, top: body.top });
    }
    for (const object of this.enemies.getChildren()) {
      const enemy = object as Phaser.Physics.Arcade.Sprite;
      const body = enemy.body as Phaser.Physics.Arcade.Body | undefined;
      if (!body?.enable || enemy.getData('noEdgeDetection') || enemy.getData('defeated')) continue;
      const vx = body.velocity.x;
      if (!vx) continue;
      if (!hasWalkerSupport(body, vx, delta, spans)) enemy.setVelocityX(-vx);
    }

    // Enemy AI behaviors (falling_stump, wisp, owl)
    const aiBiomeSpeed = BIOME_ENEMY_SPEED[this.currentBiome] ?? DEFAULT_ENEMY_SPEED;
    this.enemies.getChildren().forEach((enemy: any) => {
      if (!enemy.body || !enemy.body.enable || enemy.getData('defeated')) return;
      const eType = enemy.getData('type') || enemy.texture?.key;
      
      const eState = enemy.getData('state') || 'walking';
      if (['forest_imp', 'snail', 'hedgehog', 'robot', 'crab', 'winged_snail', 'crystal_beetle', 'pinecone'].includes(eType) && eState === 'walking') {
        const frame = Math.floor(mt / 140 + enemy.x / 200) % 2 + 1;
        const texture = `${eType}_walk${frame}`;
        if (this.textures.exists(texture)) enemy.setTexture(texture);
        if (enemy.body.velocity.x !== 0) enemy.setFlipX(enemy.body.velocity.x < 0);
      }
      if (eType === 'winged_snail') {
        enemy.setVelocity(0, 0);
        enemy.setY(enemy.getData('flightBaseY') + wingedSnailOffset(mt, enemy.getData('flightPhaseMs')));
        enemy.body.updateFromGameObject();
      } else if (eType === 'pinecone' && eState === 'fused') {
        const fuse = advanceBombFuse(enemy.getData('fuseMs') ?? BOMB_FUSE_MS, delta);
        enemy.setData('fuseMs', fuse.remainingMs);
        enemy.setTexture(fuse.lit ? 'pinecone_lit' : 'pinecone');
        enemy.setVelocityX(0);
        if (fuse.explode) this.explodeBomb(enemy);
      } else if (eType === 'woodpecker') {
        const near = Math.abs(this.player.x - enemy.x) < 64;
        const step = stepWoodpecker(enemy.getData('woodpeckerState') || { phase: 'hidden', elapsedMs: 0 }, delta, near);
        enemy.setData('woodpeckerState', step.state);
        const hiddenY = enemy.getData('hiddenY');
        const peekY = enemy.getData('peekY');
        enemy.setY(hiddenY + (peekY - hiddenY) * step.exposure);
        enemy.body.updateFromGameObject();
        enemy.body.checkCollision.none = step.exposure < 0.15;
        const texture = step.state.phase === 'open' && Math.floor(mt / 180) % 2 ? 'woodpecker_open' : 'woodpecker_closed';
        if (this.textures.exists(texture)) enemy.setTexture(texture);
      } else if (eType === 'falling_stump') {
        const isFalling = enemy.getData('isFalling');
        if (!isFalling) {
          const distX = Math.abs(this.player.x - enemy.x);
          const distY = this.player.y - enemy.y;
          if (distX < 80 && distY > 0 && distY < 600) {
            enemy.body.setAllowGravity(true);
            enemy.setImmovable(false);
            enemy.setData('isFalling', true);
          }
        } else if (enemy.body.blocked?.down && !enemy.getData('isReturning')) {
          enemy.setData('isReturning', true);
          const origY = enemy.getData('origY');
          const origX = enemy.getData('origX');
          enemy.body.setAllowGravity(false);
          enemy.setImmovable(true);
          enemy.body.velocity.y = 0;
          this.tweens.add({
            targets: enemy,
            y: origY,
            x: origX,
            duration: 2000,
            ease: 'Sine.easeIn',
            onComplete: () => { enemy.setData('isFalling', false); enemy.setData('isReturning', false); },
          });
        }
      } else if (eType === 'wisp') {
        const playerLeftOfWisp = this.player.x < enemy.x;
        const facingTowardWisp = playerLeftOfWisp !== this.player.flipX;
        const wispSpeed = enemy.getData('speed') || 140;
        if (this.textures.exists(facingTowardWisp ? 'wisp_shy' : 'wisp')) enemy.setTexture(facingTowardWisp ? 'wisp_shy' : 'wisp');
        enemy.setFlipX(this.player.x < enemy.x);
        if (facingTowardWisp) {
          enemy.setVelocityX(0);
          enemy.setVelocityY(0);
        } else {
          const dir = this.player.x > enemy.x ? 1 : -1;
          enemy.setVelocityX(dir * wispSpeed);
          const targetY = this.player.y - 80;
          enemy.setVelocityY(targetY > enemy.y ? 30 : -30);
        }
      } else if (eType === 'ghost') {
        const ghostDir = this.player.x > enemy.x ? 1 : -1;
        enemy.setVelocityX(ghostDir * (aiBiomeSpeed * 0.5));
        enemy.setVelocityY(Math.sin(mt * 0.003) * 40);
      } else if (eType === 'ufo') {
        const ufoDir = this.player.x > enemy.x ? 1 : -1;
        enemy.setVelocityX(ufoDir * (aiBiomeSpeed * 0.3));
        enemy.setVelocityY(Math.sin(mt * 0.002 + enemy.x) * 25);
      } else if (eType === 'squid') {
        const sDir = this.player.x > enemy.x ? 1 : -1;
        enemy.setVelocityX(sDir * (aiBiomeSpeed * 0.3));
        enemy.setVelocityY(Math.sin(mt * 0.004 + enemy.x) * 50);
      } else if (eType === 'owl') {
        const distX = this.player.x - enemy.x;
        if (Math.abs(distX) > 120) {
          enemy.setVelocityX(distX > 0 ? aiBiomeSpeed * 0.5 : -aiBiomeSpeed * 0.5);
        } else {
          enemy.setVelocityX(0);
        }
        const targetY = this.player.y - 280;
        enemy.setVelocityY(targetY > enemy.y ? 30 : -30);
        
        const lastEgg = enemy.getData('lastEggTime') || 0;
        if (time - lastEgg > 3000) {
          enemy.setData('lastEggTime', time);
          const egg = this.enemies.create(enemy.x, enemy.y + 20, 'hedgehog');
          egg.setData('type', 'hedgehog');
          egg.setData('noEdgeDetection', true);
          egg.setVelocity(0, 280);
          egg.setCollideWorldBounds(true).setBounce(0);
        }
      } else if (eType === 'boss') {
        const hp: number = enemy.getData('hp') || 3;
        if (hp <= 0) return;
        // The arena must stay winnable after losing fire power: replenish its flower blocks.
        const refillMs = (enemy.getData('flowerRefillMs') || 0) + delta;
        if (!this.isPlayerFire && refillMs >= 6000) {
          this.questionBlocks.getChildren().forEach((block: any) => {
            if (block.contents === 'flower' && block.isEmpty) {
              block.isEmpty = false;
              block.setTexture('question');
            }
          });
          enemy.setData('flowerRefillMs', 0);
        } else enemy.setData('flowerRefillMs', refillMs);
        const distX = this.player.x - enemy.x;
        const distY = this.player.y - enemy.y;
        if (Math.abs(distX) < GAME_WIDTH * 0.85) enemy.setVelocityX(distX > 0 ? 50 : -50);
        else enemy.setVelocityX(0);
        if (Math.abs(distX) < 500 && Math.abs(distY) < 300 && time - this.lastBossShot > 2000) {
          this.lastBossShot = time;
          const proj = this.bossProjectiles.create(enemy.x, enemy.y, 'fireball');
          proj.setData('bossProj', true);
          const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
          proj.setVelocity(Math.cos(angle) * 200, Math.sin(angle) * 200);
          proj.setScale(1.5);
          (proj.body as Phaser.Physics.Arcade.Body).setSize(24, 24, true);
        }
      }
      // Snail shell timer: re-awaken after 4s
      if ((eType === 'snail' || eType === 'crystal_beetle') && eState === 'shell_idle') {
        const timer = enemy.getData('shellTimer') || 0;
        if (timer > 0) {
          enemy.setData('shellTimer', timer - delta);
        } else {
          enemy.setData('state', 'walking');
          enemy.setScale(1, 1).setTexture(eType === 'crystal_beetle' ? 'crystal_beetle_walk1' : 'snail_walk1');
          enemy.body.setSize(28, 34, true);
          enemy.setData('noEdgeDetection', false);
          const shellDir = enemy.getData('shellDir') || -1;
          enemy.setVelocityX(shellDir * aiBiomeSpeed);
          enemy.setBounce(0);
        }
      }
    });
    
    // Move boss projectiles
    this.bossProjectiles.getChildren().forEach((proj: any) => {
      if (!proj.body) return;
      if (proj.y > 800 || proj.x < -100 || proj.x > 15000) proj.destroy();
    });
    
    // Cull falling hazards (incl. cannon shots) outside the level bounds
    const cullW = this.currentLevelData?.width ?? GAME_WIDTH;
    const cullH = this.currentLevelData?.height ?? GAME_HEIGHT;
    this.fallingHazards.getChildren().forEach((hz: any) => {
      if (!hz.body) return;
      if (hz.x < -200 || hz.x > cullW + 200 || hz.y > cullH + 200) hz.destroy();
    });
    
    // Biome finales: falling hazards (data-driven via level.fallingHazards)
    const hazardCfg = this.currentLevelData?.fallingHazards;
    if (hazardCfg && !(this.levelId === 24 && this.player.x < 3900)) {
      const intervalMs = hazardCfg.intervalMs ?? 2500;
      if (time - this.lastHazardSpawn > intervalMs) {
        this.lastHazardSpawn = time;
        const xOff = ((this.hazardCount++ * 137) % 600) - 300;
        const xPos = this.player.x + xOff;
        const spawn = (y = -50) => {
          const hazard = this.fallingHazards.create(xPos, y, 'fireball');
          hazard.setVelocityY(300);
          hazard.setScale(0.8);
          (hazard.body as Phaser.Physics.Arcade.Body).setSize(12.8, 12.8, true);
          hazard.setData('type', 'falling_hazard');
        };
        if (!this.earlyScenes?.queueHazard(xPos, spawn)) spawn();
      }
    }
    
    // Level 90: Boss HP bar
    if (this.levelId === 90) {
      const totalHp = this.remainingBossHp();
      if (!this.bossHpBar) {
        this.bossHpBar = this.add.graphics().setScrollFactor(0).setDepth(1001);
      }
      this.bossHpBar.clear();
      if (totalHp > 0) {
        const x = isTouchDevice() ? GAME_WIDTH / 2 : 810;
        const y = isTouchDevice() ? 125 : 81;
        const fill = 216 * totalHp / Math.max(1, this.bossHp);
        this.bossHpBar.fillStyle(0x493844).fillRoundedRect(x - 110, y, 220, 14, 7);
        this.bossHpBar.fillStyle(0xe65b66).fillRoundedRect(x - 108, y + 2, fill, 10, 5);
        this.bossHpBar.fillStyle(0xffffff, 0.35).fillRoundedRect(x - 105, y + 3, fill - 6, 3, 1.5);
      }
    }
    
    this.lateWonderScenes?.update(delta);
    this.lateDirection1112?.update(delta, this.keysCollected);
    this.lateDirection1314?.update(delta, time, this.windZoneTimers, this.keysCollected);
    this.lateDirection15?.update(delta);
    this.middleWorldScenes?.update(delta);
    this.middleDirection?.update(delta);
    this.risingBuoys?.update();
    this.middleMovingLandmarks?.update(delta);
    this.pearlDiveRoute?.update(delta);
    this.parcelRoute?.update(delta);
    this.sandstoneDrum?.update(delta);
    this.orchardApple?.update(delta);
    this.canopyFork?.update(delta);
    this.pistonHall?.update(delta);
    this.bloomTrail?.update(delta);
    this.seaDirection?.update(delta, this.keysCollected);
    this.classicElements?.update(delta);
    this.earlyMainMoments?.update(delta);
    if (this.earlyMainMoments?.hasResponded && !this.earlyMainRewarded) {
      this.earlyMainRewarded = true;
      this.score += 500;
      this.showScorePopup('+500', this.player.x, this.player.y - 40);
    }
    const routeBody = this.player.body as Phaser.Physics.Arcade.Body | null;
    if (routeBody?.enable) this.routeMemory.observe({
      x: routeBody.center.x, feet: routeBody.bottom,
      grounded: routeBody.blocked.down || routeBody.touching.down,
    });

    // Safety Threshold for death - player dies when falling out of level bounds
    const levelHeight = this.currentLevelData?.height || GAME_HEIGHT;
    if (this.player.y > levelHeight + 100) this.die();
  }

  quitToTitle(): void {
    if (this.isQuitting) return;
    this.isQuitting = true;
    this.isMusicPlaying = false;
    this.stopMusic();
    if (this.timerEvent) this.timerEvent.destroy();
    if (this.physics?.world) {
      this.physics.world.resume();
    }
    goToTitle(this.game, this);
  }

  handleEscape(): void {
    routeEscape(this.escapeRooms(), () => this.quitToTitle());
  }

  private returnFromRoom(): boolean {
    return returnFromEscapeRoom(this.escapeRooms());
  }

  private escapeRooms(): EscapeRoom[] {
    return [
      { active: !!this.lateSetpieces?.inRoom, returnToEntrance: () => this.lateSetpieces?.leaveRoom() },
      { active: !!this.gardenEncounters?.inChamber, returnToEntrance: () => this.gardenEncounters?.leaveChamber() },
      { active: !!this.middleSetpieces?.inRoom, returnToEntrance: () => this.middleSetpieces?.leave() },
      { active: !!this.earlySetpieces?.inRoom, returnToEntrance: () => this.earlySetpieces?.leave(true) },
      { active: !!this.forms?.inForm, returnToEntrance: () => this.forms?.leave(true) },
    ];
  }

  private onRestartKey = (): void => {
    if (this.gardenEncounters?.inChamber || this.lateSetpieces?.inRoom || this.isDead || this.isTransitioning || this.isQuitting) return;
    this.restartLevel();
  };

  private onNextKey = (): void => {
    if (this.gardenEncounters?.inChamber || this.lateSetpieces?.inRoom || this.isDead || this.isTransitioning || this.isQuitting) return;
    const next = nextCampaignLevel(this.levelIndex, getLevelCount());
    if (next === null) return this.quitToTitle();
    this.isTransitioning = true;
    this.startNextLevel(next, this.score);
  };

  shutdown(): void {
    this.hillGuide?.destroy();
    this.hillGuide = undefined;
    this.sprintKeyboard?.destroy();
    this.sprintKeyboard = undefined;
    this.sprintTrail?.destroy();
    this.sprintTrail = undefined;
    window.removeEventListener('resize', this.fitPhone);
    document.removeEventListener('fullscreenchange', this.fitPhone);
    if (this.touchPad && this.scale.height !== GAME_HEIGHT) this.scale.setGameSize(GAME_WIDTH, GAME_HEIGHT);
    this.touchPad?.destroy();
    this.touchPad = undefined;
    for (const { mask, graphics } of this.terrainMasks) { mask.destroy(); graphics.destroy(); }
    this.terrainMasks = [];
    this.forms?.destroy();
    this.forms = undefined;
    this.gardenMoments?.destroy();
    this.gardenMoments = undefined;
    this.gardenEncounters?.destroy();
    this.gardenEncounters = undefined;
    this.gardenCostume?.destroy();
    this.gardenCostume = undefined;
    this.earlySetpieces?.destroy();
    this.earlySetpieces = undefined;
    this.middleSetpieces?.destroy();
    this.middleSetpieces = undefined;
    this.lateSetpieces?.destroy();
    this.lateSetpieces = undefined;
    this.bellGarden?.destroy();
    this.bellGarden = undefined;
    this.earlyMainMoments?.destroy();
    this.earlyMainMoments = undefined;
    this.bloomTrail?.destroy();
    this.bloomTrail = undefined;
    this.classicElements?.destroy();
    this.iceDirection?.destroy();
    this.iceDirection = undefined;
    this.desertDirection?.destroy();
    this.desertDirection = undefined;
    this.seaDirection?.destroy();
    this.seaDirection = undefined;
    this.earlyScenes?.destroy();
    this.earlyScenes = undefined;
    this.worldScenes0105?.destroy();
    this.worldScenes0105 = undefined;
    this.worldScenes0610?.destroy();
    this.worldScenes0610 = undefined;
    this.worldScenes1115?.destroy();
    this.worldScenes1115 = undefined;
    this.mirrorBasin?.destroy();
    this.mirrorBasin = undefined;
    this.clockCornice?.destroy();
    this.clockCornice = undefined;
    this.antennaSweep?.destroy();
    this.antennaSweep = undefined;
    this.middleWorldScenes?.destroy();
    this.middleWorldScenes = undefined;
    this.middleDirection?.destroy();
    this.middleDirection = undefined;
    this.risingBuoys?.destroy();
    this.risingBuoys = undefined;
    this.middleMovingLandmarks?.destroy();
    this.middleMovingLandmarks = undefined;
    this.pearlDiveRoute?.destroy();
    this.pearlDiveRoute = undefined;
    this.parcelRoute?.destroy();
    this.parcelRoute = undefined;
    this.sandstoneDrum?.destroy();
    this.sandstoneDrum = undefined;
    this.lateWonderScenes?.destroy();
    this.lateWonderScenes = undefined;
    this.lateDirection1112?.destroy();
    this.lateDirection1112 = undefined;
    this.lateDirection1314?.destroy();
    this.lateDirection1314 = undefined;
    this.lateDirection15?.destroy();
    this.lateDirection15 = undefined;
    this.canopyFork?.destroy();
    this.canopyFork = undefined;
    this.pistonHall?.destroy();
    this.pistonHall = undefined;
    this.orchardApple?.destroy();
    this.orchardApple = undefined;
    this.stageEvents?.destroy();
    this.stageEvents = undefined;
    this.classicElements = undefined;
    this.isMusicPlaying = false;
    this.musicPlayer?.stop();
    this.musicPlayer = undefined;
    this.audioContext?.close().catch(() => {});
    this.audioContext = undefined;
    this.audioMaster = undefined;
    this.audioDelay = undefined;
    this.audioDelayFeedback = undefined;
    this.restartKey?.off('down', this.onRestartKey, this);
    this.nextKey?.off('down', this.onNextKey, this);
  }

  private restartLevel() {
    this.isMusicPlaying = false;
    this.stopMusic();
    this.scene.restart({
      levelIndex: this.levelIndex,
      lives: this.lives,
      score: this.score,
      coinCount: this.coinCount,
      entryCoins: this.entryCoins,
      isPlayerBig: this.isPlayerBig,
      isPlayerFire: this.isPlayerFire,
      goldCollected: this.goldCollected, respawn: this.respawnPoint,
    });
  }

  private startNextLevel(levelIndex: number, score: number) {
    this.isMusicPlaying = false;
    this.stopMusic();
    this.scene.restart({ levelIndex, lives: this.lives, score, coinCount: this.coinCount,
      isPlayerBig: this.isPlayerBig, isPlayerFire: this.isPlayerFire });
  }

  private nextLevel() {
    const timeBonus = Math.max(0, this.timeLeft);
    const nextIndex = nextCampaignLevel(this.levelIndex, getLevelCount());
    const score = this.score + 1000 + timeBonus;
    if (nextIndex === null) {
      this.scene.start('GameOver', { score, coins: this.coinCount, victory: true });
    } else {
      this.startNextLevel(nextIndex, score);
    }
  }

  private shootFireball() {
      const offsetX = this.player.flipX ? -20 : 20;
      const f = this.fireballs.create(this.player.x + offsetX, this.player.y, 'fireball');
      f.setVelocity(this.player.flipX ? -450 : 450, 200).setBounce(1, 0.8).setCircle(5, 3, 3);
  }

  private reachGoal(bonusPoints: number = 0) {
      if (this.isDead || this.isTransitioning || this.isQuitting) return;
      if (!this.goalUnlocked()) {
        this.showLockedGoalFeedback();
        return;
      }
      this.isTransitioning = true;
      const variant = this.routeMemory?.variant;
      const responded = this.worldScenes0105?.hasResponded || this.worldScenes0610?.hasResponded ||
        this.worldScenes1115?.hasResponded || this.lateDirection1112?.hasResponded ||
        this.lateDirection1314?.hasResponded || this.lateDirection15?.hasResponded ||
        this.lateWonderScenes?.hasResponded || this.earlyMainMoments?.hasResponded ||
        this.middleSetpieces?.hasResponded;
      const firstGardenPiece = !readCampaignProgress().completed.includes(this.levelIndex);
      const gardenRewards = this.gardenEncounters?.finish() ?? [];
      recordLevelCompletion(this.levelIndex, variant ?? (responded || this.gardenMoments?.hasResponded ? 'seen' : undefined));
      if (gardenRewards.length) {
        this.showScorePopup(gardenRewards.join(' · '), this.player.x, this.player.y - 100);
      }
      this.timerEvent.paused = true;
      this.playGoalSound();
      this.isMusicPlaying = false;
      this.stopMusic();
      this.score += bonusPoints;

      const body = this.player.body as Phaser.Physics.Arcade.Body;
      // Arcade keeps stepping even while scene update returns during the finish.
      // Detach only the player until restart; no slide target can put them below terrain.
      this.tweens.killTweensOf(this.player);
      body.setVelocity(0, 0);
      body.setAcceleration(0, 0);
      body.moves = false;
      body.enable = false;
      body.setAllowGravity(false);
      this.player.setFlipX(true);
      this.player.setScale(1, 1).setAlpha(1).clearTint();
      this.player.setTexture(this.isPlayerFire ? 'player_fire_idle' : this.isPlayerBig ? 'player_big_idle' : 'player_idle');

      // Score based on flagpole height
      const flagTop = this.goal.y - 25;
      const playerHeight = this.player.y;
      let poleScore = 100;
      if (playerHeight < flagTop + 16) poleScore = 5000;
      else if (playerHeight < flagTop + 32) poleScore = 2000;
      this.score += poleScore;
      this.showScorePopup('+' + poleScore, this.player.x, this.player.y - 40);

      const clearText = this.add.text(this.player.x, this.player.y - 60, 'LEVEL GESCHAFFT!', {
        fontSize: '24px', fontFamily: 'Fredoka, Trebuchet MS, sans-serif', color: '#fff4be',
        stroke: '#527e78', strokeThickness: 4
      }).setOrigin(0.5).setDepth(1001);
      this.tweens.add({ targets: clearText, y: clearText.y - 30, alpha: 0, duration: 1500, delay: 500 });

      showGoalPreview(this, this.levelIndex, getLevelCount(), firstGardenPiece);
      this.time.delayedCall(2000, () => this.nextLevel());
  }

  private startBgm() {
    if (this.isMusicPlaying) return;
    this.isMusicPlaying = true;

    const biome = this.currentLevelData?.biome || 'grasslands';

    try {
      // AudioChain wird nur einmal erzeugt und über startBgm-Aufrufe hinweg wiederverwendet
      if (!this.audioContext) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        this.audioContext = new AudioCtx();

        const ctx = this.audioContext;
        this.audioMaster = ctx.createGain();
        this.audioMaster.gain.setValueAtTime(0.6, ctx.currentTime);
        this.audioMaster.connect(ctx.destination);

        this.audioDelay = ctx.createDelay(0.5);
        this.audioDelay.delayTime.setValueAtTime(0.18, ctx.currentTime);
        this.audioDelayFeedback = ctx.createGain();
        this.audioDelayFeedback.gain.setValueAtTime(0.25, ctx.currentTime);
        this.audioDelay.connect(this.audioDelayFeedback);
        this.audioDelayFeedback.connect(this.audioDelay);
        this.audioDelay.connect(this.audioMaster);
      }

      if (this.audioContext.state === 'suspended') {
        this.audioContext.resume();
      }

      this.musicPlayer = new MusicPlayer(this.audioContext, this.audioMaster!);
      const song = (BIOME_MUSIC as Record<string, BiomeSong>)[biome] || BIOME_MUSIC['grasslands'];
      this.musicPlayer.start(song, biome);
    } catch (e) {}
  }

  private stopMusic() {
    if (this.musicPlayer) {
      this.musicPlayer.stop();
      this.musicPlayer = undefined;
    }
  }

  private playKick(volume: number) {
    if (!this.audioContext) return;
    const now = this.audioContext.currentTime;
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.08);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    const filter = this.audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, now);
    filter.frequency.exponentialRampToValueAtTime(100, now + 0.08);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.audioMaster!);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  private playNoiseHihat(volume: number, noiseBuffer: AudioBuffer) {
    if (!this.audioContext) return;
    const now = this.audioContext.currentTime;
    const source = this.audioContext.createBufferSource();
    source.buffer = noiseBuffer;
    const gain = this.audioContext.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    const filter = this.audioContext.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(5000, now);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.audioMaster!);
    source.start(now);
    source.stop(now + 0.04);
  }

  private playNote(freq: number, type: OscillatorType, volume: number, duration: number, pan: number = 0, filterFreq: number = 0) {
    if (!this.audioContext || !this.audioMaster || !this.audioDelay) return;
    const now = this.audioContext.currentTime;

    const osc1 = this.audioContext.createOscillator();
    const gain1 = this.audioContext.createGain();
    osc1.type = type;
    osc1.frequency.setValueAtTime(freq, now);

    const lfo = this.audioContext.createOscillator();
    const lfoGain = this.audioContext.createGain();
    lfo.frequency.setValueAtTime(5, now);
    lfoGain.gain.setValueAtTime(freq * 0.002, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfo.start(now);

    gain1.gain.setValueAtTime(0.0001, now);
    gain1.gain.linearRampToValueAtTime(volume, now + 0.005);
    gain1.gain.exponentialRampToValueAtTime(volume * 0.3, now + duration * 0.3);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const filter = this.audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    if (filterFreq > 0) {
      filter.frequency.setValueAtTime(filterFreq, now);
    } else {
      filter.frequency.setValueAtTime(freq * 4, now);
      filter.frequency.exponentialRampToValueAtTime(freq * 2, now + duration * 0.5);
    }

    const panner = this.audioContext.createStereoPanner();
    panner.pan.setValueAtTime(pan, now);

    osc1.connect(filter);
    filter.connect(gain1);
    gain1.connect(panner);
    panner.connect(this.audioMaster);
    if (duration > 0.1) {
      const wetGain = this.audioContext.createGain();
      wetGain.gain.setValueAtTime(0.08, now);
      wetGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      gain1.connect(wetGain);
      wetGain.connect(this.audioDelay);
    }

    const detuneFreq = freq * Math.pow(2, 7 / 1200);
    const osc2 = this.audioContext.createOscillator();
    const gain2 = this.audioContext.createGain();
    osc2.type = type;
    osc2.frequency.setValueAtTime(detuneFreq, now);
    gain2.gain.setValueAtTime(0.0001, now);
    gain2.gain.linearRampToValueAtTime(volume * 0.5, now + 0.005);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    const panner2 = this.audioContext.createStereoPanner();
    panner2.pan.setValueAtTime(pan - 0.1, now);
    osc2.connect(gain2);
    gain2.connect(panner2);
    panner2.connect(this.audioMaster);
    if (duration > 0.1) {
      const wetGain2 = this.audioContext.createGain();
      wetGain2.gain.setValueAtTime(0.06, now);
      wetGain2.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      gain2.connect(wetGain2);
      wetGain2.connect(this.audioDelay);
    }

    const osc3 = this.audioContext.createOscillator();
    const gain3 = this.audioContext.createGain();
    osc3.type = type;
    osc3.frequency.setValueAtTime(freq * 2, now);
    gain3.gain.setValueAtTime(0.0001, now);
    gain3.gain.linearRampToValueAtTime(volume * 0.35, now + 0.005);
    gain3.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    const panner3 = this.audioContext.createStereoPanner();
    panner3.pan.setValueAtTime(pan + 0.1, now);
    osc3.connect(gain3);
    gain3.connect(panner3);
    panner3.connect(this.audioMaster);

    osc1.start(now);
    osc1.stop(now + duration);
    osc2.start(now);
    osc2.stop(now + duration);
    osc3.start(now);
    osc3.stop(now + duration);
    lfo.stop(now + duration);
  }

  private playChord(freqs: number[], type: OscillatorType, volume: number, duration: number, pan: number = 0) {
    if (!this.audioContext || !this.audioMaster) return;
    const now = this.audioContext.currentTime;
    const spread = 2 / Math.max(freqs.length - 1, 1);
    for (let i = 0; i < freqs.length; i++) {
      const osc = this.audioContext.createOscillator();
      const gain = this.audioContext.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqs[i], now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.04);
      gain.gain.setValueAtTime(volume, now + duration * 0.6);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      const panner = this.audioContext.createStereoPanner();
      panner.pan.setValueAtTime(pan + (i * spread - 1), now);
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(this.audioMaster);
      osc.start(now);
      osc.stop(now + duration);
    }
  }

  private playJumpSound() {
    if (!this.audioContext || !this.audioMaster) return;
    const now = this.audioContext.currentTime;
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.08);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.audioMaster);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  private playCoinSound() {
    if (!this.audioContext || !this.audioMaster) return;
    const now = this.audioContext.currentTime;
    [784, 1175, 1480].forEach((freq, i) => {
      const osc = this.audioContext!.createOscillator();
      const gain = this.audioContext!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.07, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.12);
      osc.connect(gain);
      gain.connect(this.audioMaster!);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.15);
    });
  }

  private playStompSound() {
    if (!this.audioContext || !this.audioMaster) return;
    const now = this.audioContext.currentTime;
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(250, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.08);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.audioMaster);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  private playHitSound() {
    if (!this.audioContext || !this.audioMaster) return;
    const now = this.audioContext.currentTime;
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, now);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.audioMaster);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  private playBlockSound() {
    if (!this.audioContext || !this.audioMaster) return;
    const now = this.audioContext.currentTime;
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.setValueAtTime(350, now + 0.03);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.audioMaster);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  private playPowerUpSound() {
    if (!this.audioContext || !this.audioMaster) return;
    const now = this.audioContext.currentTime;
    [523, 659, 784, 1047].forEach((freq, i) => {
      const osc = this.audioContext!.createOscillator();
      const gain = this.audioContext!.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.06, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.16);
      osc.connect(gain);
      gain.connect(this.audioMaster!);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.16);
    });
  }

  private playDeathSound() {
    if (!this.audioContext || !this.audioMaster) return;
    const now = this.audioContext.currentTime;
    [600, 500, 400, 300, 200, 150].forEach((freq, i) => {
      const osc = this.audioContext!.createOscillator();
      const gain = this.audioContext!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      gain.gain.setValueAtTime(0.06, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 0.14);
      osc.connect(gain);
      gain.connect(this.audioMaster!);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.15);
    });
  }

  private playGoalSound() {
    if (!this.audioContext || !this.audioMaster) return;
    playGoalFanfare(this.audioContext, this.audioMaster, BIOME_MUSIC[this.currentLevelData?.biome ?? 'grasslands']);
  }
}
