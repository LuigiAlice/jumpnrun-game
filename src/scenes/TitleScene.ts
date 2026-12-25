import { diaryButton, showDiary } from '../progress/DiaryView';
import { GardenView } from '../progress/GardenView';
import { FUNGI } from '../art/forestFinds';
import Phaser from 'phaser';
import { MusicPlayer } from '../audio/musicPlayer';
import { BIOME_MUSIC } from '../audio/biomeMusic';
import { isTouchDevice } from '../input/touchControls';
import { type Biome } from '../data/levels/index';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';
import { startGameFromTitle } from '../sceneNav';
import {
    CAMPAIGN_LEVELS, CAMPAIGN_WORLDS, LEVELS_PER_WORLD, levelNumber, readCampaignProgress,
    type AlbumVariant, type CampaignProgress,
} from '../progress/campaignProgress';
import { albumCaption, albumVariants, drawAlbumArt, drawWorldPanorama } from '../progress/albumArt';
import { gardenPiece } from '../progress/garden';
import { addGardenPieceImage, gardenPieceDataUrl } from '../progress/gardenArt';

interface BiomeButton {
    button: Phaser.GameObjects.Container;
    biomeIndex: number;
    biomeName: string;
}

interface LevelButton {
    button: Phaser.GameObjects.Container;
    levelIndex: number;
    biomeIndex: number;
    levelInBiome: number;
}

export class TitleScene extends Phaser.Scene {
    private audioContext?: AudioContext;
    private musicPlayer?: MusicPlayer;
    private musicGain?: GainNode;
    
    private biomeButtons: BiomeButton[] = [];
    private levelButtons: LevelButton[] = [];
    private selectedBiome: number = 0;
    private selectedLevel: number = 0;
    private startButton!: Phaser.GameObjects.Container;
    private findPreview!: Phaser.GameObjects.Image;
    private findName!: Phaser.GameObjects.Text;
    private levelLabel!: Phaser.GameObjects.Text;
    private levelGrid!: Phaser.GameObjects.Container;
    private backgroundImage!: Phaser.GameObjects.Image;
    private backgroundLayers: Phaser.GameObjects.Image[] = [];
    private garden?: GardenView;
    private progress!: CampaignProgress;
    private diaryGate!: HTMLButtonElement;
    private diary?: HTMLDialogElement;
    private albumBanner?: Phaser.GameObjects.Graphics;
    private variantButton?: Phaser.GameObjects.Text;
    private lastAlbumArt?: Phaser.GameObjects.Graphics;
    private readonly variantCursor = new Map<number, number>();
    private readonly thumbnailUrls = new Map<string, string>();
    private readonly BIOME_LABELS = [
        'Blumenwiese', 'Sonnendünen', 'Korallenmeer', 'Schneeflocken', 'Wolkenland',
        'Zauberwald', 'Blütendorf', 'Muschelstrand', 'Spielzeugwerk', 'Glutgarten',
        'Spukschloss', 'Moostempel', 'Wolkenkluft', 'Sternenreich', 'Königsburg',
    ];
    
    private readonly BIOME_NAMES: Biome[] = [
        'grasslands', 'desert', 'water', 'ice-snow', 'sky-clouds',
        'forest', 'village', 'beach-island', 'factory', 'volcano-lava',
        'haunted-mansion', 'ruins', 'canyon-base', 'space-star', 'castle-final'
    ];

    private readonly BIOME_BG_NAMES = [
        'grasslands', 'desert', 'water', 'ice', 'sky',
        'forest', 'village', 'beach', 'factory', 'volcano',
        'haunted', 'ruins', 'canyon', 'space', 'castle'
    ];
    
    private readonly BIOME_COLORS = [
        '#2ecc71', '#f39c12', '#3498db', '#ecf0f1', '#87ceeb',
        '#27ae60', '#8b4513', '#f1c40f', '#7f8c8d', '#e74c3c',
        '#9b59b6', '#d35400', '#c0392b', '#1a1a2e', '#34495e'
    ];

    constructor() {
        super({ key: 'Title' });
    }

    create() {
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.stopMusic, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.closeGarden());
        const centerX = GAME_WIDTH / 2;

        // Reset arrays — bei Scene-Restart (z.B. ESC→Titel) sind sonst alte,
        // zerstörte Game-Objekte enthalten, was zu Fehlern führt.
        this.biomeButtons = [];
        this.levelButtons = [];
        this.diaryGate = diaryButton();
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.diary?.close();
            this.diary?.remove();
            this.diary = undefined;
            this.diaryGate.remove();
        });
        this.albumBanner = undefined;
        this.variantButton = undefined;
        this.lastAlbumArt = undefined;
        this.selectedBiome = 0;
        this.selectedLevel = 0;
        this.progress = readCampaignProgress();
        this.thumbnailUrls.clear();
        this.variantCursor.clear();
        const initialIndex = this.progress.resumeIndex ?? this.progress.lastCompletedIndex ?? 0;
        const initialBiome = Math.floor(initialIndex / LEVELS_PER_WORLD);
        const initialLevel = initialIndex % LEVELS_PER_WORLD;

        this.backgroundImage = this.add.image(centerX, GAME_HEIGHT / 2, 'bg_grasslands_0');
        this.backgroundLayers = [];
        const layerY = [320, 360, 400, 440, 480, 520];
        for (let i = 1; i < 7; i++) this.backgroundLayers.push(this.add.image(centerX, layerY[i - 1], `bg_grasslands_${i}`));
        if (isTouchDevice()) {
            this.selectBiome(initialBiome);
            this.selectLevel(initialLevel);
            this.createTouchMenu();
            return;
        }
        const keyboard = this.input.keyboard;
        keyboard?.on('keydown', this.handleTitleKey, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => keyboard?.off('keydown', this.handleTitleKey, this));
        const card = this.add.graphics();
        for (const x of [126, 1074]) {
            card.fillStyle(0x387663, 0.3).fillEllipse(x, 512, 172, 28);
        }
        this.add.image(126, 512, 'title_milli').setOrigin(0.5, 1);
        this.add.image(185, 494, 'wildflower').setScale(1.7);
        this.add.image(1074, 478, 'basket_5').setScale(2.4);
        this.findPreview = this.add.image(1074, 370, 'find_grasslands0').setScale(3);
        this.tweens.add({ targets: this.findPreview, y: 356, duration: 1050, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.findName = this.add.text(1074, 548, '', {
            fontFamily: 'Trebuchet MS, sans-serif', fontSize: '19px', color: '#264c49', stroke: '#fff9e9', strokeThickness: 5,
        }).setOrigin(0.5);
        this.add.image(380, 775, 'find_golden0');
        this.add.text(404, 775, 'Goldpilz sammeln für ein Extraleben', {
            fontFamily: 'Trebuchet MS, sans-serif', fontSize: '16px', color: '#38565a', stroke: '#fff9e9', strokeThickness: 4,
        }).setOrigin(0, 0.5);
        card.fillStyle(0x355568, 0.12).fillRoundedRect(252, 254, 696, 368, 28);
        card.fillStyle(0xfffcf0, 0.93).fillRoundedRect(252, 248, 696, 368, 28);
        card.lineStyle(2, 0xffffff, 0.95).strokeRoundedRect(252, 248, 696, 368, 28);
        card.lineStyle(2, 0xb9cbbb, 0.55).lineBetween(centerX, 315, centerX, 527);
        this.diaryGate.className = 'desktop-diary';
        this.diaryGate.setAttribute('aria-keyshortcuts', 'T');
        this.diaryGate.onclick = () => this.openDiary();
        document.body.append(this.diaryGate);
        const alignBook = () => {
            const scale = this.scale.displaySize.width / GAME_WIDTH;
            this.diaryGate.style.transform = `translate(-50%, -50%) scale(${scale}) translateY(-145px)`;
        };
        alignBook();
        this.scale.on('resize', alignBook);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off('resize', alignBook));
        this.albumBanner = this.add.graphics().setPosition(285, 281).setVisible(false);

        this.add.text(centerX, 60, 'Milli und das Zauberkörbchen', {
            fontSize: '48px',
            fontFamily: 'Fredoka, Trebuchet MS, sans-serif',
            color: '#fff4be',
            stroke: '#527e78',
            strokeThickness: 5,
            shadow: { offsetX: 0, offsetY: 5, color: '#7ea88d', blur: 0, fill: true }
        }).setOrigin(0.5);

        // Biome tabs
        this.createBiomeTabs();

        // Level grid
        this.createLevelGrid();

        // Start button
        this.createStartButton();
        this.createVariantButton();
        this.createContinueButton();
        this.createLastCompletedButton();
        this.createGardenGate();
        this.input.keyboard?.on('keydown-G', this.openGarden, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard?.off('keydown-G', this.openGarden, this));

        // Control help
        this.add.text(centerX, 739, '←/→ Level · ↑/↓ Welt · Enter Start · T Tagebuch · G Zaubergarten\nIm Spiel: Shift Sprint · ↑/Z Sprung · X/Space Zauber', {
            fontSize: '14px',
            color: '#38565a',
            stroke: '#fff9e9',
            strokeThickness: 4
        }).setOrigin(0.5);
        
        this.selectBiome(initialBiome);
        this.selectLevel(initialLevel);
    }
    
    private openDiary(refreshTouch?: () => void) {
        if (this.diary || this.garden) return;
        this.input.enabled = false;
        this.diary = showDiary(this.progress, this.BIOME_LABELS, this.selectedBiome,
            index => this.thumbnail(index), index => this.currentVariant(index), index => {
                this.diary?.close();
                this.diary?.remove();
                this.diary = undefined;
                this.input.enabled = true;
                if (index === undefined) {
                    if (refreshTouch) this.diaryGate.focus();
                    return;
                }
                this.openAlbumLevel(index);
                refreshTouch?.();
                if (refreshTouch) {
                    document.querySelector<HTMLButtonElement>(`#touch-menu [data-level="${this.selectedLevel + 1}"]`)?.focus();
                } else {
                    this.game.canvas.focus();
                }
            });
    }

    private openGarden() {
        if (this.garden || this.diary) return;
        this.diaryGate.inert = true;
        this.stopMusic();
        this.input.enabled = false;
        this.garden = new GardenView(this.progress, this.BIOME_LABELS, this.BIOME_NAMES,
            () => this.closeGarden(), index => this.launchLevel(index));
    }

    private closeGarden() {
        this.garden?.destroy();
        this.garden = undefined;
        this.diaryGate.inert = false;
        this.input.enabled = true;
    }

    private createGardenGate() {
        const index = this.progress.lastCompletedIndex;
        const piece = index === null ? undefined : gardenPiece(index);
        const gate = this.add.container(242, 657);
        const background = this.add.graphics()
            .fillStyle(0x527e78, 0.18).fillRoundedRect(-142, -31, 284, 62, 16)
            .fillStyle(0x216956, 1).fillRoundedRect(-142, -35, 284, 62, 16)
            .lineStyle(2, 0xb9e8d2, 0.9).strokeRoundedRect(-142, -35, 284, 62, 16);
        const title = this.add.text(-74, -14, 'Zaubergarten [G]', {
            fontFamily: 'Fredoka, Trebuchet MS, sans-serif', fontSize: '18px', color: '#ffffff',
        }).setOrigin(0, 0.5);
        const name = this.add.text(-74, 10, piece
            ? `${piece.name} · ${this.progress.completed.length}/${CAMPAIGN_LEVELS}`
            : `Noch kein Stück · ${this.progress.completed.length}/${CAMPAIGN_LEVELS}`, {
            fontFamily: 'Trebuchet MS, sans-serif', fontSize: '13px', color: '#e5f7df',
        }).setOrigin(0, 0.5);
        gate.add([background, title, name]);
        if (index !== null) {
            addGardenPieceImage(this, index, -105, -4, 45, 42, image => {
                image.setPosition(-105, -4);
                gate.add(image);
            });
        }
        gate.setSize(284, 62).setInteractive({ useHandCursor: true });
        gate.on('pointerdown', () => this.openGarden());
    }

    private handleTitleKey(event: KeyboardEvent) {
        if (this.garden || this.diary) return;
        if (event.key.toLowerCase() === 't' && !event.ctrlKey && !event.metaKey && !event.altKey) {
            if (!event.repeat) this.openDiary();
            return;
        }
        if (event.target === this.diaryGate && event.key === 'Enter') return;
        if (event.key.startsWith('Arrow')) this.game.canvas.focus();
        if (event.key === 'ArrowLeft') {
            event.preventDefault();
            this.selectLevel((this.selectedLevel + LEVELS_PER_WORLD - 1) % LEVELS_PER_WORLD);
            this.startMusic();
        } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            this.selectLevel((this.selectedLevel + 1) % LEVELS_PER_WORLD);
            this.startMusic();
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            this.selectBiome((this.selectedBiome + CAMPAIGN_WORLDS - 1) % CAMPAIGN_WORLDS);
            this.startMusic();
        } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            this.selectBiome((this.selectedBiome + 1) % CAMPAIGN_WORLDS);
            this.startMusic();
        } else if (event.key === 'Enter') {
            if (event.repeat) return;
            event.preventDefault();
            this.launchSelectedLevel();
        }
    }

    private createTouchMenu() {
        const menu = document.createElement('section');
        menu.id = 'touch-menu';
        menu.setAttribute('aria-label', 'Levelauswahl');
        menu.innerHTML = `
          <img class="milli" alt="" src="${this.textures.getBase64('title_milli')}">
          <h1>Milli und das Zauberkörbchen</h1>
          <div class="selection">
            <div class="album-title">
              <button id="garden-gate"><img alt=""><span><b>Zaubergarten</b><small></small></span></button>
              <button id="last-completed" hidden><img alt=""><span></span></button>
            </div>
            <div class="album-panorama" hidden><img alt="Vollständiges Weltbild"></div>
            <div class="worlds">
              <button id="prev-world" aria-label="Vorherige Welt">‹</button>
              <select id="world-select" aria-label="Welt"></select>
              <button id="next-world" aria-label="Nächste Welt">›</button>
            </div>
            <div class="levels" role="group" aria-label="Level"></div>
            <div class="album-caption" aria-live="polite"></div>
            <button id="album-variant" hidden></button>
            <button id="start-level"></button>
            <button id="continue-level" hidden></button>
            <div class="find-hint"></div>
          </div>`;
        menu.querySelector('.album-title')!.prepend(this.diaryGate);
        this.diaryGate.onclick = () => this.openDiary(refresh);
        menu.querySelector<HTMLButtonElement>('#garden-gate')!.onclick = () => this.openGarden();
        const select = menu.querySelector('select')!;
        this.BIOME_LABELS.forEach((name, i) => select.add(new Option(`Welt ${i + 1} · ${name}`, String(i))));
        const start = menu.querySelector<HTMLButtonElement>('#start-level')!;
        const resume = menu.querySelector<HTMLButtonElement>('#continue-level')!;
        const variantButton = menu.querySelector<HTMLButtonElement>('#album-variant')!;
        const lastButton = menu.querySelector<HTMLButtonElement>('#last-completed')!;
        const gardenGate = menu.querySelector<HTMLButtonElement>('#garden-gate')!;
        const levels = menu.querySelector('.levels')!;
        const refresh = () => {
            select.selectedIndex = this.selectedBiome;
            const first = this.selectedBiome * LEVELS_PER_WORLD;
            const finished = this.progress.completed.filter(i => i >= first && i < first + LEVELS_PER_WORLD).length;
            const gardenIndex = this.progress.lastCompletedIndex;
            const gardenItem = gardenIndex === null ? undefined : gardenPiece(gardenIndex);
            const gardenImage = gardenGate.querySelector('img')!;
            gardenImage.hidden = gardenIndex === null;
            if (gardenIndex !== null) gardenImage.src = gardenPieceDataUrl(gardenIndex);
            gardenGate.querySelector('small')!.textContent = gardenItem?.name ??
                `Noch kein Stück · ${this.progress.completed.length}/${CAMPAIGN_LEVELS}`;
            gardenGate.setAttribute('aria-label', gardenItem
                ? `Zaubergarten · ${gardenItem.name} · ${this.progress.completed.length} von ${CAMPAIGN_LEVELS} Stücken`
                : `Zaubergarten · ${this.progress.completed.length} von ${CAMPAIGN_LEVELS} Stücken`);
            const last = this.progress.lastCompletedIndex;
            lastButton.hidden = last === null;
            if (last !== null) {
                lastButton.querySelector('img')!.src = this.thumbnail(last);
                lastButton.querySelector('span')!.textContent = `Zuletzt · ${levelNumber(last)}`;
            }
            const panorama = menu.querySelector<HTMLElement>('.album-panorama')!;
            panorama.hidden = finished !== LEVELS_PER_WORLD;
            if (finished === LEVELS_PER_WORLD) {
                panorama.querySelector('img')!.src = this.panoramaThumbnail(this.selectedBiome);
            }
            menu.querySelector('.find-hint')!.textContent =
                `${FUNGI[this.BIOME_NAMES[this.selectedBiome]][0]} sammeln · Goldpilz gibt ein Extraleben`;
            Array.from(levels.children).forEach((element, i) => {
                const button = element as HTMLButtonElement;
                const index = first + i;
                const completed = this.progress.completed.includes(index);
                button.setAttribute('aria-pressed', String(i === this.selectedLevel));
                const caption = albumCaption(this.progress, index, this.currentVariant(index));
                button.setAttribute('aria-label', `Level ${levelNumber(index)} · ${caption}`);
                button.title = caption;
                button.classList.toggle('last-completed', index === this.progress.lastCompletedIndex);
                const picture = button.querySelector('img')!;
                const placeholder = button.querySelector('.album-empty') as HTMLElement;
                picture.hidden = !completed;
                placeholder.hidden = completed;
                if (completed) picture.src = this.thumbnail(index);
            });
            const index = first + this.selectedLevel;
            const variant = this.currentVariant(index);
            menu.querySelector('.album-caption')!.textContent = albumCaption(this.progress, index, variant);
            const paths = albumVariants(this.progress, index);
            variantButton.hidden = paths.length < 2;
            variantButton.textContent = variant === 'upper' ? 'Bild wechseln · oben' : 'Bild wechseln · unten';
            start.textContent = `Level ${this.selectedBiome + 1}–${this.selectedLevel + 1} spielen  ▶`;
            const next = this.progress.resumeIndex;
            resume.hidden = !this.progress.completed.length || next === null;
            if (next !== null) resume.textContent = `Weiter · ${levelNumber(next)}`;
        };
        const chooseWorld = (index: number) => {
            const count = this.BIOME_NAMES.length;
            this.selectBiome((index + count) % count);
            this.startMusic();
            refresh();
        };
        select.onchange = () => chooseWorld(select.selectedIndex);
        menu.querySelector<HTMLButtonElement>('#prev-world')!.onclick = () => chooseWorld(this.selectedBiome - 1);
        menu.querySelector<HTMLButtonElement>('#next-world')!.onclick = () => chooseWorld(this.selectedBiome + 1);
        for (let i = 0; i < LEVELS_PER_WORLD; i++) {
            const button = document.createElement('button');
            button.dataset.level = String(i + 1);
            button.innerHTML = `<img alt="" hidden><span class="album-empty" aria-hidden="true">✧</span><span>${i + 1}</span>`;
            button.setAttribute('aria-label', `Level ${i + 1}`);
            button.onclick = () => {
                this.selectLevel(i);
                this.startMusic();
                refresh();
            };
            levels.append(button);
        }
        start.onclick = () => this.launchSelectedLevel();
        resume.onclick = () => {
            if (this.progress.resumeIndex !== null) this.launchLevel(this.progress.resumeIndex);
        };
        variantButton.onclick = () => {
            this.cycleVariant(this.selectedBiome * LEVELS_PER_WORLD + this.selectedLevel);
            refresh();
        };
        lastButton.onclick = () => {
            const last = this.progress.lastCompletedIndex;
            if (last === null) return;
            this.openAlbumLevel(last);
            refresh();
        };
        refresh();
        document.body.append(menu);
        (levels.children[this.selectedLevel] as HTMLButtonElement).focus();
        menu.addEventListener('keydown', event => {
            if (event.target instanceof HTMLSelectElement) return;
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();
                const direction = event.key === 'ArrowRight' ? 1 : -1;
                this.selectLevel((this.selectedLevel + direction + LEVELS_PER_WORLD) % LEVELS_PER_WORLD);
                this.startMusic();
                refresh();
                (levels.children[this.selectedLevel] as HTMLButtonElement).focus();
            } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                event.preventDefault();
                const direction = event.key === 'ArrowDown' ? 1 : -1;
                this.selectBiome((this.selectedBiome + direction + CAMPAIGN_WORLDS) % CAMPAIGN_WORLDS);
                this.startMusic();
                refresh();
                (levels.children[this.selectedLevel] as HTMLButtonElement).focus();
            } else if (event.key === 'Enter' && !event.repeat && (event.target as HTMLElement).closest('.levels button')) {
                event.preventDefault();
                const focusedLevel = (event.target as HTMLElement).closest<HTMLButtonElement>('.levels button');
                const level = Number(focusedLevel?.dataset.level) - 1;
                if (level >= 0 && level < LEVELS_PER_WORLD) this.selectLevel(level);
                this.launchSelectedLevel();
            }
        });
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => menu.remove());
    }

    private createBiomeTabs() {
        const cols = 5;
        const tabWidth = 200;
        const tabHeight = 30;
        const gapX = 20;
        const gapY = 10;
        const startX = GAME_WIDTH / 2 - (cols - 1) * (tabWidth + gapX) / 2;
        const startY = 120;
        
        this.BIOME_NAMES.forEach((biome, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = startX + col * (tabWidth + gapX);
            const y = startY + row * (tabHeight + gapY);
            
            const tab = this.add.container(x, y);
            
            const bg = this.add.graphics();
            this.drawBiomeTab(bg, i, false);

            const text = this.add.text(0, 0, this.BIOME_LABELS[i], {
                fontSize: '11px',
                fontFamily: 'Fredoka, Trebuchet MS, sans-serif',
                color: '#38565a'
            }).setOrigin(0.5);
            
            tab.add([bg, text]);
            tab.setSize(tabWidth, tabHeight);
            tab.setInteractive({ useHandCursor: true });
            
            tab.on('pointerover', () => this.drawBiomeTab(bg, i, this.selectedBiome === i, true));
            tab.on('pointerout', () => this.drawBiomeTab(bg, i, this.selectedBiome === i));

            tab.on('pointerdown', () => {
                this.selectBiome(i);
                this.startMusic();
            });
            
            this.biomeButtons.push({ button: tab, biomeIndex: i, biomeName: biome });
        });
    }
    
    private createLevelGrid() {
        this.levelGrid = this.add.container(GAME_WIDTH / 2, 426);
        
        const cols = 2;
        const rows = LEVELS_PER_WORLD / cols;
        const btnWidth = 286;
        const btnHeight = 64;
        const gapX = 24;
        const gapY = 10;
        
        for (let biome = 0; biome < CAMPAIGN_WORLDS; biome++) {
            for (let level = 0; level < LEVELS_PER_WORLD; level++) {
                const col = Math.floor(level / rows);
                const row = level % rows;
                const x = (col - (cols - 1) / 2) * (btnWidth + gapX);
                const y = (row - 1) * (btnHeight + gapY) + 7;
                
                const levelIndex = biome * LEVELS_PER_WORLD + level;
                const biomeNo = biome + 1;
                const levelNo = level + 1;
                const container = this.add.container(x, y);
                container.setVisible(false);
                
                const bg = this.add.graphics();
                this.drawLevelButton(bg, btnWidth, btnHeight, false, biome);
                
                const completed = this.progress.completed.includes(levelIndex);
                const art = this.add.graphics();
                drawAlbumArt(art, levelIndex, completed, this.currentVariant(levelIndex));
                art.setPosition(-133, -26).setScale(0.68);
                const text = this.add.text(-53, 12, albumCaption(this.progress, levelIndex, this.currentVariant(levelIndex)), {
                    fontSize: '16px',
                    fontFamily: 'Fredoka, Trebuchet MS, sans-serif',
                    color: '#38565a',
                    wordWrap: { width: 182 },
                }).setOrigin(0, 0.5);
                
                const numText = this.add.text(-53, -15, `${biomeNo}–${levelNo}`, {
                    fontSize: '21px',
                    fontFamily: 'Fredoka, Trebuchet MS, sans-serif',
                    color: '#68817d'
                }).setOrigin(0, 0.5);
                
                container.add([bg, art, text, numText]);
                if (levelIndex === this.progress.lastCompletedIndex) {
                    container.add(this.add.text(129, -20, '★', {
                        fontSize: '15px', color: '#a66b19',
                    }).setOrigin(0.5));
                }
                container.setSize(btnWidth, btnHeight);
                container.setInteractive({ useHandCursor: true });
                
                container.on('pointerover', () => {
                    if (this.selectedBiome === biome && this.selectedLevel === level) return;
                    this.drawLevelButton(bg, btnWidth, btnHeight, true, biome);
                });
                
                container.on('pointerout', () => {
                    if (this.selectedBiome === biome && this.selectedLevel === level) return;
                    this.drawLevelButton(bg, btnWidth, btnHeight, false, biome);
                });
                
                container.on('pointerdown', () => {
                    this.selectBiome(biome);
                    this.selectLevel(level);
                    this.startMusic();
                });
                
                this.levelGrid.add(container);
                this.levelButtons.push({
                    button: container,
                    levelIndex,
                    biomeIndex: biome,
                    levelInBiome: level
                });
            }
        }
    }
    
    private drawBiomeTab(bg: Phaser.GameObjects.Graphics, index: number, selected: boolean, hover = false) {
        const accent = Phaser.Display.Color.HexStringToColor(this.BIOME_COLORS[index]).color;
        bg.clear();
        bg.fillStyle(0x38565a, 0.12).fillRoundedRect(-100, -11, 200, 30, 11);
        bg.fillStyle(selected || hover ? 0xfff0bd : 0xfffcf3, 0.96).fillRoundedRect(-100, -15, 200, 30, 11);
        bg.lineStyle(selected ? 3 : 1.5, accent, selected ? 0.9 : 0.5).strokeRoundedRect(-100, -15, 200, 30, 11);
        bg.fillStyle(accent, 0.8).fillCircle(-87, 0, 4);
    }

    private drawLevelButton(bg: Phaser.GameObjects.Graphics, w: number, h: number, hover: boolean, biome: number, focused = false) {
        const accent = Phaser.Display.Color.HexStringToColor(this.BIOME_COLORS[biome]).color;
        bg.clear();
        if (focused) {
            bg.lineStyle(5, 0x294e58, 1).strokeRoundedRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 22);
        }
        bg.fillStyle(0x547478, 0.15).fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 20);
        bg.fillStyle(hover ? 0xffecb8 : 0xffffff, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 20);
        bg.fillStyle(accent, 0.10).fillRoundedRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 18);
        bg.lineStyle(focused ? 4 : hover ? 3 : 2, focused ? 0xffc64a : accent, focused ? 1 : hover ? 0.85 : 0.35)
            .strokeRoundedRect(-w / 2, -h / 2, w, h, 20);
    }

    private createStartButton() {
        this.startButton = this.add.container(GAME_WIDTH / 2, 583);
        
        const bg = this.add.graphics();
        bg.fillStyle(0x61bfa0, 1);
        bg.fillRoundedRect(-140, -30, 280, 60, 15);
        bg.lineStyle(4, 0x458c82, 1);
        bg.strokeRoundedRect(-140, -30, 280, 60, 15);
        
        this.levelLabel = this.add.text(0, -5, 'grasslands-1.1', {
            fontSize: '24px',
            fontFamily: 'Fredoka, Trebuchet MS, sans-serif',
            color: '#38565a'
        }).setOrigin(0.5);
        
        const hint = this.add.text(0, 18, 'KLICKEN ZUM START', {
            fontSize: '12px',
            fontFamily: 'Fredoka, Trebuchet MS, sans-serif',
            color: '#efffe5'
        }).setOrigin(0.5);
        
        this.startButton.add([bg, this.levelLabel, hint]);
        this.startButton.setSize(280, 60);
        this.startButton.setInteractive({ useHandCursor: true });
        
        this.startButton.on('pointerover', () => {
            const bg = this.startButton.getAt(0) as Phaser.GameObjects.Graphics;
            bg.clear();
            bg.fillStyle(0x458c82, 1);
            bg.fillRoundedRect(-140, -30, 280, 60, 15);
            bg.lineStyle(4, 0x61bfa0, 1);
            bg.strokeRoundedRect(-140, -30, 280, 60, 15);
        });
        
        this.startButton.on('pointerout', () => {
            const bg = this.startButton.getAt(0) as Phaser.GameObjects.Graphics;
            bg.clear();
            bg.fillStyle(0x61bfa0, 1);
            bg.fillRoundedRect(-140, -30, 280, 60, 15);
            bg.lineStyle(4, 0x458c82, 1);
            bg.strokeRoundedRect(-140, -30, 280, 60, 15);
        });
        
        this.startButton.on('pointerdown', () => this.launchSelectedLevel());
    }

    private createContinueButton() {
        const next = this.progress.resumeIndex;
        if (!this.progress.completed.length || next === null) return;
        const button = this.add.container(GAME_WIDTH / 2, 657);
        const bg = this.add.graphics()
          .fillStyle(0x527e78, 0.18).fillRoundedRect(-128, -22, 256, 48, 15)
          .fillStyle(0xffe6a3).fillRoundedRect(-128, -25, 256, 48, 15)
          .lineStyle(2, 0xc98b3e).strokeRoundedRect(-128, -25, 256, 48, 15);
        const label = this.add.text(0, -1, `Weiter · ${levelNumber(next)} ▶`, {
            fontFamily: 'Fredoka, Trebuchet MS, sans-serif', fontSize: '22px', color: '#38565a',
        }).setOrigin(0.5);
        button.add([bg, label]).setSize(256, 48).setInteractive({ useHandCursor: true });
        button.on('pointerdown', () => this.launchLevel(next));
    }

    private createLastCompletedButton() {
        const last = this.progress.lastCompletedIndex;
        if (last === null) return;
        const button = this.add.container(958, 657);
        const bg = this.add.graphics().fillStyle(0xfffcf0, 0.94).fillRoundedRect(-112, -25, 224, 50, 13)
          .lineStyle(2, 0x79a69a).strokeRoundedRect(-112, -25, 224, 50, 13);
        this.lastAlbumArt = this.add.graphics().setPosition(-105, -19).setScale(0.5);
        drawAlbumArt(this.lastAlbumArt, last, true, this.currentVariant(last));
        const label = this.add.text(-46, 0, `Zuletzt · ${levelNumber(last)}`, {
            fontFamily: 'Fredoka, Trebuchet MS, sans-serif', fontSize: '17px', color: '#38565a',
        }).setOrigin(0, 0.5);
        button.add([bg, this.lastAlbumArt, label]).setSize(224, 50).setInteractive({ useHandCursor: true });
        button.on('pointerdown', () => this.openAlbumLevel(last));
    }

    private openAlbumLevel(index: number) {
        this.selectBiome(Math.floor(index / LEVELS_PER_WORLD));
        this.selectLevel(index % LEVELS_PER_WORLD);
        this.startMusic();
    }

    private createVariantButton() {
        this.variantButton = this.add.text(842, 583, '', {
            fontFamily: 'Fredoka, Trebuchet MS, sans-serif', fontSize: '15px',
            color: '#38565a', backgroundColor: '#ffdfa0', padding: { x: 8, y: 7 },
        }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setVisible(false);
        this.variantButton.on('pointerdown', () => {
            this.cycleVariant(this.selectedBiome * LEVELS_PER_WORLD + this.selectedLevel);
            this.updateVariantButton();
        });
    }

    private currentVariant(index: number): AlbumVariant | undefined {
        const variants = albumVariants(this.progress, index);
        const cursor = this.variantCursor.get(index) ?? variants.length - 1;
        return variants[cursor];
    }

    private cycleVariant(index: number) {
        const variants = albumVariants(this.progress, index);
        if (variants.length < 2) return;
        const cursor = this.variantCursor.get(index) ?? variants.length - 1;
        this.variantCursor.set(index, (cursor + 1) % variants.length);
        const button = this.levelButtons.find(b => b.levelIndex === index)?.button;
        if (button) {
            drawAlbumArt(button.getAt(1) as Phaser.GameObjects.Graphics, index, true, this.currentVariant(index));
            (button.getAt(2) as Phaser.GameObjects.Text).setText(albumCaption(this.progress, index, this.currentVariant(index)));
        }
        if (this.lastAlbumArt && index === this.progress.lastCompletedIndex) {
            drawAlbumArt(this.lastAlbumArt, index, true, this.currentVariant(index));
        }
    }

    private updateVariantButton() {
        const index = this.selectedBiome * LEVELS_PER_WORLD + this.selectedLevel;
        const variant = this.currentVariant(index);
        this.variantButton?.setVisible(albumVariants(this.progress, index).length > 1)
          .setText(variant === 'upper' ? 'Bild wechseln · oben' : 'Bild wechseln · unten');
    }

    private panoramaThumbnail(world: number): string {
        const key = `panorama:${world}`;
        const cached = this.thumbnailUrls.get(key);
        if (cached) return cached;
        const canvas = document.createElement('canvas');
        canvas.width = 630;
        canvas.height = 44;
        const art = this.add.graphics();
        drawWorldPanorama(art, world, this.progress);
        art.generateTexture(canvas, 630, 44);
        art.destroy();
        const url = canvas.toDataURL('image/png');
        this.thumbnailUrls.set(key, url);
        return url;
    }

    /** Render the same illustration for the touch menu as for the canvas menu. */
    private thumbnail(index: number): string {
        const variant = this.currentVariant(index);
        const key = `${index}:${variant ?? 'finish'}`;
        const cached = this.thumbnailUrls.get(key);
        if (cached) return cached;
        const canvas = document.createElement('canvas');
        canvas.width = 100;
        canvas.height = 76;
        const art = this.add.graphics();
        drawAlbumArt(art, index, true, variant);
        art.generateTexture(canvas, 100, 76);
        art.destroy();
        const url = canvas.toDataURL('image/png');
        this.thumbnailUrls.set(key, url);
        return url;
    }

    private launchSelectedLevel() {
        this.launchLevel(this.selectedBiome * LEVELS_PER_WORLD + this.selectedLevel);
    }

    private launchLevel(index: number) {
        this.stopMusic();
        startGameFromTitle(this.game, {
            levelIndex: index,
            lives: 3,
            score: 0,
        });
    }
    
    private selectBiome(biome: number) {
        this.biomeButtons.forEach((b, i) => this.drawBiomeTab(b.button.getAt(0) as Phaser.GameObjects.Graphics, i, i === biome));

        // Show/hide level buttons for this biome
        this.levelButtons.forEach((lb) => {
            const visible = lb.biomeIndex === biome;
            lb.button.setVisible(visible);
        });

        // Update background to match biome
        const biomeBgName = 'bg_' + this.BIOME_BG_NAMES[biome] + '_0';
        this.backgroundImage.setTexture(biomeBgName);
        this.backgroundLayers.forEach((layer, i) => layer.setTexture(`bg_${this.BIOME_BG_NAMES[biome]}_${i + 1}`));
        
        // Try to keep selected level if same biome, otherwise select first
        if (this.selectedBiome !== biome) {
            this.selectedLevel = 0;
        }
        this.selectedBiome = biome;
        const first = biome * LEVELS_PER_WORLD;
        const finished = this.progress.completed.filter(i => i >= first && i < first + LEVELS_PER_WORLD).length;
        this.diaryGate.querySelector('small')!.textContent = `${finished}/${LEVELS_PER_WORLD}`;
        this.diaryGate.setAttribute('aria-label', `Tagebuch öffnen · ${this.BIOME_LABELS[biome]} · ${finished} von ${LEVELS_PER_WORLD} Leveln geschafft`);
        if (this.albumBanner) {
            this.albumBanner.setVisible(finished === LEVELS_PER_WORLD);
            if (finished === LEVELS_PER_WORLD) drawWorldPanorama(this.albumBanner, biome, this.progress);
        }
        if (this.findPreview?.active) {
            this.findPreview.setTexture(`find_${this.BIOME_NAMES[biome]}0`);
            this.findName.setText(FUNGI[this.BIOME_NAMES[biome]][0]);
        }
        
        this.selectLevel(this.selectedLevel);
    }
    
    private selectLevel(level: number) {
        this.selectedLevel = level;
        this.updateLevelSelection();
        this.updateVariantButton();
        
        // Update start button label
        const biomeNo = this.selectedBiome + 1;
        const levelNo = this.selectedLevel + 1;
        const label = `Welt ${biomeNo} · Level ${levelNo}`;
        if (this.levelLabel?.active) this.levelLabel.setText(label);
    }
    
    private updateLevelSelection() {
        this.levelButtons.forEach((lb) => {
            if (lb.biomeIndex !== this.selectedBiome) return;
            
            const isSelected = lb.levelInBiome === this.selectedLevel;
            const bg = lb.button.getAt(0) as Phaser.GameObjects.Graphics;
            const btnWidth = 286;
            const btnHeight = 64;
            
            this.drawLevelButton(bg, btnWidth, btnHeight, isSelected, this.selectedBiome, isSelected);
        });
    }
    
    private startMusic() {
        const biome = this.BIOME_NAMES[this.selectedBiome];
        try {
            if (!this.audioContext) {
                const AudioCtor = window.AudioContext || (window as any).webkitAudioContext;
                const context: AudioContext = new AudioCtor();
                this.audioContext = context;
                this.musicGain = context.createGain();
                this.musicGain.gain.value = 0.44;
                this.musicGain.connect(context.destination);
                this.musicPlayer = new MusicPlayer(context, this.musicGain);
            }
            if (this.audioContext.state === 'suspended') {
                void this.audioContext.resume().catch(() => {});
            }
            if (this.musicPlayer?.getBiome() !== biome) {
                this.musicPlayer?.start(BIOME_MUSIC[biome], biome);
            }
        } catch {
            this.stopMusic();
        }
    }

    private stopMusic() {
        this.musicPlayer?.stop();
        this.musicGain?.disconnect();
        void this.audioContext?.close().catch(() => {});
        this.musicPlayer = undefined;
        this.musicGain = undefined;
        this.audioContext = undefined;
    }
}
